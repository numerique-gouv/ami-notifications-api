from django.conf import settings
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.decorators import api_view
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.status import HTTP_200_OK

from ami.authentication.decorators import ami_login_required
from ami.partner.models import Partner
from ami.partner.schemas import PartnersItem, PartnersSource, PartnersSourceStatus
from ami.partner.serializers import PartnersSerializer
from ami.utils.schemas import DurationExpiration, TimeUnit


@extend_schema(
    responses=inline_serializer(
        "PartnerPublicKeyResponse", {"public_key": serializers.CharField()}
    ),
    tags=["API partenaires"],
)
@api_view(["GET"])
def get_partner_public_key(request) -> Response[dict[str, str]]:
    public_key = settings.PARTNERS_PSL_OTV_JWT_CERT_PUBLIC_KEY

    return Response(
        data={"public_key": public_key},
        status=HTTP_200_OK,
    )


@api_view(["GET"])
@ami_login_required
def get_partners(request: Request) -> Response:
    partners_source = PartnersSource()

    partners_qs = Partner.objects.filter(displayed_on_front=True).order_by("name")
    result_items: list[PartnersItem] = [partner.to_partners_item() for partner in partners_qs]

    partners_source.items = result_items
    partners_source.status = PartnersSourceStatus.SUCCESS
    partners_source.set_expires_at(DurationExpiration(amount=5, unit=TimeUnit.MINUTES))

    return Response(PartnersSerializer(partners_source).data)
