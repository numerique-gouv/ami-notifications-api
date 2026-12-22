import asyncio
import logging
import uuid
from urllib.parse import urlencode

from django.conf import settings
from django.core import signing
from django.core.exceptions import ValidationError
from django.http import Http404, JsonResponse
from django.shortcuts import redirect
from django.urls import reverse
from django.views.decorators.http import require_GET

from ami.authentication.auth import create_jwt_token, generate_nonce, get_fc_token
from ami.authentication.exception import FCError
from ami.authentication.models import DataNonce, Nonce
from ami.partner.utils import is_allowed_url
from ami.user.data import (
    get_address_from_api_particulier_quotient,
    get_fc_userinfo,
    get_infos_foyer_from_api_particulier_quotient,
    get_infos_vehicles_from_api_particulier_vehicules,
)
from ami.utils.httpx import httpxAsyncClient

logger = logging.getLogger(__name__)


FC_ERROR_TRANSLATIONS = {
    "temporarily_unavailable": "Erreur lors de la FranceConnexion, veuillez réessayer plus tard.",
}

FC_ERROR_DESCRIPTION_TRANSLATIONS = {
    "authentication aborted due to a technical error on the authorization server": "La connexion "
    "a été interrompue à cause d’un problème technique sur le serveur d’autorisation.",
}


FC_BASE_SCOPES = ["openid", "identite_pivot", "preferred_username", "email"]


class ScopeRequestDenied(Exception):
    pass


def get_fc_scope_string(requested_scopes: list[str] | None = None, mode="ANY"):
    allowed_extra_scopes = settings.FC_DATAPASS_EXTRA_SCOPES
    requested_scopes_set = {x for x in requested_scopes or []}
    extra_scopes = []
    for scope in requested_scopes or []:
        if scope in allowed_extra_scopes:
            requested_scopes_set.remove(scope)
            extra_scopes.append(scope)
    if requested_scopes:
        if mode == "ANY" and not extra_scopes:
            raise ScopeRequestDenied()
        if mode == "ALL" and requested_scopes_set:
            raise ScopeRequestDenied()
    return " ".join(FC_BASE_SCOPES + extra_scopes)


def retry_fc_later(error_dict: dict | None = None):
    logger.debug("retry_fc_later", extra=error_dict)
    error_dict = error_dict or {}
    params: dict[str, str] = {
        "error": "Erreur lors de la FranceConnexion, veuillez réessayer plus tard.",
        "error_type": "FranceConnect",
        **error_dict,
    }
    return redirect(f"{settings.PUBLIC_APP_URL}/?{urlencode(params)}#/login")


