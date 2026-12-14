from __future__ import annotations

import hashlib
import uuid

from django.db import models
from django.utils import timezone

from ami.service.models import Service


class AnonymizedModel(models.Model):
    # The anonymized classes are like the original ones, to the exception of :
    # * We have not included fields that could identify individuals
    # * The auto-added options of certains date fields have been removed to replicate the value from the original object
    # * The source PK is kept as a plain `id` field, unique when referenced by another anonymized model (FK)
    # * A generated `replication_id` UUID is the primary key of the anonymized table

    replication_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    class Meta:
        abstract = True

    @classmethod
    def from_source(cls, source):
        instance, _ = cls.objects.update_or_create(
            id=source.id,
            defaults=cls.defaults_from_source(source),
        )
        return instance

    @classmethod
    def defaults_from_source(cls, source):
        # Relations are copied by raw id: the related anonymized model is a different class
        # than the related source model, so only the id column value can be carried over.
        return {
            (key := field.attname if field.is_relation else field.name): getattr(source, key)
            for field in cls._meta.concrete_fields
            if not field.primary_key and field.name != "id"
        }


class AnonymizedNotification(AnonymizedModel):
    # Fields synchronized from the original class
    id = models.UUIDField(editable=False)
    user_id = models.UUIDField(null=True, db_index=True)
    content_title = models.CharField()
    content_body = models.CharField()
    # No `content_private_body` here.
    content_subheading = models.CharField(blank=True, null=True)
    content_icon = models.CharField(blank=True, null=True)
    content_link = models.CharField(blank=True, null=True)

    item_type = models.CharField(blank=True, null=True)
    item_id = models.CharField(blank=True, null=True)
    item_parent_partner_id = models.UUIDField(blank=True, null=True)
    item_parent_type = models.CharField(blank=True, null=True)
    item_parent_id = models.CharField(blank=True, null=True)
    item_status_label = models.CharField(blank=True, null=True)
    item_generic_status = models.CharField(blank=True, null=True)
    item_canal = models.CharField(blank=True, null=True)
    item_milestone_start_date = models.DateTimeField(blank=True, null=True)
    item_milestone_end_date = models.DateTimeField(blank=True, null=True)

    send_status = models.BooleanField(blank=True, null=True)
    partner_id = models.UUIDField(null=True)
    internal_url = models.CharField(blank=True, null=True)

    read = models.BooleanField(default=False)
    event_date = models.DateTimeField(default=timezone.now)
    try_push = models.BooleanField(blank=True, null=True)

    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta(AnonymizedModel.Meta):
        db_table = "ami_notification_anonymized"


class AnonymizedUser(AnonymizedModel):
    # Fields synchronized from original class
    # `id` is unique so that AnonymizedConsent.user can reference it
    id = models.UUIDField(unique=True, editable=False)
    last_logged_in = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta(AnonymizedModel.Meta):
        db_table = "ami_user_anonymized"


class AnonymizedRegistration(AnonymizedModel):
    # Fields synchronized from the original class
    id = models.UUIDField(editable=False)
    user_id = models.UUIDField(null=True, db_index=True)
    subscription = models.JSONField(blank=True, null=True)
    deleted_at = models.DateTimeField(null=True)
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta(AnonymizedModel.Meta):
        db_table = "ami_registration_anonymized"

    @classmethod
    def defaults_from_source(cls, source):
        defaults = super().defaults_from_source(source)
        if defaults.get("subscription"):
            sub = dict(defaults["subscription"])
            for field in ("device_id", "fcm_token"):
                if field in sub:
                    sub[field] = hashlib.sha256(sub[field].encode()).hexdigest()
            defaults["subscription"] = sub
        return defaults


class AnonymizedPartner(AnonymizedModel):
    # Fields synchronized from the original class
    # `id` is unique so that AnonymizedService.partner can reference it
    id = models.UUIDField(unique=True, editable=False)

    slug = models.SlugField(unique=True)
    name = models.CharField()
    icon = models.CharField(blank=True)
    link = models.CharField(blank=True, null=True)
    consent_is_enabled = models.BooleanField()
    displayed_on_front = models.BooleanField(default=True)
    # No authentication_identifier, ip_allow_list, trusted_base_uris
    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta(AnonymizedModel.Meta):
        db_table = "ami_partner_anonymized"


class AnonymizedService(AnonymizedModel):
    # Fields synchronized from the original class
    id = models.UUIDField(editable=False)

    partner_id: uuid.UUID  # For typing purposes: this is only a type annotation
    partner = models.ForeignKey(
        AnonymizedPartner,
        models.PROTECT,
        db_column="partner_uuid",
        to_field="id",
        related_name="services",
    )
    item_type = models.CharField()
    kind = models.CharField(
        max_length=10, choices=Service.Kind.choices, default=Service.Kind.CATALOG
    )
    # No restricted_to
    title = models.CharField()
    service_name = models.CharField(db_column="short_description")
    description = models.TextField()
    url = models.CharField()
    icon = models.CharField(blank=True)
    with_silent_login = models.BooleanField(default=False)
    with_followup_integration = models.BooleanField(default=False)

    created_at = models.DateTimeField()
    updated_at = models.DateTimeField()

    class Meta(AnonymizedModel.Meta):
        db_table = "ami_service_anonymized"


class AnonymizedConsent(AnonymizedModel):
    id = models.UUIDField(unique=True, editable=False)

    user = models.ForeignKey(AnonymizedUser, on_delete=models.PROTECT, to_field="id")
    partner = models.ForeignKey(
        AnonymizedPartner,
        models.PROTECT,
        db_column="partner_uuid",
        to_field="id",
        related_name="consents",
    )
    consent_datetime = models.DateTimeField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta(AnonymizedModel.Meta):
        db_table = "ami_consent_anonymized"
        unique_together = [("user", "partner")]


class AnonymizedPersonalDataConsent(AnonymizedModel):
    id = models.UUIDField(unique=True, editable=False)

    user = models.OneToOneField(AnonymizedUser, on_delete=models.PROTECT, to_field="id")
    consent_datetime = models.DateTimeField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta(AnonymizedModel.Meta):
        db_table = "ami_anonymized_personal_data_consent"
