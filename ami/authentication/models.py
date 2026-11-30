import base64
import json
import uuid

from cryptography.fernet import Fernet
from django.conf import settings
from django.db import models

from ami.user.models import User


class Nonce(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    nonce = models.CharField(max_length=256)
    context = models.JSONField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "nonce"


class DataNonce(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    nonce = models.CharField(max_length=256)
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    encrypted_context = models.BinaryField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "data_nonce"

    def get_encryption(self):
        return Fernet(base64.urlsafe_b64encode(settings.SECRET_KEY.zfill(32)[:32].encode()))

    @property
    def context(self):
        if self.encrypted_context is None:
            return None
        return json.loads(self.get_encryption().decrypt(self.encrypted_context))

    @context.setter
    def context(self, data):
        self.encrypted_context = self.get_encryption().encrypt(json.dumps(data).encode())


class RevokedAuthToken(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    jti = models.CharField(unique=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "revoked_auth_token"
