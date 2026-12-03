import logging

import cloudinary.api
from django.core.cache import cache
from django.db import transaction
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view
from rest_framework.response import Response

from .cloud import active_storage, credentials_for, default_credentials, encrypt, forget_credentials
from .models import Photo, StorageAccount

logger = logging.getLogger(__name__)


def usage_of(creds, refresh=False):
    """How full a Cloudinary account is. Remembered for 5 minutes to keep the dashboard fast."""
    key = f"cloudinary-usage:{creds['cloud_name']}"
    if not refresh:
        cached = cache.get(key)
        if cached is not None:
            return cached
    try:
        data = cloudinary.api.usage(**creds)
    except Exception:
        logger.warning("Could not read Cloudinary usage for %s", creds["cloud_name"])
        return {"error": "Could not read usage from Cloudinary."}
    credits = data.get("credits") or {}
    storage = data.get("storage") or {}
    result = {
        "plan": data.get("plan"),
        "storage_mb": round((storage.get("usage") or 0) / 1048576, 1),
        # Newer plans measure "credits" (storage + bandwidth + transformations)
        "percent": credits.get("used_percent", storage.get("used_percent")),
    }
    cache.set(key, result, 300)
    return result


@api_view(["GET", "POST"])
def storage_accounts(request):
    if request.method == "POST":
        return add_account(request)

    refresh = request.query_params.get("refresh") == "1"
    default = default_credentials()
    active = active_storage()
    items = [{
        "id": "default",
        "name": "Primary account",
        "cloud_name": default["cloud_name"],
        "is_default": True,
        "is_active": active is None,
        "photo_count": Photo.objects.filter(storage__isnull=True).count(),
        "usage": usage_of(default, refresh),
    }]
    for account in StorageAccount.objects.annotate(total=Count("photos")).order_by("created_at"):

        items.append({
            "id": account.id,
            "name": account.name,
            "cloud_name": account.cloud_name,
            "is_default": False,
            "is_active": account.is_active,
            "photo_count": account.total,
            "usage": usage_of(credentials_for(account.id), refresh),
        })
    return Response(items)


def add_account(request):
    data = request.data
    name = (data.get("name") or "").strip()
    cloud_name = (data.get("cloud_name") or "").strip()
    api_key = (data.get("api_key") or "").strip()
    api_secret = (data.get("api_secret") or "").strip()
    if not all([name, cloud_name, api_key, api_secret]):
        return Response({"detail": "Fill in the name, cloud name, API key and API secret."}, status=400)
    if cloud_name == default_credentials()["cloud_name"] or StorageAccount.objects.filter(cloud_name=cloud_name).exists():
        return Response({"detail": "This Cloudinary account is already added."}, status=400)

    try:  # prove the details work before saving them
        cloudinary.api.usage(cloud_name=cloud_name, api_key=api_key, api_secret=api_secret)
    except Exception:
        return Response({"detail": "Cloudinary rejected these details. Check the cloud name, API key and API secret."}, status=400)

    make_active = bool(data.get("make_active"))
    with transaction.atomic():
        if make_active:
            StorageAccount.objects.filter(is_active=True).update(is_active=False)
        StorageAccount.objects.create(
            name=name, cloud_name=cloud_name, api_key=api_key,
            api_secret_encrypted=encrypt(api_secret), is_active=make_active,
        )
    return Response({"detail": "Storage account added."}, status=201)


@api_view(["POST"])
def activate_storage(request, ident):
    """Choose which account receives NEW uploads. Existing photos stay where they are."""
    with transaction.atomic():
        StorageAccount.objects.filter(is_active=True).update(is_active=False)
        if ident != "default":
            account = get_object_or_404(StorageAccount, pk=int(ident) if ident.isdigit() else 0)
            account.is_active = True
            account.save(update_fields=["is_active"])
    return Response({"detail": "Updated."})


@api_view(["DELETE"])
def remove_storage(request, pk):
    account = get_object_or_404(StorageAccount, pk=pk)
    count = account.photos.count()
    if count:
        return Response({"detail": f"This account still holds {count} photos, so it can't be removed."}, status=400)
    if account.is_active:
        return Response({"detail": "Make another account active before removing this one."}, status=400)
    account.delete()
    forget_credentials(pk)
    return Response(status=204)
