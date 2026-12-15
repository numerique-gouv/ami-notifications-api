from django.urls import path

from .api_views import (
    get_partner_public_key,
    get_partners,
)

urlpatterns = [
    path("partner/otv/public_key", get_partner_public_key),
    path("users/data/partners", get_partners),
]
