import base64
import datetime
from typing import Any, AsyncGenerator, Dict

import jwt
import pytest
from channels.testing.websocket import WebsocketCommunicator
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12
from cryptography.x509.oid import NameOID
from django.contrib.auth.models import User as DjangoUser
from django.core.cache import cache
from django.utils.timezone import now

from ami.agent.models import Agent
from ami.asgi import application
from ami.notification.models import Notification
from ami.partner.models import Partner
from ami.service.models import Service
from ami.user.models import Consent, PersonalDataConsent, Registration, User
from ami.user.utils import build_fc_hash


@pytest.fixture
def dummy_tasks(settings):
    settings.TASKS = {"default": {"BACKEND": "django.tasks.backends.immediate.ImmediateBackend"}}


@pytest.fixture
def app(django_app, dummy_tasks, settings):
    cache.clear()
    settings.FI_SILENT_LOGIN_ENABLED = True
    yield django_app


@pytest.fixture
def nocache(settings):
    settings.CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.dummy.DummyCache",
        }
    }


@pytest.fixture(scope="session", autouse=True)
def otv_cert_keys_for_encryption() -> Dict[str, str]:
    private_key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
    )
    subject = issuer = x509.Name(
        [
            x509.NameAttribute(NameOID.COUNTRY_NAME, "FR"),
            x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Test Org"),
            x509.NameAttribute(NameOID.COMMON_NAME, "test.local"),
        ]
    )
    now = datetime.datetime.now(datetime.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(private_key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now)
        .not_valid_after(now + datetime.timedelta(days=365))
        .sign(private_key, hashes.SHA256())
    )
    pem_public = cert.public_bytes(serialization.Encoding.PEM).decode()
    pem_private = private_key.private_bytes(
        serialization.Encoding.PEM,
        serialization.PrivateFormat.PKCS8,
        serialization.NoEncryption(),
    ).decode()
    return {"private": pem_private, "public": pem_public}


@pytest.fixture(scope="session", autouse=True)
def otv_cert_keys_for_signature() -> Dict[str, str]:
    private_key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=2048,
    )
    subject = issuer = x509.Name(
        [
            x509.NameAttribute(NameOID.COUNTRY_NAME, "FR"),
            x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Test Org"),
            x509.NameAttribute(NameOID.COMMON_NAME, "test.local"),
        ]
    )
    now = datetime.datetime.now(datetime.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(private_key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now)
        .not_valid_after(now + datetime.timedelta(days=365))
        .sign(private_key, hashes.SHA256())
    )
    pfx_data = pkcs12.serialize_key_and_certificates(
        name=b"test.local",
        key=private_key,
        cert=cert,
        cas=None,
        encryption_algorithm=serialization.NoEncryption(),
    )
    pfx_b64 = base64.b64encode(pfx_data).decode()
    pem_cert = cert.public_bytes(serialization.Encoding.PEM).decode()
    return {
        "pfx_b64": pfx_b64,
        "cert": pem_cert,
    }


@pytest.fixture
def userinfo() -> dict[str, Any]:
    return {
        "sub": "fake sub",
        "given_name": "Angela Claire Louise",
        "given_name_array": ["Angela", "Claire", "Louise"],
        "family_name": "DUBOIS",
        "birthdate": "1962-08-24",
        "birthcountry": "99100",
        "birthplace": "75107",
        "gender": "female",
        "email": "angela@dubois.fr",
        "aud": "fake aud",
        "exp": 1753877658,
        "iat": 1753877598,
        "iss": "https://fcp-low.sbx.dev-franceconnect.fr/api/v2",
    }


@pytest.fixture
def user() -> User:
    fc_hash = build_fc_hash(
        given_name="Test User",
        family_name="AMI",
        birthdate="",
        gender="",
        birthplace="",
        birthcountry="",
    )
    return User.objects.create(
        fc_hash=fc_hash, last_logged_in=datetime.datetime.now(datetime.timezone.utc)
    )


@pytest.fixture
def two_users(user: User) -> list[User]:
    fc_hash = build_fc_hash(
        given_name="Test User 2",
        family_name="AMI",
        birthdate="",
        gender="",
        birthplace="",
        birthcountry="",
    )
    second_user = User.objects.create(
        fc_hash=fc_hash, last_logged_in=datetime.datetime.now(datetime.timezone.utc)
    )
    return [user, second_user]


@pytest.fixture
def never_seen_user(user: User) -> User:
    user.last_logged_in = None
    user.save()
    return user


@pytest.fixture
def partner():
    return Partner.objects.get_or_create(
        slug="dinum-ami",
        defaults={
            "name": "AMI",
            "authentication_identifier": "dinum-ami",
            "consent_is_enabled": True,
        },
    )[0]


