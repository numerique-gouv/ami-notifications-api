import json
import logging
import uuid
from base64 import urlsafe_b64encode
from typing import Any

import jwt
from django.conf import settings
from django.utils.timezone import now

from ami.authentication.exception import FCError
from ami.authentication.schemas import data_providers
from ami.notification.models import ScheduledNotification
from ami.settings import API_PARTICULIER_RECIPIENT_ID
from ami.user.models import User
from ami.user.serializers import ApiParticulierCafSerializer, ApiParticulierVehiculeSerializer
from ami.user.utils import build_fc_hash
from ami.utils.httpx import AsyncClient, Response
from ami.utils.jwks_client import get_jwks_client

logger = logging.getLogger(__name__)


async def get_fc_userinfo(
    *,
    token_type: str,
    access_token: str,
    params: dict[str, str],
    httpx_async_client: AsyncClient,
    create_user: bool = True,
) -> tuple[dict[str, Any], uuid.UUID | None]:
    response = await httpx_async_client.get(
        f"{settings.PUBLIC_FC_BASE_URL}{settings.FC_USERINFO_ENDPOINT}",
        headers={"authorization": f"{token_type} {access_token}"},
    )
    if response.status_code != 200:
        raise FCError(code=None)

    userinfo_jws = response.text
    try:
        signing_key = get_jwks_client().get_signing_key_from_jwt(userinfo_jws)
        decoded_userinfo = jwt.decode(
            userinfo_jws, key=signing_key, options={"verify_aud": False}, algorithms=["ES256"]
        )
    except jwt.PyJWTError:
        logger.exception("error decoding FC userinfo")
        raise FCError(code=None)

    decoded_user_data = {
        k: v
        for k, v in decoded_userinfo.items()
        if k not in ["sub", "given_name_array", "aud", "exp", "iat", "iss"]
    }
    fc_hash = build_fc_hash(
        given_name=decoded_user_data["given_name"],
        family_name=decoded_user_data["family_name"],
        birthdate=decoded_user_data["birthdate"],
        gender=decoded_user_data["gender"],
        birthplace=decoded_user_data["birthplace"],
        birthcountry=decoded_user_data["birthcountry"],
    )
    decoded_user_data["sub"] = fc_hash

    create_welcome = False
    user = None
    if create_user:
        user, created = await User.objects.aget_or_create(
            fc_hash=fc_hash, defaults={"last_logged_in": now(), "fc_sub": decoded_userinfo["sub"]}
        )
        if created:
            create_welcome = True
        else:
            create_welcome = user.last_logged_in is None
            await User.objects.filter(pk=user.pk).aupdate(
                last_logged_in=now(), fc_sub=decoded_userinfo["sub"]
            )

        if create_welcome:
            await ScheduledNotification.acreate_welcome_scheduled_notification(user)

    result: dict[str, Any] = {
        "user_data": userinfo_jws,
        "decoded_user_data": decoded_user_data,
        "user_fc_hash": fc_hash,
    }

    return result, (user.id if user else None)


async def call_data_provider(
    *,
    token_type: str,
    access_token: str,
    provider_id: str,
    httpx_async_client: AsyncClient,
) -> Response:
    response = await httpx_async_client.get(
        data_providers[provider_id].url,
        headers={"authorization": f"{token_type} {access_token}"},
    )
    return response


async def call_api_particulier_quotient(
    *,
    token_type: str,
    access_token: str,
    httpx_async_client: AsyncClient,
) -> Response:
    response = await call_data_provider(
        token_type=token_type,
        access_token=access_token,
        provider_id="api_particulier_quotient",
        httpx_async_client=httpx_async_client,
    )
    return response


async def get_data_from_api_particulier_quotient(
    *, token_type: str, access_token: str, httpx_async_client: AsyncClient, **kwargs
):
    response = await call_api_particulier_quotient(
        token_type=token_type, access_token=access_token, httpx_async_client=httpx_async_client
    )
    if response.status_code != 200:
        log_error_to_sentry(response)
        return None
    return response.json()


