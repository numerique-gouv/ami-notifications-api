import logging

from django.apps import apps
from django.db import utils

logger = logging.getLogger(__name__)


def replicate_anonymized_data(chunk_size=1000):
    replicate_anonymized_objects(
        "partner", "Partner", chunk_size
    )  # Partner should be replicated before Services (FK)
    replicate_anonymized_objects("notification", "Notification", chunk_size)
    replicate_anonymized_objects("user", "Registration", chunk_size)
    replicate_anonymized_objects("user", "User", chunk_size)
    replicate_anonymized_objects("service", "Service", chunk_size)
    replicate_anonymized_objects("user", "Consent", chunk_size)
    replicate_anonymized_objects("user", "PersonalDataConsent", chunk_size)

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
        count += chunk_size
    logger.info(f"Replicated {count} {model_name}s")
    return count