def login(request, login_type):
    try:
        context = None
        if login_type == "silent-ami-fi":
            scope = get_fc_scope_string()
            if request.GET.get("data-fc-endpoint"):
                context = {
                    "idp": login_type,
                    "data-fc-endpoint": request.GET.get("data-fc-endpoint"),
                }
            else:
                context = {"idp": login_type}
            request.session["login_from_hash"] = request.GET.get("from_hash") or ""
            request.session["login_redirect_url"] = request.GET.get("redirect_url") or ""
            if request.session["login_redirect_url"] and not is_allowed_url(
                request.session["login_redirect_url"]
            ):
                logger.error(
                    "silent-ami-fi to disallowed URL",
                    extra={"url": request.session["login_redirect_url"]},
                )
                return redirect(f"{settings.PUBLIC_APP_URL}/#/technical-error")
        elif login_type == "relogin":
            scope = get_fc_scope_string()
            if request.GET.get("data-fc-endpoint"):
                context = {
                    "idp": login_type,
                    "data-fc-endpoint": request.GET.get("data-fc-endpoint"),
                }
            else:
                context = {"idp": login_type}
        else:
            scope = get_fc_scope_string()
            if settings.FEATURE_FLAG_REQUEST_ADDRESS_ON_LOGIN:
                try:
                    scope = get_fc_scope_string(["cnaf_adresse"])
                except ScopeRequestDenied:
                    # continue without address
                    logger.error("address requested on login but cnaf_adresse scope is missing")
            context = {}

        if "data-mode" in request.GET:
            data_mode = request.session["data-mode"] = context["data-mode"] = request.GET[
                "data-mode"
            ]
            if data_mode == "foyer":
                try:
                    scope = get_fc_scope_string(["cnaf_enfants", "cnaf_quotient_familial"])
                except ScopeRequestDenied:
                    logger.error(
                        "foyer requested but cnaf_enfants/cnaf_quotient_familial are missing"
                    )
                    return redirect("/#/technical-error")
            if data_mode == "vehicles":
                try:
                    scope = get_fc_scope_string(
                        [
                            "ants_extrait_immatriculation_vehicule_identite_particulier",
                            "ants_extrait_immatriculation_vehicule_adresse_particulier",
                            "ants_extrait_immatriculation_vehicule_statut_rattachement",
                            "ants_extrait_immatriculation_vehicule_donnees_immatriculation_vehicule",
                            "ants_extrait_immatriculation_vehicule_caracteristiques_techniques_vehicule",
                        ]
                    )
                except ScopeRequestDenied:
                    logger.error(
                        "mes_vehicules requested but one or more scopes among (ants_extrait_immatriculation_vehicule_identite_particulier,ants_extrait_immatriculation_vehicule_adresse_particulier,ants_extrait_immatriculation_vehicule_statut_rattachement,ants_extrait_immatriculation_vehicule_donnees_immatriculation_vehicule,ants_extrait_immatriculation_vehicule_caracteristiques_techniques_vehicule) are missing"
                    )
                    return redirect("/#/technical-error")

        NONCE = generate_nonce()
        nonce = Nonce.objects.create(
            nonce=NONCE,
            context=context,
        )

        use_proxy = bool(settings.PUBLIC_FC_PROXY_BASE_URL)
        fi_login = bool(login_type == "silent-ami-fi")

        redirect_uri: str = settings.FC_AMI_REDIRECT_URL
        state: str = str(nonce.id)
        if use_proxy:
            redirect_uri = f"{settings.PUBLIC_FC_PROXY_BASE_URL}/"
            state = f"{settings.FC_AMI_REDIRECT_URL}?state={nonce.id}"
        params = {
            "scope": scope,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "client_id": settings.FC_AMI_CLIENT_ID,
            "state": state,
            "nonce": NONCE,
            "acr_values": "eidas1",
            "prompt": "login",
        }
        if fi_login:
            params["idp_hint"] = settings.FI_IDP_ID

        login_url = (
            f"{settings.PUBLIC_FC_BASE_URL}{settings.FC_AUTHORIZATION_ENDPOINT}?{urlencode(params)}"
        )
        if use_proxy and fi_login:
            params = {
                "from_url": f"{settings.PUBLIC_APP_URL}/",
                "fc_url": login_url,
            }
            login_url = (
                f"{settings.PUBLIC_FC_PROXY_BASE_URL}/ami-fi-authorize-request/?{urlencode(params)}"
            )
        return redirect(login_url)
    except Exception as e:
        logger.exception(e)
        return redirect(f"{settings.PUBLIC_APP_URL}/#/technical-error")


@require_GET
def login_france_connect(request):
    return login(request, "fc")


@require_GET
def relogin_france_connect(request):
    return login(request, "relogin")


@require_GET
def silent_login_ami_fi(request):
    if not settings.FI_SILENT_LOGIN_ENABLED:
        raise Http404
    return login(request, "silent-ami-fi")


