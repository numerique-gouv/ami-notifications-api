from dataclasses import dataclass
from typing import Self

from django.conf import settings


@dataclass
class DataProvider:
    id: str
    label: str
    url: str

    @classmethod
    def from_settings(cls) -> dict[str, Self]:
        result = {}
        for key, label in settings.FC_DATA_PROVIDERS.items():
            base_url = getattr(settings, f"{key}_base_url".upper())
            endpoint = getattr(settings, f"{key}_endpoint".upper())
            result[key] = cls(
                key,
                label,
                f"{base_url}{endpoint}",
            )
        return result


data_providers = DataProvider.from_settings()
