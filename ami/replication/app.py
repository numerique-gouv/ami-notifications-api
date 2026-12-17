import logging

from django.apps import apps
from django.db import utils

logger = logging.getLogger(__name__)

# The order matters: partners are replicated before services, and users before
# consents, because the anonymized services and consents hold foreign keys to them.
REPLICATION_MODELS: list[tuple[str, str]] = [
    ("partner", "Partner"),
    ("notification", "Notification"),
    ("user", "Registration"),
    ("user", "User"),
    ("service", "Service"),
    ("user", "Consent"),
    ("user", "PersonalDataConsent"),
]


def replicate_anonymized_data(chunk_size=1000):
    for app_name, model_name in REPLICATION_MODELS:
        replicate_anonymized_objects(app_name, model_name, chunk_size)

    logger.info("Replication complete !")


def replicate_anonymized_objects(app_name: str, model_name: str, chunk_size=1000):
    logger.info(f"Start {model_name}s replications...")

    model = apps.get_model(app_name, model_name)
    anonymized_model = apps.get_model("replication", "Anonymized" + model_name)

    count = 0
    source_objects = getattr(model, "all_objects", None) or model.objects
    for model_object in source_objects.order_by("created_at").iterator(chunk_size=chunk_size):
        try:
            anonymized_model.from_source(model_object)
        except utils.DatabaseError as db_error:
            logger.error(f"Replication anonymized {model_name} error: {db_error}")
        count += 1
    logger.info(f"Replicated {count} {model_name}s")
    return count
