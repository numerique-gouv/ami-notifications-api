import uuid

from django.db import models

from ami.partner.models import Partner
from ami.service.schemas import OrganismItem, ServicesItem, UniverseItem
from ami.user.models import User


class Universe(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    slug = models.SlugField(unique=True)
    title = models.CharField()
    pictogram = models.CharField()
    enabled = models.BooleanField()

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.title

    def to_universe_item(self):
        return UniverseItem(
            id=self.slug,
            title=self.title,
            pictogram=self.pictogram,
            organisms=[o.to_organism_item() for o in self.prefetched_organisms],  # type: ignore[reportAttributeAccessIssue]
            created_at=self.created_at,
            updated_at=self.updated_at,
        )


class Organism(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    universe_id: uuid.UUID  # For typing purposes: this is only a type annotation
    universe = models.ForeignKey(Universe, on_delete=models.deletion.CASCADE)

    title = models.CharField()
    url = models.CharField()

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def to_organism_item(self):
        return OrganismItem(
            title=self.title,
            url=self.url,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )


class Service(models.Model):
    class Kind(models.TextChoices):
        CATALOG = "catalog", "Catalogue"
        SOS = "sos", "SOS"
        STEPS = "steps", "Liste d’étapes"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    partner_id: uuid.UUID  # For typing purposes: this is only a type annotation
    partner = models.ForeignKey(
        Partner, models.PROTECT, db_column="partner_uuid", related_name="services"
    )
    item_type = models.CharField()

    kind = models.CharField(max_length=10, choices=Kind, default=Kind.CATALOG)

    title = models.CharField()
    service_name = models.CharField("Service", db_column="short_description")
    description = models.TextField()
    url = models.CharField()
    universes = models.ManyToManyField(Universe, related_name="services", blank=True)

    icon = models.CharField(blank=True)

    with_silent_login = models.BooleanField(default=False)
    with_followup_integration = models.BooleanField(default=False)

    restricted_to = models.CharField(
        null=True,
        blank=True,
        help_text="fc_hash des utilisateurs autorisés à voir cette démarche dans le catalogue de démarches, séparés par un espace. "
        "Laisser vide pour un accès à tous les utilisateurs.",
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # to delete from DB in a future release
    # partner_slug = models.CharField(
    #     choices=[(p.id, p.name) for p in partners.values()], db_column="partner_id", null=True
    # )

    class Meta:
        unique_together = [("kind", "partner", "item_type")]

    def to_services_item(self):
        return ServicesItem(
            partner_id=self.partner.slug,
            item_type=self.item_type,
            kind=self.kind,
            title=self.title,
            service_name=self.service_name,
            description=self.description,
            url=self.url,
            icon=self.icon,
            universes=[u.slug for u in self.universes.filter(enabled=True).order_by("title")],
            with_silent_login=self.with_silent_login,
            created_at=self.created_at,
            updated_at=self.updated_at,
        )

    def accessible_to(self, user: User):
        if not self.restricted_to:
            return True
        if user.fc_hash in [r.strip() for r in self.restricted_to.split(" ")]:
            return True
        return False
