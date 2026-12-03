import pytest
from pytest_httpx import HTTPXMock

from ami.partner.models import Partner
from ami.service.data import get_services_data, get_universes_data
from ami.service.models import Organism, Service, Universe
from ami.service.schemas import (
    OrganismItem,
    ServicesItem,
    UniverseItem,
)
from ami.user.models import User


@pytest.mark.django_db
def test_get_services_data(
    user: User,
    partner_dn: Partner,
    partner_psl: Partner,
    httpx_mock: HTTPXMock,
) -> None:
    universe1 = Universe.objects.create(
        slug="univers-1",
        title="Univers 1",
        pictogram="pictogram-1",
        enabled=True,
    )
    universe2 = Universe.objects.create(
        slug="univers-2",
        title="Univers 2",
        pictogram="pictogram-2",
        enabled=True,
    )
    universe3 = Universe.objects.create(
        slug="univers-3",
        title="Univers 3",
        pictogram="pictogram-3",
        enabled=False,
    )
    service1 = Service.objects.create(
        partner=partner_psl,
        item_type="OperationTranquilliteVacances",
        title="Opération Tranquillité Vacances",
        service_name="Inscrivez-vous pour protéger votre domicile pendant votre absence",
        description="Pendant toute absence prolongée de votre domicile, vous pouvez vous inscrire à l'**opération tranquillité vacances**.",
        url="https://localhost:8000/mademarche/demarcheGenerique/?codeDemarche=OperationTranquilliteVacances&caller={back_param_token_jwt}",
        with_silent_login=True,
    )
    service1.universes.add(universe1, universe2, universe3)
    service2 = Service.objects.create(
        partner=partner_dn,
        item_type="ContacterAMI",
        title="Contacter l'équipe AMI",
        service_name="Faites-nous votre retour",
        description="Pour tout retour sur l'application AMI, vous pouvez nous contacter par le biais de ce formulaire",
        url="https://localhost:8000/commencer/todo?id_hash_fc={fc_hash}&id_version={app_version_id}",
        restricted_to=f"{user.fc_hash} another-fake-fc-hash",
    )
    Service.objects.create(
        partner=partner_dn,
        item_type="Restricted",
        title="Démarche restreinte",
        service_name="Non publiée",
        description="Cette démarche n'est pas encore visible pour tout le monde",
        url="https://localhost:8000/",
        restricted_to="another-fake-fc-hash",
    )
    Service.objects.create(
        partner=partner_dn,
        item_type="Restricted",
        kind=Service.Kind.SOS,
        title="Démarche restreinte",
        service_name="Non publiée",
        description="Cette démarche n'est pas encore visible pour tout le monde",
        url="https://localhost:8000/",
        restricted_to="another-fake-fc-hash",
    )
    Service.objects.create(
        partner=partner_dn,
        item_type="Restricted",
        kind=Service.Kind.STEPS,
        title="Démarche restreinte",
        service_name="Non publiée",
        description="Cette démarche n'est pas encore visible pour tout le monde",
        url="https://localhost:8000/",
        restricted_to="another-fake-fc-hash",
    )
    result = get_services_data(current_user=user)
    assert result == [
        ServicesItem(
            partner_id="dinum-dn",
            item_type="ContacterAMI",
            kind="catalog",
            title="Contacter l'équipe AMI",
            service_name="Faites-nous votre retour",
            description="Pour tout retour sur l'application AMI, vous pouvez nous contacter par le biais de ce formulaire",
            url="https://localhost:8000/commencer/todo?id_hash_fc={fc_hash}&id_version={app_version_id}",
            icon="",
            universes=[],
            with_silent_login=False,
            created_at=service2.created_at,
            updated_at=service2.updated_at,
        ),
        ServicesItem(
            partner_id="psl",
            item_type="OperationTranquilliteVacances",
            kind="catalog",
            title="Opération Tranquillité Vacances",
            service_name="Inscrivez-vous pour protéger votre domicile pendant votre absence",
            description="Pendant toute absence prolongée de votre domicile, vous pouvez vous inscrire à l'**opération tranquillité vacances**.",
            url="https://localhost:8000/mademarche/demarcheGenerique/?codeDemarche=OperationTranquilliteVacances&caller={back_param_token_jwt}",
            icon="",
            universes=["univers-1", "univers-2"],
            with_silent_login=True,
            created_at=service1.created_at,
            updated_at=service1.updated_at,
        ),
    ]


@pytest.mark.django_db
def test_get_universes_data(
    httpx_mock: HTTPXMock,
) -> None:
    universe1 = Universe.objects.create(
        slug="univers-1",
        title="Univers 1",
        pictogram="pictogram-1",
        enabled=True,
    )
    organism1 = Organism.objects.create(
        universe=universe1,
        title="Organisme 1",
        url="url-organisme-1",
    )
    universe2 = Universe.objects.create(
        slug="univers-2",
        title="Univers 2",
        pictogram="pictogram-2",
        enabled=True,
    )
    organism2 = Organism.objects.create(
        universe=universe2,
        title="Organisme 2",
        url="url-organisme-2",
    )
    organism3 = Organism.objects.create(
        universe=universe2,
        title="Organisme 3",
        url="url-organisme-3",
    )
    Universe.objects.create(
        slug="univers-3",
        title="Univers 3",
        pictogram="pictogram-3",
        enabled=False,
    )
    result = get_universes_data()
    assert result == [
        UniverseItem(
            id="univers-1",
            title="Univers 1",
            pictogram="pictogram-1",
            organisms=[
                OrganismItem(
                    title="Organisme 1",
                    url="url-organisme-1",
                    created_at=organism1.created_at,
                    updated_at=organism1.updated_at,
                )
            ],
            created_at=universe1.created_at,
            updated_at=universe1.updated_at,
        ),
        UniverseItem(
            id="univers-2",
            title="Univers 2",
            pictogram="pictogram-2",
            organisms=[
                OrganismItem(
                    title="Organisme 2",
                    url="url-organisme-2",
                    created_at=organism2.created_at,
                    updated_at=organism2.updated_at,
                ),
                OrganismItem(
                    title="Organisme 3",
                    url="url-organisme-3",
                    created_at=organism3.created_at,
                    updated_at=organism3.updated_at,
                ),
            ],
            created_at=universe2.created_at,
            updated_at=universe2.updated_at,
        ),
    ]
