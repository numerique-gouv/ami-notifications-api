import logging
import uuid
from typing import cast

from django.db.models import QuerySet
from django.shortcuts import get_object_or_404
from django.utils.timezone import now
from drf_spectacular.utils import extend_schema
from rest_framework.decorators import api_view, authentication_classes, permission_classes
from rest_framework.request import Request
from rest_framework.response import Response

from ami.authentication.decorators import ami_login_required
from ami.partner.auth import IsPartnerAuthenticated, PartnerBasicAuthentication

from .api_views_v2 import PartnerCreateEventNotFoundException, partner_process_create_event_message
from .models import Notification, NotificationEvent
from .serializers import (
    NotificationReadSerializer,
    NotificationResponseSerializer,
    NotificationSerializer,
    PartnerNotificationCreateSerializer,
)

logger = logging.getLogger(__name__)


@api_view(["GET"])
@ami_login_required
def list_notifications(request: Request) -> Response[QuerySet[Notification]]:
    notifications: QuerySet[Notification] = (
        Notification.objects.filter(user=request.ami_user)
        .select_related("user", "partner", "item_parent_partner")
        .exclude(valid_until__lt=now())
        .order_by("-created_at")
    )

    serialized = NotificationSerializer(notifications, many=True).data
    return Response(serialized)


@extend_schema(
    methods=["PATCH"],
    request=NotificationReadSerializer,
)
@api_view(["PATCH"])
@ami_login_required
def read_notification(
    request: Request,
    notification_id: uuid.UUID,
) -> Response:
    serializer = NotificationReadSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data: dict = cast(dict, serializer.validated_data)

    notification = get_object_or_404(Notification, id=notification_id, user=request.ami_user)
    notification.read = data["read"]
    notification.save()

    notification.push(event=NotificationEvent.UPDATED)

    return Response(NotificationSerializer(notification).data)


@extend_schema(
    methods=["POST"],
    tags=["API partenaires"],
    request=PartnerNotificationCreateSerializer,
    responses={
        200: NotificationResponseSerializer,
        201: NotificationResponseSerializer,
    },
)
@api_view(["POST"])
@authentication_classes([PartnerBasicAuthentication])
@permission_classes([IsPartnerAuthenticated])
def partner_create_notification(request: Request) -> Response[NotificationResponseSerializer]:
    serializer = PartnerNotificationCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data: dict = cast(dict, serializer.validated_data)

    try:
        created, response_data = partner_process_create_event_message(request.ami_partner, data)
    except PartnerCreateEventNotFoundException as e:
        return Response({"error": str(e)}, status=404)

    return Response(
        NotificationResponseSerializer(response_data).data, status=201 if created else 200
    )
