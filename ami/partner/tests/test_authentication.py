import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework.test import APIRequestFactory

from ami.partner.auth import AuthenticationFailed, PartnerBasicAuthentication
from ami.partner.models import Partner


@pytest.mark.django_db
def test_partner_authentication_success(settings, caplog, nocache):
    caplog.set_level("ERROR")

    partner = Partner.objects.create(
        slug="test", authentication_identifier="test", name="Partner", consent_is_enabled=True
    )
    settings.PARTNERS_SECRETS = {"test": "test"}
    request = APIRequestFactory().get("/")
    PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert getattr(request, "ami_partner") == partner
    assert not caplog.messages


@pytest.mark.django_db
def test_partner_authentication_unknown_partner(settings, caplog, nocache):
    caplog.set_level("ERROR")

    request = APIRequestFactory().get("/")
    with pytest.raises(AuthenticationFailed):
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert caplog.messages == ["API call with unknown partner authentication identifier"]


@pytest.mark.django_db
def test_partner_authentication_no_identifier(settings, caplog, nocache):
    caplog.set_level("ERROR")

    Partner.objects.create(
        slug="test", authentication_identifier="", name="Partner", consent_is_enabled=True
    )
    request = APIRequestFactory().get("/")
    with pytest.raises(AuthenticationFailed):
        PartnerBasicAuthentication().authenticate_credentials("", "", request)
    assert caplog.messages == ["API call with empty partner authentication identifier"]


@pytest.mark.django_db
def test_partner_authentication_unconfigured_password(settings, caplog, nocache):
    caplog.set_level("ERROR")

    Partner.objects.create(
        slug="test", authentication_identifier="test", name="Partner", consent_is_enabled=True
    )
    request = APIRequestFactory().get("/")
    with pytest.raises(AuthenticationFailed):
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert caplog.messages == ["API call to unconfigured partner"]


@pytest.mark.django_db
def test_partner_authentication_wrong_password(settings, caplog, nocache):
    caplog.set_level("ERROR")

    Partner.objects.create(
        slug="test", authentication_identifier="test", name="Partner", consent_is_enabled=True
    )
    settings.PARTNERS_SECRETS = {"test": "test2"}
    request = APIRequestFactory().get("/")
    with pytest.raises(AuthenticationFailed):
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert caplog.messages == ["API call with invalid partner authentication password"]


@pytest.mark.django_db
def test_partner_authentication_ip_allow_list(settings, caplog, nocache):
    caplog.set_level("ERROR")

    partner = Partner.objects.create(
        slug="test", authentication_identifier="test", name="Partner", consent_is_enabled=True
    )
    settings.PARTNERS_SECRETS = {"test": "test"}

    request = APIRequestFactory().get("/")
    partner.ip_allow_list = "198.51.100.12"
    partner.save()
    caplog.clear()
    with pytest.raises(AuthenticationFailed):
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert caplog.messages == ["API call from invalid partner IP"]

    request = APIRequestFactory().get("/")
    partner.ip_allow_list = "127.0.0.1"
    partner.save()
    PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert getattr(request, "ami_partner") == partner


@pytest.mark.django_db
def test_partner_authentication_ip_allow_list_custom_header(settings, caplog, nocache):
    caplog.set_level("ERROR")

    partner = Partner.objects.create(
        slug="test", authentication_identifier="test", name="Partner", consent_is_enabled=True
    )
    settings.PARTNERS_SECRETS = {"test": "test"}

    settings.ORIGINATING_IP_ADDRESS_ENV = "HTTP_X_REAL_IP"

    request = APIRequestFactory().get("/")
    partner.ip_allow_list = "198.51.100.12"
    partner.save()
    caplog.clear()
    with pytest.raises(AuthenticationFailed):
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert caplog.messages == ["API call from invalid partner IP"]

    request = APIRequestFactory().get("/", headers={"X-Real-IP": "198.51.100.12"})
    partner.ip_allow_list = "198.51.100.12"
    partner.save()
    PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert getattr(request, "ami_partner") == partner


@pytest.mark.django_db
def test_partner_authentication_with_slug(settings):
    partner = Partner.objects.create(
        slug="test", authentication_identifier="test-id", name="Partner", consent_is_enabled=True
    )
    settings.PARTNERS_SECRETS = {"test": "test"}
    request = APIRequestFactory().get("/")
    with pytest.raises(AuthenticationFailed):
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)

    settings.FEATURE_FLAG_PARTNER_SLUG_AUTH = True
    PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
    assert getattr(request, "ami_partner") == partner


@pytest.mark.django_db
def test_partner_authentication_cache(settings, caplog):
    caplog.set_level("ERROR")

    partner = Partner.objects.create(
        slug="test", authentication_identifier="test", name="Partner", consent_is_enabled=True
    )
    settings.PARTNERS_SECRETS = {"test": "test"}
    with CaptureQueriesContext(connection) as ctx:
        request = APIRequestFactory().get("/")
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
        assert getattr(request, "ami_partner") == partner
        query_count = len(ctx.captured_queries)

        request = APIRequestFactory().get("/")
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
        assert len(ctx.captured_queries) == query_count * 2

    settings.FEATURE_FLAG_PARTNER_CACHE_AUTH = True
    with CaptureQueriesContext(connection) as ctx:
        request = APIRequestFactory().get("/")
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
        assert len(ctx.captured_queries) == query_count

        request = APIRequestFactory().get("/")
        PartnerBasicAuthentication().authenticate_credentials("test", "test", request)
        assert len(ctx.captured_queries) == query_count  # no additional request
        assert str(getattr(request, "ami_partner").id) == str(partner.id)
        for attr in ("slug", "consent_is_enabled"):
            assert getattr(getattr(request, "ami_partner"), attr) == getattr(partner, attr)
