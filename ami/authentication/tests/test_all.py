import datetime
from base64 import urlsafe_b64encode

import pytest

from ami.authentication.auth import generate_nonce
from ami.authentication.views import ScopeRequestDenied, get_fc_scope_string


def test_generate_nonce(monkeypatch: pytest.MonkeyPatch) -> None:
    FAKE_TIME = datetime.datetime(2020, 12, 25, 17, 5, 55)
    FAKE_UUID = "fake-uuid"

    monkeypatch.setattr("ami.authentication.auth.uuid4", lambda: FAKE_UUID)
    monkeypatch.setattr("ami.authentication.auth.now", lambda: FAKE_TIME)
    assert generate_nonce() == urlsafe_b64encode(f"{FAKE_UUID}-{FAKE_TIME}".encode("utf8")).decode(
        "utf8"
    )


def test_get_fc_scope_string(settings):
    assert get_fc_scope_string() == "openid identite_pivot preferred_username email"
    assert get_fc_scope_string([]) == "openid identite_pivot preferred_username email"

    with pytest.raises(ScopeRequestDenied):
        get_fc_scope_string(["foo"])

    settings.FC_DATAPASS_EXTRA_SCOPES = ["foo"]
    assert get_fc_scope_string(["foo"]) == "openid identite_pivot preferred_username email foo"

    # default mode = ANY
    assert (
        get_fc_scope_string(["foo", "bar"]) == "openid identite_pivot preferred_username email foo"
    )

    # mode = ALL
    with pytest.raises(ScopeRequestDenied):
        get_fc_scope_string(["foo", "bar"], mode="ALL")
    settings.FC_DATAPASS_EXTRA_SCOPES = ["foo", "bar"]
    assert (
        get_fc_scope_string(["foo", "bar"], mode="ALL")
        == "openid identite_pivot preferred_username email foo bar"
    )


def test_goto_unsigned_url(app):
    resp = app.get("/goto-redirect-url", params={"url": "https://example.com"})
    assert resp.location == "/#/technical-error"


def test_goto_invalid_signed_url(app):
    resp = app.get("/goto-redirect-url", params={"url": "https://example.com:xtz"})
    assert resp.location == "/#/technical-error"
