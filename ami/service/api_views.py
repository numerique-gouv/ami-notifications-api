from rest_framework.decorators import api_view
from rest_framework.request import Request
from rest_framework.response import Response

from ami.authentication.decorators import ami_login_required
from ami.utils.schemas import DurationExpiration, TimeUnit

from .data import get_services_data, get_universes_data
from .schemas import Services
from .serializers import (
    ServicesItemsParametersSerializer,
    ServicesSerializer,
    get_parameters_values,
)


@api_view(["GET"])
@ami_login_required
def get_services(request: Request) -> Response[Services]:
    services = Services(
        items=get_services_data(current_user=request.ami_user),
        universes=get_universes_data(),
    )
    services.set_expires_at(DurationExpiration(amount=5, unit=TimeUnit.MINUTES))
    return Response(ServicesSerializer(services).data)


@api_view(["POST"])
@ami_login_required
def get_services_item_parameters(request: Request):
    serializer = ServicesItemsParametersSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    return Response(
        data={
            "data": get_parameters_values(
                validated_data=serializer.validated_data, user=request.ami_user
            )
        },
    )