@require_GET
async def login_callback(request):
    try:
        code = request.GET.get("code")
        error = request.GET.get("error")
        error_description = request.GET.get("error_description", "")
        fc_state = request.GET.get("state", "")

        if error or not code:
            error = FC_ERROR_TRANSLATIONS.get(error, error)
            error_description = FC_ERROR_DESCRIPTION_TRANSLATIONS.get(
                error_description, error_description
            )
            return retry_fc_later(
                {
                    "error_code": "fc_error",
                    "error": error or "Erreur lors de la connexion",
                    "error_description": error_description,
                }
            )

        client_secret = settings.FC_AMI_CLIENT_SECRET
        if not client_secret:
            return JsonResponse({"error": "Client secret manquant"}, status=500)

        async with httpxAsyncClient() as httpx_async_client:
            # get FC token
            response_token_data, nonce_context = await get_fc_token(
                code=code,
                fc_state=fc_state,
                client_secret=client_secret,
                httpx_async_client=httpx_async_client,
            )

            id_token = response_token_data["id_token"]
            token_type = response_token_data.get("token_type", "")
            if not token_type:
                raise FCError("missing_token_type")
            access_token = response_token_data.get("access_token", "")
            if not access_token:
                raise FCError("missing_access_token")
            login_type = nonce_context.get("idp") or "fc"

            user_data_types = []
            data_fc_endpoint = None
            if nonce_context.get("data-mode") == "foyer":
                user_data_types.append("foyer")
            if nonce_context.get("data-mode") == "vehicles":
                user_data_types.append("vehicles")
                data_fc_endpoint_str: str | None = nonce_context.get("data-fc-endpoint")
                data_fc_endpoint = data_fc_endpoint_str.split(",") if data_fc_endpoint_str else []
            if login_type in ("fc", "relogin"):
                # required on relogin to check identity did not change
                user_data_types.append("userinfo")
            if login_type == "fc":
                # legacy data retrieval
                user_data_types.append("address")

            try:
                tasks = await get_user_data(
                    token_type=token_type,
                    access_token=access_token,
                    httpx_async_client=httpx_async_client,
                    create_user=bool(login_type == "fc"),
                    user_data_types=user_data_types,
                    data_fc_endpoint=data_fc_endpoint,
                )
            except* FCError as e:
                raise e.exceptions[0]

            # build user_data from previous calls
            user_data = {
                "id_token": id_token,
            }
            user_id, userinfo_result, decoded_user_data = None, {}, {}
            if "userinfo" in tasks:
                task_userinfo = tasks.pop("userinfo")
                userinfo_result, user_id = task_userinfo.result()
                decoded_user_data = userinfo_result.pop("decoded_user_data")
                user_data.update(userinfo_result)
                for key, task in tasks.items():
                    result = task.result()
                    if result:
                        user_data[key] = result

            data_nonce = None
            if nonce_context.get("data-mode") == "foyer":
                data_nonce = await DataNonce.objects.acreate(
                    nonce=generate_nonce(),
                    user=request.ami_user,
                    context={"foyer": tasks["foyer"].result()},
                )
            if nonce_context.get("data-mode") == "vehicles":
                data_nonce = await DataNonce.objects.acreate(
                    nonce=generate_nonce(),
                    user=request.ami_user,
                    context={"vehicles": tasks["vehicles"].result()},
                )

            request.session.pop("data-mode", "")

            # build redirect_url, depending on kind of login (fc, silent-ami-fi, relogin)
            if login_type in ("silent-ami-fi", "relogin"):
                params = {
                    "id_token": id_token,
                }
                login_redirect_url = request.session.get("login_redirect_url")
                if login_redirect_url:
                    params["login_redirect"] = signing.Signer().sign(login_redirect_url)
                if data_nonce:
                    params["data-nonce"] = str(data_nonce.id)

                if nonce_context.get("data-mode") == "foyer":
                    params["redirect_to_hash"] = "/profile/foyer"
                if nonce_context.get("data-mode") == "vehicles":
                    params["redirect_to_hash"] = "/profile/vehicles"

                redirect_url = f"{settings.PUBLIC_APP_URL}/?{urlencode(params)}#/login-callback"

                if login_type == "relogin" and (
                    not request.ami_user or request.ami_user.fc_hash != user_data["user_fc_hash"]
                ):
                    # initiate FC logout and redirect to logout callback

                    if data_nonce:
                        await data_nonce.adelete()

                    context = {"redirect_to_hash": request.session.get("login_from_hash")}
                    if request.ami_user:
                        context["user_does_not_match"] = True
                    else:
                        logging.error("relogin while not logged")
                        context["redirect_to_hash"] = "/technical-error"

                    return await logout(request, id_token, context=context)

                return redirect(redirect_url)

            # redirect with cookies for fc
            assert login_type == "fc"
            redirect_url = f"{settings.PUBLIC_APP_URL}/?{urlencode(user_data)}#/login-callback"
            response = redirect(redirect_url)

            jwt_token = create_jwt_token(user_id=str(user_id), jti=uuid.uuid4().hex)
            response.set_cookie(
                key=settings.AUTH_COOKIE_JWT_NAME,
                value=f"Bearer {jwt_token}",
                max_age=365 * 10 * 24 * 3600,
                secure=True,
                httponly=True,
                samesite=settings.AUTH_COOKIE_JWT_SAMESITE,
            )
            response.set_cookie(
                key=settings.USERINFO_COOKIE_NAME,
                value=signing.dumps(decoded_user_data),
                max_age=365 * 10 * 24 * 3600,
                secure=True,
                httponly=True,
                samesite=settings.USERINFO_COOKIE_SAMESITE,
            )
            return response

    except FCError as e:
        if e.code is None:
            return retry_fc_later()
        return retry_fc_later({"error_code": e.code})
    except Exception as e:
        logger.exception(e)
        return redirect(f"{settings.PUBLIC_APP_URL}/#/technical-error")


