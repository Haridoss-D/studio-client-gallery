from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import account_views, client_views, photo_views, portal_views, selection_views, storage_views, views

router = DefaultRouter()
router.register("admin/galleries", views.GalleryViewSet, basename="gallery")

urlpatterns = [
    path("health/", views.health),
    path("auth/login/", views.login),
    path("auth/logout/", views.logout),
    path("auth/me/", account_views.me),
    path("auth/change-password/", account_views.change_password),
    path("admin/dashboard/", views.dashboard),
    path("admin/clients/<int:client_id>/portal/", portal_views.portal_token),
    path("admin/clients/<int:client_id>/portal/reset/", portal_views.reset_portal_token),
    path("admin/storage/", storage_views.storage_accounts),
    path("admin/storage/<int:pk>/", storage_views.remove_storage),
    path("admin/storage/<str:ident>/activate/", storage_views.activate_storage),
    path("admin/galleries/<int:gallery_id>/photos/", photo_views.gallery_photos),
    path("admin/galleries/<int:gallery_id>/selected/", selection_views.selected_photos),
    path("admin/galleries/<int:gallery_id>/selected/zip/", selection_views.selected_zip),
    path("admin/photos/<int:pk>/", photo_views.photo_detail),
    # Public, token-protected client endpoints
    path("portal/<str:token>/", portal_views.portal),
    path("client/<str:token>/", client_views.gallery_view),
    path("client/<str:token>/select/", client_views.select_photo),
    path("client/<str:token>/submit/", client_views.submit_selection),
    path("", include(router.urls)),
]
