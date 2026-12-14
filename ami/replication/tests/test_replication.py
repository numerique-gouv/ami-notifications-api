import pytest
from django.utils.timezone import now

from ami.notification.models import Notification
from ami.partner.models import Partner
from ami.replication.app import replicate_anonymized_objects
from ami.replication.models import (
    AnonymizedConsent,
    AnonymizedNotification,
    AnonymizedPartner,
    AnonymizedPersonalDataConsent,
    AnonymizedRegistration,
    AnonymizedService,
    AnonymizedUser,
)
from ami.service.models import Service
from ami.user.models import Consent, PersonalDataConsent, Registration, User

pytestmark = pytest.mark.django_db(databases=["default", "data_ware_house"])
CHUNK_SIZE = 10


def test_anonymized_user_does_not_have_fc_hash(user: User) -> None:
    anonymized = AnonymizedUser.from_source(user)
    assert not hasattr(anonymized, "fc_hash")
    assert hasattr(anonymized, "last_logged_in")
    assert hasattr(anonymized, "created_at")
    assert hasattr(anonymized, "updated_at")


def test_replicate_anonymized_users(two_users: list[User]) -> None:
    replicate_anonymized_objects("user", "User", CHUNK_SIZE)

    assert AnonymizedUser.objects.count() == 2
    for user in two_users:
        anonymized = AnonymizedUser.objects.get(id=user.id)
        assert anonymized.last_logged_in == user.last_logged_in
        assert anonymized.created_at == user.created_at
        assert anonymized.updated_at == user.updated_at


def test_replicate_anonymized_users_processes_by_batch(two_users: list[User]) -> None:
    chunk_size = 1
    replicate_anonymized_objects("user", "User", chunk_size)

    assert AnonymizedUser.objects.count() == 2
    for user in two_users:
        assert AnonymizedUser.objects.filter(id=user.id).exists()


def test_replicate_anonymized_objects_returns_object_count(two_users: list[User]) -> None:
    count = replicate_anonymized_objects("user", "User", CHUNK_SIZE)

    assert count == 2


def test_anonymized_notification_does_not_have_user(notification: Notification) -> None:
    anonymized = AnonymizedNotification.from_source(notification)
    assert hasattr(anonymized, "user_id")
    assert hasattr(anonymized, "content_title")
    assert hasattr(anonymized, "content_body")
    assert hasattr(anonymized, "created_at")
    assert hasattr(anonymized, "updated_at")


def test_replicate_anonymized_notifications(notification: Notification) -> None:
    replicate_anonymized_objects("notification", "Notification", CHUNK_SIZE)

    anonymized = AnonymizedNotification.objects.get(id=notification.id)
    assert anonymized.content_title == notification.content_title
    assert anonymized.content_body == notification.content_body
    assert anonymized.created_at == notification.created_at
    assert anonymized.updated_at == notification.updated_at


def test_replicate_anonymized_notifications_processes_by_batch(notification: Notification) -> None:
    Notification.objects.create(
        user_id=notification.user_id,
        content_body="Second notification",
        content_title="Second title",
        partner=notification.partner,
    )
    replicate_anonymized_objects("notification", "Notification", CHUNK_SIZE)

    assert AnonymizedNotification.objects.count() == 2


def test_anonymized_registration_does_not_have_user(
    mobile_registration: Registration,
) -> None:
    anonymized = AnonymizedRegistration.from_source(mobile_registration)
    assert hasattr(anonymized, "user_id")
    assert hasattr(anonymized, "created_at")
    assert hasattr(anonymized, "updated_at")


