from ami.authentication.models import DataNonce


def test_encrypted_context():
    data_nonce = DataNonce()
    assert data_nonce.context is None

    data_nonce.context = {"foo": "bar"}
    assert data_nonce.encrypted_context
    assert data_nonce.context == {"foo": "bar"}