async def get_address_from_api_particulier_quotient(
    *,
    token_type: str,
    access_token: str,
    params: dict[str, str],
    httpx_async_client: AsyncClient,
    **kwargs,
) -> str | None:
    data = await get_data_from_api_particulier_quotient(
        token_type=token_type, access_token=access_token, httpx_async_client=httpx_async_client
    )
    if data is None:
        return None
    if data.get("data", {}).get("adresse", {}):
        address_fields = ["numero_libelle_voie", "lieu_dit", "code_postal_ville", "pays"]
        address = {k: v or "" for k, v in data["data"]["adresse"].items() if k in address_fields}
        return urlsafe_b64encode(json.dumps(address).encode()).decode()


async def get_infos_foyer_from_api_particulier_quotient(
    *,
    token_type: str,
    access_token: str,
    params: dict[str, str],
    httpx_async_client: AsyncClient,
    **kwargs,
) -> str | None:
    raw_data = await get_data_from_api_particulier_quotient(
        token_type=token_type, access_token=access_token, httpx_async_client=httpx_async_client
    )
    if raw_data is None:
        return None
    data = raw_data["data"]
    serializer = ApiParticulierCafSerializer(data=data)
    if not serializer.is_valid():
        logger.error(
            "Invalid data in API Particulier CAF response", extra={"errors": serializer.errors}
        )
        return None
    # adjust data format
    data["timestamp"] = now().isoformat()
    if data["quotient_familial"]["fournisseur"] == "CNAF":
        data["quotient_familial"]["fournisseur"] = "CAF"
    return data


async def call_data_provider_with_params(
    *,
    token_type: str,
    access_token: str,
    provider_id: str,
    params: dict[str, str],
    httpx_async_client: AsyncClient,
) -> Response:
    url_params = "&".join(f"{k}={v}" for k, v in params.items())
    url = (
        f"{data_providers[provider_id].url}?{url_params}"
        if url_params
        else data_providers[provider_id].url
    )
    response = await httpx_async_client.get(
        url,
        headers={"authorization": f"{token_type} {access_token}"},
    )
    return response


async def call_api_particulier_vehicules(
    *,
    token_type: str,
    access_token: str,
    registration_number: str,
    httpx_async_client: AsyncClient,
) -> Response:
    params = {"recipient": API_PARTICULIER_RECIPIENT_ID, "immatriculation": registration_number}
    response = await call_data_provider_with_params(
        token_type=token_type,
        access_token=access_token,
        provider_id="api_particulier_vehicules",
        params=params,
        httpx_async_client=httpx_async_client,
    )
    return response


async def get_data_from_api_particulier_vehicules(
    *,
    token_type: str,
    access_token: str,
    registration_number: str,
    httpx_async_client: AsyncClient,
    **kwargs,
):
    response = await call_api_particulier_vehicules(
        token_type=token_type,
        access_token=access_token,
        registration_number=registration_number,
        httpx_async_client=httpx_async_client,
    )
    if response.status_code != 200:
        print(response.json())
        # log_error_to_sentry(response)
        return None
    return response.json()


