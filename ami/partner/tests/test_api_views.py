import datetime
from unittest import mock

import pytest
from rest_framework.status import HTTP_200_OK

from ami.partner.models import Partner
from ami.tests.utils import assert_query_fails_without_auth, login
from ami.user.models import User


@pytest.mark.django_db
def test_get_partner_public_key(
    app,
    monkeypatch: pytest.MonkeyPatch,
    settings,
) -> None:
    # Given
    settings.PARTNERS_PSL_OTV_JWT_CERT_PUBLIC_KEY = "fake-public-otv-public-key"

    # When
    response = app.get("/api/v1/partner/otv/public_key")

    # Then
    assert response.status_code == HTTP_200_OK
    assert response.json == {"public_key": "fake-public-otv-public-key"}


@pytest.mark.django_db
def test_get_partners(app, user: User, monkeypatch: pytest.MonkeyPatch) -> None:
    login(app, user)

    duration_mock = mock.Mock(
        return_value=datetime.datetime(2026, 2, 14, 11, 16, tzinfo=datetime.timezone.utc)
    )
    monkeypatch.setattr(
        "ami.partner.api_views.DurationExpiration.compute_expires_at", duration_mock
    )

    Partner.objects.all().delete()
    Partner.objects.create(
        slug="new-1", name="New-1", consent_is_enabled=True, displayed_on_front=False
    )
    Partner.objects.create(
        slug="new-3", name="New-3", consent_is_enabled=False, displayed_on_front=True
    )
    Partner.objects.create(
        slug="new-2", name="New-2", consent_is_enabled=True, displayed_on_front=True
    )

    response = app.get("/api/v1/users/data/partners", status=200)
    assert response.json == {
        "status": "success",
        "items": [
            {
                "link": None,
                "name": "New-2",
                "slug": "new-2",
            },
            {
                "link": None,
                "name": "New-3",
                "slug": "new-3",
            },
        ],
        "expires_at": "2026-02-14T11:16:00Z",
    }


@pytest.mark.django_db
def test_get_partners_without_auth(app) -> None:
    assert_query_fails_without_auth(app, "/api/v1/users/data/partners")
