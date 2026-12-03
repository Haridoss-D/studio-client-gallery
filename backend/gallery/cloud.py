import base64
import hashlib
import os

import cloudinary
import cloudinary.utils
from cryptography.fernet import Fernet
from django.core.cache import cache


# ---------- Keeping extra Cloudinary secrets safe ----------
def _fernet():
    key = os.getenv("STORAGE_ENCRYPTION_KEY")
    if not key:
        raise RuntimeError("Set STORAGE_ENCRYPTION_KEY in backend/.env (and in Render).")
    return Fernet(base64.urlsafe_b64encode(hashlib.sha256(key.encode()).digest()))


def encrypt(text):
    return _fernet().encrypt(text.encode()).decode()


def decrypt(token):
    return _fernet().decrypt(token.encode()).decode()


# ---------- Which Cloudinary account to use ----------
def default_credentials():
    """The first account, from the .env file."""
    config = cloudinary.config()
    return {"cloud_name": config.cloud_name, "api_key": config.api_key, "api_secret": config.api_secret}


def credentials_for(storage_id):
    """Credentials of the account that holds a photo (None = the first account)."""
    if storage_id is None:
        return default_credentials()
    key = f"storage-credentials:{storage_id}"
    creds = cache.get(key)
    if creds is None:
        from .models import StorageAccount

        account = StorageAccount.objects.get(pk=storage_id)
        creds = {
            "cloud_name": account.cloud_name,
            "api_key": account.api_key,
            "api_secret": decrypt(account.api_secret_encrypted),
        }
        cache.set(key, creds, 60)
    return creds


def forget_credentials(storage_id):
    cache.delete(f"storage-credentials:{storage_id}")


def active_storage():
    """The extra account that receives new uploads, or None for the first account."""
    from .models import StorageAccount

    return StorageAccount.objects.filter(is_active=True).first()


# ---------- Private photo links ----------
def signed_url(public_id, width=None, download=False, creds=None):
    """
    Photos are stored in Cloudinary as 'authenticated' (private) files.
    A plain URL does not work for them: only a URL signed by our server does.
    """
    options = dict(creds or {})
    if width:
        options["transformation"] = [{"width": width, "crop": "limit", "quality": "auto", "fetch_format": "auto"}]
    elif download:
        options["transformation"] = [{"flags": "attachment"}]
    url, _ = cloudinary.utils.cloudinary_url(public_id, type="authenticated", sign_url=True, secure=True, **options)
    return url


def photo_url(photo, width=None, download=False):
    """A signed link for a photo, using the Cloudinary account that holds it."""
    return signed_url(photo.public_id, width, download, credentials_for(photo.storage_id))