async def get_infos_vehicles_from_api_particulier_vehicules(
    *,
    token_type: str,
    access_token: str,
    params: dict[str, str],
    httpx_async_client: AsyncClient,
    **kwargs,
) -> list[Any] | None:
    result = []
    print(
        '----------- get_infos_vehicles_from_api_particulier_vehicules params["vehicule_registration_numbers"]',
        params["vehicule_registration_numbers"],
    )
    for vehicules_registration_number in params["vehicule_registration_numbers"]:
        print(
            "----------- get_infos_vehicles_from_api_particulier_vehicules vehicules_registration_number",
            vehicules_registration_number,
        )
        raw_data = await get_data_from_api_particulier_vehicules(
            token_type=token_type,
            access_token=access_token,
            registration_number=vehicules_registration_number,
            httpx_async_client=httpx_async_client,
        )
        # print(raw_data)

        # {'data': {'identite_particulier': {'nom': 'CESAR', 'prenom': 'CLEOPATRE', 'sexe_etat_civil': 'F',
        #                                    'annee_date_naissance': 1992, 'mois_date_naissance': 5,
        #                                    'jour_date_naissance': 25, 'code_departement_naissance': '49'},
        #           'adresse_particulier': {'complement_information': None, 'num_voie': '12', 'type_voie': 'BOULEVARD',
        #                                   'libelle_voie': 'SAINT GERMAIN', 'code_postal_ville': '75006',
        #                                   'libelle_commune': 'PARIS', 'lieu_dit': None, 'etage_escalier_appartement': None,
        #                                   'extension': None, 'pays': 'FRANCE'},
        #           'statut_rattachement': 'titulaire',
        #           'donnees_immatriculation_vehicule': {'numero_immatriculation': 'TM-001-YB',
        #                                                'date_premiere_immatriculation': '2017-01-19',
        #                                                'statut_location': {'code': None, 'label': None}},
        #           'caracteristiques_techniques_vehicule': {'marque': 'PORSCHE', 'type_variante_version': '9PAED2202',
        #                                                    'denomination_commerciale': 'CAYENNE',
        #                                                    'masse_charge_maximale': 3080,
        #                                                    'categorie_vehicule': {'code': 'M1',
        #                                                                           'label': 'Véhicule de transport de personnes comportant au maximum 8 places assises outre le siège du conducteur'},
        #                                                    'genre_national': {'code': 'VP',
        #                                                                       'label': 'Véhicule Particulier'},
        #                                                    'cylindree': 4511,
        #                                                    'type_carburant': {'code': 'ES', 'label': 'Essence'},
        #                                                    'taux_co2': 378, 'classe_environnementale': {'code': 'Euro 4',
        #                                                                                                 'label': "Norme européenne d'émission Euro 4"}}},
        #  'links': {},
        #  'meta': {'identity_matching': {'family_name': 1.0, 'given_name': 1.0, 'birth_date': 1.0, 'overall_match': True}}}

        if raw_data is None:
            return None
        data = raw_data["data"]
        serializer = ApiParticulierVehiculeSerializer(data=data)
        if not serializer.is_valid():
            logger.error(
                "Invalid data in API Particulier - Extrait d’immatriculation véhicule response",
                extra={"errors": serializer.errors},
            )
            return None

        # if data["identite_particulier"]["jour_date_naissance"] and data["identite_particulier"]["mois_date_naissance"] and data["identite_particulier"]["annee_date_naissance"]:
        #     day: str = str(data["identite_particulier"]["jour_date_naissance"])
        #     month: str = str(data["identite_particulier"]["mois_date_naissance"])
        #     year: str = str(data["identite_particulier"]["annee_date_naissance"])
        #     date_naissance_string: str = day + '-' + month + '-' + year
        #     data["identite_particulier"]["date_naissance"] = datetime.strptime(date_naissance_string, '%d-%m-%Y').strftime('%d %B %Y')

        # adjust data format
        # data["timestamp"] = now().isoformat()
        # if data["quotient_familial"]["fournisseur"] == "CNAF":
        #     data["quotient_familial"]["fournisseur"] = "CAF"
        # return data
        result.append(data)
    return result  # return list[Any] ?


def log_error_to_sentry(response):
    extra = {
        "status_code": response.status_code,
        "response_text": response.text,
        "headers": response.headers,
    }
    try:
        extra["response_json"] = response.json()
    except json.JSONDecodeError:
        pass
    try:
        extra["X-Request-Id"] = response.headers.get("X-Request-Id")
    except ValueError:
        pass
    logger.error("Error", extra=extra)