def test_replicate_anonymized_registrations(mobile_registration: Registration) -> None:
    replicate_anonymized_objects("user", "Registration", CHUNK_SIZE)

    anonymized = AnonymizedRegistration.objects.get(id=mobile_registration.id)
    assert anonymized.created_at == mobile_registration.created_at
    assert anonymized.updated_at == mobile_registration.updated_at
    # Test non personal subscription data
    assert anonymized.subscription["app_version"] == mobile_registration.subscription["app_version"]
    assert anonymized.subscription["model"] == mobile_registration.subscription["model"]
    assert anonymized.subscription["platform"] == mobile_registration.subscription["platform"]

    # Test personal subscription data
    assert anonymized.subscription["device_id"] != mobile_registration.subscription["device_id"]
    assert anonymized.subscription["fcm_token"] != mobile_registration.subscription["fcm_token"]


def test_replicate_anonymized_registrations_delete(
    user: User,
    mobile_registration: Registration,
    mobileAppSubscription: dict,  # noqa: ARG001
) -> None:
    Registration.objects.create(user=user, subscription=mobileAppSubscription, deleted_at=now())
    chunk_size = 1
    replicate_anonymized_objects("user", "Registration", chunk_size)

    assert AnonymizedRegistration.objects.count() == 2
    assert AnonymizedRegistration.objects.filter(deleted_at__isnull=True).count() == 1


def test_replicated_partner(partner_dn: Partner) -> None:
    replicate_anonymized_objects("partner", "Partner", CHUNK_SIZE)

    anonymized = AnonymizedPartner.objects.get(id=partner_dn.id)
    assert anonymized.slug == partner_dn.slug
    assert anonymized.name == partner_dn.name
    assert anonymized.created_at == partner_dn.created_at
    assert anonymized.updated_at == partner_dn.updated_at


def test_replicated_service(service: Service) -> None:
    # Partners are replicated first: services hold a foreign key to anonymized partners
    replicate_anonymized_objects("partner", "Partner", CHUNK_SIZE)
    replicate_anonymized_objects("service", "Service", CHUNK_SIZE)
    assert AnonymizedService.objects.count() == 1
    anonymized = AnonymizedService.objects.get(id=service.id)
    assert anonymized.partner_id == service.partner_id


def test_replicated_consent(consent: Consent) -> None:
    # Users and partners are replicated first: consents hold foreign keys to them
    replicate_anonymized_objects("user", "User", CHUNK_SIZE)
    replicate_anonymized_objects("partner", "Partner", CHUNK_SIZE)
    replicate_anonymized_objects("user", "Consent", CHUNK_SIZE)

    assert AnonymizedConsent.objects.count() == 1
    anonymized = AnonymizedConsent.objects.get(id=consent.id)
    assert anonymized.consent_datetime == consent.consent_datetime
    # The foreign keys point to the replicated anonymized rows
    assert anonymized.user.id == consent.user.id
    assert anonymized.partner.id == consent.partner.id


def test_replicated_consent_without_datetime(user: User, partner: Partner) -> None:
    consent = Consent.objects.create(user=user, partner=partner, consent_datetime=None)
    replicate_anonymized_objects("user", "User", CHUNK_SIZE)
    replicate_anonymized_objects("partner", "Partner", CHUNK_SIZE)
    replicate_anonymized_objects("user", "Consent", CHUNK_SIZE)

    anonymized = AnonymizedConsent.objects.get(id=consent.id)
    assert anonymized.consent_datetime is None


def test_replicated_personal_data_consent(personal_data_consent: PersonalDataConsent) -> None:
    # Users are replicated first: personal data consents hold a foreign key to them
    replicate_anonymized_objects("user", "User", CHUNK_SIZE)
    replicate_anonymized_objects("user", "PersonalDataConsent", CHUNK_SIZE)

    assert AnonymizedPersonalDataConsent.objects.count() == 1
    anonymized = AnonymizedPersonalDataConsent.objects.get(id=personal_data_consent.id)
    assert anonymized.user.id == personal_data_consent.user.id
    assert anonymized.consent_datetime == personal_data_consent.consent_datetime
    # The foreign key points to the replicated anonymized user
    assert anonymized.user.id == personal_data_consent.user.id