@pytest.fixture
def partner_dn():
    return Partner.objects.get_or_create(
        slug="dinum-dn",
        defaults={
            "name": "Démarche Numérique",
            "consent_is_enabled": True,
            "authentication_identifier": "dinum-dn",
        },
    )[0]


@pytest.fixture
def partner_psl():
    return Partner.objects.get_or_create(
        slug="psl",
        defaults={
            "name": "Service Public",
            "consent_is_enabled": False,
            "authentication_identifier": "psl",
        },
    )[0]


@pytest.fixture
def partner_auth(partner, settings) -> dict[str, str]:
    secret = settings.PARTNERS_SECRETS[partner.slug]
    b64 = base64.b64encode(f"{partner.slug}:{secret}".encode()).decode()
    return {"authorization": f"Basic {b64}"}


@pytest.fixture
async def websocket(user: User, settings) -> AsyncGenerator[WebsocketCommunicator, Any]:
    token = jwt.encode({"sub": str(user.id)}, settings.AUTH_COOKIE_JWT_SECRET, algorithm="HS256")
    headers = [(b"cookie", f"token={token}".encode())]
    communicator = WebsocketCommunicator(
        application, "api/v1/users/notification/events/stream", headers=headers
    )
    await communicator.connect()
    yield communicator
    await communicator.disconnect()


@pytest.fixture(autouse=True)
def use_in_memory_channel_layer(settings) -> None:
    """We don't want django-channels to use the postgresql backend during tests."""
    settings.CHANNEL_LAYERS = {
        "default": {
            "BACKEND": "channels.layers.InMemoryChannelLayer",
        }
    }


@pytest.fixture
def notification(user: User, partner: Partner) -> Notification:
    return Notification.objects.create(
        user_id=user.id,
        content_body="Hello notification",
        content_title="Notification title",
        partner=partner,
    )


@pytest.fixture
def mobile_notification(mobile_registration: Registration, partner: Partner) -> Notification:
    return Notification.objects.create(
        user_id=mobile_registration.user.id,
        content_body="Hello notification",
        content_title="Notification title",
        partner=partner,
    )


@pytest.fixture
def mobile_registration(user: User, mobileAppSubscription: dict[str, Any]) -> Registration:
    return Registration.objects.create(user_id=user.id, subscription=mobileAppSubscription)


@pytest.fixture
def consent(user: User, partner: Partner) -> Consent:
    return Consent.objects.create(user=user, partner=partner, consent_datetime=now())


@pytest.fixture
def personal_data_consent(user: User) -> PersonalDataConsent:
    return PersonalDataConsent.objects.create(user=user, consent_datetime=now())


@pytest.fixture
def mobileAppSubscription() -> dict[str, Any]:
    subscription = {
        "app_version": "0.0-local",
        "device_id": "some-id",
        "fcm_token": "some-token",
        "model": "Google sdk_gphone64_arm64",
        "platform": "android",
    }
    return subscription


@pytest.fixture
def agent():
    user = DjangoUser.objects.create(
        username="agent-user",
        first_name="Simple",
        last_name="AGENT",
        email="simple@agent.com",
    )
    return Agent.objects.create(
        user=user,
        proconnect_sub="no-role",
        proconnect_last_login=now(),
    )


@pytest.fixture
def support_agent():
    user = DjangoUser.objects.create(
        username="agent-support-user",
        first_name="Support",
        last_name="AGENT",
        email="support@agent.com",
    )
    return Agent.objects.create(
        user=user,
        role=Agent.Role.SUPPORT,
        proconnect_sub="support",
        proconnect_last_login=now(),
    )


@pytest.fixture
def notifications_agent():
    user = DjangoUser.objects.create(
        username="agent-notifications-user",
        first_name="Notifications",
        last_name="AGENT",
        email="notifications@agent.com",
    )
    return Agent.objects.create(
        user=user,
        role=Agent.Role.NOTIFICATIONS,
        proconnect_sub="notifications",
        proconnect_last_login=now(),
    )


@pytest.fixture
def admin_agent():
    user = DjangoUser.objects.create(
        username="agent-admin-user",
        first_name="Admin",
        last_name="AGENT",
        email="admin@agent.com",
    )
    return Agent.objects.create(
        user=user,
        role=Agent.Role.ADMIN,
        proconnect_sub="admin",
        proconnect_last_login=now(),
    )


@pytest.fixture
def service(partner_dn: Partner) -> Service:
    return Service.objects.create(
        partner=partner_dn,
        item_type="ContacterAMI",
        title="Contacter l'équipe AMI",
        service_name="Faites-nous votre retour",
        description="Pour tout retour sur l'application AMI, vous pouvez nous contacter par le biais de ce formulaire",
        url="https://localhost:8000/commencer/todo?id_hash_fc={fc_hash}&id_version={app_version_id}",
        restricted_to="fake-fc-hash",
    )
