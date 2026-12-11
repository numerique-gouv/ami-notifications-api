import uuid

from django.db import migrations, models

import ami.replication.models
import ami.service.models


class Migration(migrations.Migration):
    dependencies = [
        ("replication", "0013_registration_deleted_at"),
    ]

    operations = [
        migrations.CreateModel(
            name="AnonymizedPartner",
            fields=[
                (
                    "replication_id",
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("id", models.UUIDField(editable=False, unique=True)),
                ("slug", models.SlugField(unique=True)),
                ("name", models.CharField()),
                ("icon", models.CharField(blank=True)),
                ("link", models.CharField(blank=True, null=True)),
                ("consent_is_enabled", models.BooleanField()),
                ("displayed_on_front", models.BooleanField(default=True)),
                ("created_at", models.DateTimeField()),
                ("updated_at", models.DateTimeField()),
            ],
            options={
                "db_table": "ami_partner_anonymized",
            },
            bases=(ami.replication.models.AnonymizedModel,),
        ),
        migrations.CreateModel(
            name="AnonymizedService",
            fields=[
                (
                    "replication_id",
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ("id", models.UUIDField(editable=False)),
                (
                    "partner",
                    models.ForeignKey(
                        db_column="partner_uuid",
                        on_delete=models.PROTECT,
                        related_name="services",
                        to="replication.anonymizedpartner",
                        to_field="id",
                    ),
                ),
                ("item_type", models.CharField()),
                (
                    "kind",
                    models.CharField(
                        choices=ami.service.models.Service.Kind.choices,
                        default="catalog",
                        max_length=10,
                    ),
                ),
                ("title", models.CharField()),
                (
                    "service_name",
                    models.CharField(db_column="short_description"),
                ),
                ("description", models.TextField()),
                ("url", models.CharField()),
                ("icon", models.CharField(blank=True)),
                (
                    "with_silent_login",
                    models.BooleanField(default=False),
                ),
                (
                    "with_followup_integration",
                    models.BooleanField(default=False),
                ),
                ("created_at", models.DateTimeField()),
                ("updated_at", models.DateTimeField()),
            ],
            options={
                "db_table": "ami_service_anonymized",
            },
            bases=(ami.replication.models.AnonymizedModel,),
        ),
    ]
