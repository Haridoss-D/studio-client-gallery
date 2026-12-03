from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import Client, Gallery, generate_token

DONE = (Gallery.Status.SUBMITTED, Gallery.Status.COMPLETED)


# ---------- Studio side (admin login needed) ----------
@api_view(["GET"])
def portal_token(request, client_id):
    client = get_object_or_404(Client, pk=client_id)
    return Response({"token": client.ensure_portal_token()})


@api_view(["POST"])
def reset_portal_token(request, client_id):
    """Makes a new portal link. The old link stops working straight away."""
    client = get_object_or_404(Client, pk=client_id)
    client.portal_token = generate_token()
    client.save(update_fields=["portal_token"])
    return Response({"token": client.portal_token})


# ---------- Client side (the secret link is the key) ----------
@api_view(["GET"])
@authentication_classes([])
@permission_classes([AllowAny])
def portal(request, token):
    client = get_object_or_404(Client, portal_token=token)
    galleries = client.galleries.annotate(
        photos_total=Count("photos", distinct=True),
        selections_total=Count("selections", distinct=True),
    ).order_by("-created_at")

    items = []
    for g in galleries:
        submission = g.submissions.first() if g.status in DONE else None
        items.append({
            "title": g.title,
            "description": g.description,
            "photoshoot_date": g.photoshoot_date,
            "expiry_date": g.expiry_date,
            "expired": g.is_expired,
            "status": g.status,
            "selection_limit": g.selection_limit,
            "photo_count": g.photos_total,
            "selected_count": g.selections_total,
            "submitted_at": submission.submitted_at if submission else None,
            "gallery_token": g.private_token,
        })
    return Response({"client_name": client.name, "galleries": items})