async def logout(request, id_token, context=None):
    nonce = await Nonce.objects.acreate(
        nonce=generate_nonce,
        context=context,
    )
    redirect_uri = f"{settings.PUBLIC_APP_URL}{reverse('logout-callback')}"
    params = {
        "id_token_hint": id_token,
        "post_logout_redirect_uri": redirect_uri,
        "state": str(nonce.id),
    }
    if settings.PUBLIC_FC_PROXY_BASE_URL:
        # overwrite parameters when using proxy
        params["state"] = f"{redirect_uri}?state={params['state']}"
        params["post_logout_redirect_uri"] = f"{settings.PUBLIC_FC_PROXY_BASE_URL}/"

    fc_logout_url = (
        f"{settings.PUBLIC_FC_BASE_URL}{settings.FC_LOGOUT_ENDPOINT}?{urlencode(params)}"
    )
    return redirect(fc_logout_url)


@require_GET
async def logout_france_connect(request):
    return await logout(request, id_token=request.GET.get("id_token_hint"))


@require_GET
def logout_callback(request):
    try:
        nonce = Nonce.objects.get(id=request.GET["state"])
    except (KeyError, Nonce.DoesNotExist, ValidationError):
        # silent redirection to login page
        return redirect(f"{settings.PUBLIC_APP_URL}/#/login")

    context = nonce.context or {}
    nonce.delete()

    if context.get("user_does_not_match"):
        redirect_to_hash = context.get("redirect_to_hash") or ""
        params = {
            "user_does_not_match": "",
            "redirect_to_hash": redirect_to_hash,
        }
        return redirect(f"{settings.PUBLIC_APP_URL}/?{urlencode(params)}")

    return redirect(f"{settings.PUBLIC_APP_URL}/?is_logged_out#/login")


async def get_user_data(
    *,
    token_type,
    access_token,
    httpx_async_client,
    create_user=True,
    user_data_types=None,
    data_fc_endpoint=None,
):
    tasks = {}

    task_kwargs = {"create_user": create_user}

    USER_DATA_TYPES = {
        "userinfo": {
            "func": get_fc_userinfo,
        },
        "address": {
            "func": get_address_from_api_particulier_quotient,
            "enabled": settings.FEATURE_FLAG_REQUEST_ADDRESS_ON_LOGIN,
        },
        "foyer": {
            "func": get_infos_foyer_from_api_particulier_quotient,
        },
        "vehicles": {
            "func": get_infos_vehicles_from_api_particulier_vehicules,
            "params": {"vehicule_registration_numbers": data_fc_endpoint},
        },
    }

    async with asyncio.TaskGroup() as task_group:
        for user_data_type in user_data_types or []:
            user_data_type_info = USER_DATA_TYPES[user_data_type]
            if user_data_type_info.get("enabled") is False:
                continue
            tasks[user_data_type] = task_group.create_task(
                user_data_type_info["func"](
                    token_type=token_type,
                    access_token=access_token,
                    params=user_data_type_info.get("params"),
                    httpx_async_client=httpx_async_client,
                    **task_kwargs,
                )
            )

    return tasks


def goto_redirect_url(request):
    try:
        url = signing.Signer().unsign(request.GET["url"])
    except (KeyError, signing.BadSignature):
        logger.error("goto-redirect-url with invalid URL")
        return redirect("/#/technical-error")
    return redirect(url)
