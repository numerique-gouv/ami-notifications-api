import datetime
from dataclasses import dataclass, field

from ami.utils.schemas import ExpirationRule


@dataclass
class ServicesItem:
    partner_id: str
    item_type: str
    kind: str

    title: str
    service_name: str
    description: str
    url: str
    icon: str
    universes: list[str]

    with_silent_login: bool

    created_at: datetime.datetime
    updated_at: datetime.datetime


@dataclass
class OrganismItem:
    title: str
    url: str

    created_at: datetime.datetime
    updated_at: datetime.datetime


@dataclass
class UniverseItem:
    id: str
    title: str
    pictogram: str
    organisms: list[OrganismItem]

    created_at: datetime.datetime
    updated_at: datetime.datetime


@dataclass
class Services:
    items: list[ServicesItem] = field(default_factory=list[ServicesItem])
    universes: list[UniverseItem] = field(default_factory=list[UniverseItem])
    expires_at: datetime.datetime | None = field(default=None)

    def set_expires_at(self, expiration_rule: ExpirationRule):
        self.expires_at = expiration_rule.compute_expires_at()
