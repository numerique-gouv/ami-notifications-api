from urllib.parse import parse_qs, urlparse

import pytest

from ami.authentication.models import Nonce
from ami.partner.models import Partner
from ami.tests.utils import url_contains_param


@pytest.mark.django_db
def test_silent_login_ami_fi(
    settings,
    app,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    settings.PUBLIC_FC_PROXY_BASE_URL = "https://fake-fc-proxy"
    FAKE_NONCE = "some-random-nonce"
    monkeypatch.setattr("ami.authentication.views.generate_nonce", lambda: FAKE_NONCE)
    response = app.get("/silent-login-ami-fi")
    assert Nonce.objects.count() == 1
    nonce = Nonce.objects.get()
    assert nonce.nonce == FAKE_NONCE
    assert nonce.context == {"idp": "silent-ami-fi"}
    assert app.session["login_redirect_url"] == ""
    assert app.session["login_from_hash"] == ""
    assert response.status_code == 302
    redirected_url = response.headers["location"]
    assert redirected_url.startswith(
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/ami-fi-authorize-request/"
    )
    assert url_contains_param(
        "from_url",
        "https://localhost:5173/",
        redirected_url,
    )
    parsed = urlparse(redirected_url)
    redirected_url_query = parse_qs(parsed.query)
    fc_url = redirected_url_query["fc_url"][0]
    assert url_contains_param(
        "scope",
        "openid identite_pivot preferred_username email",
        fc_url,
    )
    assert url_contains_param(
        "redirect_uri",
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/",
        fc_url,
    )
    assert url_contains_param("response_type", "code", fc_url)
    assert url_contains_param("client_id", settings.FC_AMI_CLIENT_ID, fc_url)
    assert url_contains_param("state", f"{settings.FC_AMI_REDIRECT_URL}?state=", fc_url)
    assert url_contains_param("nonce", nonce.nonce, fc_url)
    assert url_contains_param("acr_values", "eidas1", fc_url)
    assert url_contains_param("prompt", "login", fc_url)
    assert url_contains_param("idp_hint", settings.FI_IDP_ID, fc_url)
    parsed = urlparse(fc_url)
    fc_url_query = parse_qs(parsed.query)
    state = fc_url_query["state"][0]
    state = state.replace(f"{settings.FC_AMI_REDIRECT_URL}?state=", "")


@pytest.mark.django_db
def test_silent_login_ami_fi_with_redirect_url_and_from_hash(
    settings,
    app,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    settings.PUBLIC_FC_PROXY_BASE_URL = "https://fake-fc-proxy"
    FAKE_NONCE = "some-random-nonce"
    monkeypatch.setattr("ami.authentication.views.generate_nonce", lambda: FAKE_NONCE)
    response = app.get(
        "/silent-login-ami-fi", {"redirect_url": "http://foo?bar", "from_hash": "page"}
    )
    assert Nonce.objects.count() == 1
    nonce = Nonce.objects.get()
    assert nonce.nonce == FAKE_NONCE
    assert nonce.context == {"idp": "silent-ami-fi"}
    assert app.session["login_redirect_url"] == "http://foo?bar"
    assert app.session["login_from_hash"] == "page"
    assert response.status_code == 302
    redirected_url = response.headers["location"]
    assert redirected_url.startswith(
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/ami-fi-authorize-request/"
    )
    assert url_contains_param(
        "from_url",
        "https://localhost:5173/",
        redirected_url,
    )
    parsed = urlparse(redirected_url)
    redirected_url_query = parse_qs(parsed.query)
    fc_url = redirected_url_query["fc_url"][0]
    assert url_contains_param(
        "scope",
        "openid identite_pivot preferred_username email",
        fc_url,
    )
    assert url_contains_param(
        "redirect_uri",
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/",
        fc_url,
    )
    assert url_contains_param("response_type", "code", fc_url)
    assert url_contains_param("client_id", settings.FC_AMI_CLIENT_ID, fc_url)
    assert url_contains_param("state", f"{settings.FC_AMI_REDIRECT_URL}?state=", fc_url)
    assert url_contains_param("nonce", nonce.nonce, fc_url)
    assert url_contains_param("acr_values", "eidas1", fc_url)
    assert url_contains_param("prompt", "login", fc_url)
    assert url_contains_param("idp_hint", settings.FI_IDP_ID, fc_url)
    parsed = urlparse(fc_url)
    fc_url_query = parse_qs(parsed.query)
    state = fc_url_query["state"][0]
    state = state.replace(f"{settings.FC_AMI_REDIRECT_URL}?state=", "")


@pytest.mark.django_db
def test_silent_login_ami_fi_with_trusted_redirect_url_and_from_hash(
    settings,
    app,
    monkeypatch: pytest.MonkeyPatch,
    partner,
) -> None:
    partner.trusted_base_uris = "http://foo"
    partner.save()
    settings.PUBLIC_FC_PROXY_BASE_URL = "https://fake-fc-proxy"
    FAKE_NONCE = "some-random-nonce"
    monkeypatch.setattr("ami.authentication.views.generate_nonce", lambda: FAKE_NONCE)
    response = app.get(
        "/silent-login-ami-fi", {"redirect_url": "http://foo?bar", "from_hash": "page"}
    )
    assert response.status_code == 302
    redirected_url = response.headers["location"]
    assert redirected_url.startswith(
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/ami-fi-authorize-request/"
    )


@pytest.mark.django_db
def test_silent_login_ami_fi_with_untrusted_redirect_url_and_from_hash(
    settings,
    app,
    monkeypatch: pytest.MonkeyPatch,
    partner,
    caplog,
) -> None:
    caplog.set_level("ERROR")
    Partner.objects.exclude(slug=partner.slug).delete()
    partner.trusted_base_uris = "http://bar"
    partner.save()
    settings.PUBLIC_FC_PROXY_BASE_URL = "https://fake-fc-proxy"
    response = app.get(
        "/silent-login-ami-fi", {"redirect_url": "http://foo?bar", "from_hash": "page"}
    )
    redirected_url = response.headers["location"]
    assert redirected_url == "https://localhost:5173/#/technical-error"
    assert caplog.messages == ["silent-ami-fi to disallowed URL"]


@pytest.mark.django_db
def test_silent_login_ami_fi_error(
    app,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    def fake_nonce():
        raise Exception()

    monkeypatch.setattr("ami.authentication.views.generate_nonce", fake_nonce)
    response = app.get("/silent-login-ami-fi")
    redirected_url = response.headers["location"]
    assert redirected_url == "https://localhost:5173/#/technical-error"


def test_login_ami_fi_flag_disabled(
    settings,
    app,
) -> None:
    settings.FI_SILENT_LOGIN_ENABLED = False
    app.get("/silent-login-ami-fi", status=404)


@pytest.mark.django_db
def test_silent_login_ami_fi_data_mode_foyer(
    settings,
    app,
    monkeypatch: pytest.MonkeyPatch,
    caplog,
) -> None:
    settings.PUBLIC_FC_PROXY_BASE_URL = "https://fake-fc-proxy"
    settings.FC_DATAPASS_EXTRA_SCOPES = []
    FAKE_NONCE = "some-random-nonce"
    monkeypatch.setattr("ami.authentication.views.generate_nonce", lambda: FAKE_NONCE)
    response = app.get("/silent-login-ami-fi?data-mode=foyer")
    assert response.location == "/#/technical-error"
    assert (
        caplog.messages[-1] == "foyer requested but cnaf_enfants/cnaf_quotient_familial are missing"
    )
    assert Nonce.objects.count() == 0

    settings.FC_DATAPASS_EXTRA_SCOPES = ["cnaf_enfants"]

    response = app.get("/silent-login-ami-fi?data-mode=foyer")
    nonce = Nonce.objects.get()
    assert nonce.nonce == FAKE_NONCE
    assert nonce.context == {"idp": "silent-ami-fi", "data-mode": "foyer"}
    assert app.session["login_redirect_url"] == ""
    assert app.session["login_from_hash"] == ""
    assert response.status_code == 302
    redirected_url = response.headers["location"]
    assert redirected_url.startswith(
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/ami-fi-authorize-request/"
    )
    assert url_contains_param(
        "from_url",
        "https://localhost:5173/",
        redirected_url,
    )
    parsed = urlparse(redirected_url)
    redirected_url_query = parse_qs(parsed.query)
    fc_url = redirected_url_query["fc_url"][0]
    assert url_contains_param(
        "scope",
        "openid identite_pivot preferred_username email",
        fc_url,
    )
    assert url_contains_param(
        "redirect_uri",
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/",
        fc_url,
    )
    assert parse_qs(urlparse(fc_url).query)["scope"] == [
        "openid identite_pivot preferred_username email cnaf_enfants"
    ]

    Nonce.objects.all().delete()
    settings.FC_DATAPASS_EXTRA_SCOPES = ["cnaf_enfants", "cnaf_quotient_familial"]
    response = app.get("/silent-login-ami-fi?data-mode=foyer")
    nonce = Nonce.objects.get()
    assert nonce.nonce == FAKE_NONCE
    assert nonce.context == {"idp": "silent-ami-fi", "data-mode": "foyer"}
    assert app.session["login_redirect_url"] == ""
    assert app.session["login_from_hash"] == ""
    assert response.status_code == 302
    redirected_url = response.headers["location"]
    assert redirected_url.startswith(
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/ami-fi-authorize-request/"
    )
    assert url_contains_param(
        "from_url",
        "https://localhost:5173/",
        redirected_url,
    )
    parsed = urlparse(redirected_url)
    redirected_url_query = parse_qs(parsed.query)
    fc_url = redirected_url_query["fc_url"][0]
    assert url_contains_param(
        "scope",
        "openid identite_pivot preferred_username email",
        fc_url,
    )
    assert url_contains_param(
        "redirect_uri",
        f"{settings.PUBLIC_FC_PROXY_BASE_URL}/",
        fc_url,
    )
    assert parse_qs(urlparse(fc_url).query)["scope"] == [
        "openid identite_pivot preferred_username email cnaf_enfants cnaf_quotient_familial"
    ]
