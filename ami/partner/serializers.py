from rest_framework_dataclasses.serializers import DataclassSerializer

from ami.partner.schemas import PartnersSource


class PartnersSerializer(DataclassSerializer):
    class Meta:
        dataclass = PartnersSource
