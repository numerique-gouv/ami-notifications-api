from django.db.models import Prefetch

from ami.service.models import Organism, Service, Universe
from ami.service.schemas import ServicesItem, UniverseItem
from ami.user.models import User


def get_services_data(*, current_user: User) -> list[ServicesItem]:
    services = (
        Service.objects.all()
        .select_related("partner")
        .prefetch_related("universes")
        .order_by("title")
    )

    return [
        service.to_services_item() for service in services if service.accessible_to(current_user)
    ]


def get_universes_data() -> list[UniverseItem]:
    universes = (
        Universe.objects.filter(enabled=True)
        .prefetch_related(
            Prefetch(
                "organism_set",
                queryset=Organism.objects.order_by("title"),
                to_attr="prefetched_organisms",
            )
        )
        .order_by("title")
    )

    return [universe.to_universe_item() for universe in universes]
