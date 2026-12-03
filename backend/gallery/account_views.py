from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework.throttling import UserRateThrottle


class PasswordThrottle(UserRateThrottle):
    scope = "password"
    rate = "5/min"  # slows down password guessing


@api_view(["GET"])
def me(request):
    user = request.user
    return Response({"username": user.username, "email": user.email, "is_superuser": user.is_superuser})


@api_view(["POST"])
@throttle_classes([PasswordThrottle])
def change_password(request):
    user = request.user
    current = request.data.get("current_password", "")
    new = request.data.get("new_password", "")

    if not user.check_password(current):
        return Response({"current_password": ["Your current password is wrong."]}, status=400)
    try:
        validate_password(new, user=user)  # same strength rules as Django admin
    except ValidationError as error:
        return Response({"new_password": list(error.messages)}, status=400)

    user.set_password(new)
    user.save()
    # Replace the login token: any other device that was logged in is signed out.
    Token.objects.filter(user=user).delete()
    token = Token.objects.create(user=user)
    return Response({"token": token.key})
