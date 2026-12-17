import json
import logging
import uuid

import sentry_sdk
from django.conf import settings
from django.core.cache import cache
from django.db.models import Q
from drf_spectacular.authentication import BasicScheme
from rest_framework.authentication import BasicAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework.permissions import IsAuthenticated

from ami.partner.models import Partner

logger = logging.getLogger(__name__)


class PartnerBasicAuthentication(BasicAuthentication):
    def authenticate_credentials(self, userid, password, request):  # type: ignore[reportIncompatibleMethodOverride]
        request.ami_partner = None

        origin_ip = request.META.get(settings.ORIGINATING_IP_ADDRESS_ENV)

        cache_key = f"{userid}:{password}:{origin_ip}"
        if settings.FEATURE_FLAG_PARTNER_CACHE_AUTH:
            cached_success_partner = cache.get(cache_key)
            if cached_success_partner:
                partner = request.ami_partner = Partner(**json.loads(cached_success_partner))
                sentry_sdk.set_tag("ami.partner_id", str(partner.id))
                sentry_sdk.set_tag("ami.partner_slug", partner.slug)
                sentry_sdk.set_tag("ami.partner_ip", origin_ip)
                return

        if not userid:
            bad_auth = True
            partner = Partner()
            logger.error("API call with empty partner authentication identifier")
        else:
            if settings.FEATURE_FLAG_PARTNER_SLUG_AUTH:
                partner = Partner.objects.filter(
                    Q(authentication_identifier=userid) | Q(slug=userid)
                ).first()
            else:
                partner = Partner.objects.filter(authentication_identifier=userid).first()
            if not partner:
                logger.error("API call with unknown partner authentication identifier")
                partner = Partner()
                bad_auth = True
            else:
                if not partner.has_password():
                    bad_auth = True
                    logger.error("API call to unconfigured partner")
                else:
                    bad_auth = not partner.check_password(password)
                    if bad_auth:
                        logger.error("API call with invalid partner authentication password")

        if not bad_auth:
            sentry_sdk.set_tag("ami.partner_id", str(partner.id))
            sentry_sdk.set_tag("ami.partner_slug", partner.slug)
            sentry_sdk.set_tag("ami.partner_ip", origin_ip)

            if not partner.is_ip_allowed(origin_ip):
                logger.error("API call from invalid partner IP")
                bad_auth = True

            if settings.FEATURE_FLAG_PARTNER_CACHE_AUTH:

                def encode_json(obj):
                    if isinstance(obj, uuid.UUID):
                        return str(obj)
                    return obj

                cache.set(
                    cache_key,
                    json.dumps(
                        {x: getattr(partner, x) for x in ("id", "slug", "consent_is_enabled")},
                        default=encode_json,
                    ),
                )

        if bad_auth:
            raise AuthenticationFailed("Invalid authentication credentials")

        request.ami_partner = partner


class IsPartnerAuthenticated(IsAuthenticated):
    def has_permission(self, request, view):
        return bool(getattr(request, "ami_partner", None))


class PartnerBasicScheme(BasicScheme):
    target_class = "ami.partner.auth.PartnerBasicAuthentication"
