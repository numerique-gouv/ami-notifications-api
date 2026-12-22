import base64
import os
import sys
from pathlib import Path

import dj_database_url
import sentry_sdk
from dotenv import dotenv_values
from sentry_sdk.integrations.django import DjangoIntegration

import ami.utils.csp
import ami.utils.sentry

CONFIG = {
    **dotenv_values(".env"),
    **dotenv_values(".env.local"),
}

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = CONFIG.get("DEBUG") == "true"
print(f"Debug mode: {DEBUG}")

dev_env_vars = dotenv_values(".env.development") if DEBUG else {}

CONFIG = {
    **CONFIG,
    **dev_env_vars,
    **os.environ,  # override loaded values with environment variables
}

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent


# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = CONFIG["DJANGO_SECRET_KEY"]
assert SECRET_KEY, "set a random DJANGO_SECRET_KEY in your .env.local file"

ALLOWED_HOSTS = CONFIG["ALLOWED_HOST"].split(",") if CONFIG["ALLOWED_HOST"] else []


# Application definition

INSTALLED_APPS = [
    "channels",
    "channels_postgres",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.postgres",
    "django.contrib.staticfiles",
    "mozilla_django_oidc",
    "corsheaders",
    "rest_framework",
    "widget_tweaks",
    "dsfr",
    "letsencrypt",
    "ami.amidsfr",
    "django.forms",
    "sass_processor",
    "django_tasks_db",
    "ami.authentication",
    "ami.checklist",
    "ami.annuaire_sp",
    "ami.fi",
    "ami.user",
    "ami.notification",
    "ami.agenda",
    "ami.followup",
    "ami.service",
    "ami.page",
    "ami.partner",
    "ami.api",
    "ami.utils",
    "ami.agent",
    "ami.agent_admin",
    "ami.replication",
    # This must come after all the apps, for drf-spectacular to be able to extract endpoints.
    "drf_spectacular",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.csp.ContentSecurityPolicyMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
    "ami.authentication.middleware.AMIJWTAuthCookieMiddleware",
    "ami.utils.middleware.TimezoneMiddleware",
]

ROOT_URLCONF = "ami.urls"


# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/6.0/howto/static-files/

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "static"
STATICFILES_DIRS = [
    BASE_DIR / "public" / "mobile-app" / "build",
]
STATICFILES_FINDERS = [
    "django.contrib.staticfiles.finders.FileSystemFinder",
    "django.contrib.staticfiles.finders.AppDirectoriesFinder",
    "sass_processor.finders.CssFinder",
]
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
WHITENOISE_ROOT = STATIC_ROOT

STORAGES = {
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

develop_loaders = [
    "django.template.loaders.filesystem.Loader",
    "django.template.loaders.app_directories.Loader",
]
production_loaders = [
    (
        "django.template.loaders.cached.Loader",
        [
            "django.template.loaders.filesystem.Loader",
            "django.template.loaders.app_directories.Loader",
        ],
    )
]
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [STATIC_ROOT],
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "ami.agent_admin.context_processors.messages",
            ],
            "loaders": develop_loaders if DEBUG else production_loaders,
        },
    },
]

WSGI_APPLICATION = "ami.wsgi.application"
ASGI_APPLICATION = "ami.asgi.application"


# Database
# https://docs.djangoproject.com/en/6.0/ref/settings/#databases

postgres_database = dj_database_url.parse(CONFIG["DATABASE_URL"])
data_ware_house = dj_database_url.parse(CONFIG["DATA_WARE_HOUSE_URL"])

DATABASES = {
    "default": postgres_database,
    "channels_postgres": postgres_database,
    "data_ware_house": {**data_ware_house, "TEST": {"NAME": "test_data_ware_house"}},
}

if (
    not ("staging-pr" in CONFIG.get("PUBLIC_APP_URL", "") or postgres_database == data_ware_house)
    or CONFIG.get("FORCE_DATA_WAREHOUSE_ROUTER") == "true"
):
    DATABASE_ROUTERS = ["ami.replication.router.DataWarehouseRouter"]

# Authentication
AUTHENTICATION_BACKENDS = [
    "django.contrib.auth.backends.ModelBackend",
    "ami.agent.auth.AgentAuthenticationBackend",
]

LOGIN_URL = "/agent-admin/login/"
LOGIN_REDIRECT_URL = "/agent-admin/"
LOGOUT_REDIRECT_URL = "/agent-admin/"

# Emails
MAILERS = {
    "default": {
        "BACKEND": "django.core.mail.backends.console.EmailBackend",
    },
}

# Tasks
TASKS = {"default": {"BACKEND": "django_tasks_db.DatabaseBackend"}}

# Password validation
# https://docs.djangoproject.com/en/6.0/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]


# Internationalization
# https://docs.djangoproject.com/en/6.0/topics/i18n/

LANGUAGE_CODE = "fr-fr"

TIME_ZONE = "UTC"

USE_I18N = True

USE_TZ = True

APPEND_SLASH = False
PUBLIC_APP_URL = CONFIG["PUBLIC_APP_URL"]

# Django Rest Framework

REST_FRAMEWORK = {
    "EXCEPTION_HANDLER": "ami.utils.drf.custom_exception_handler",
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PARSER_CLASSES": [
        # only allow JSON input (no form data)
        "rest_framework.parsers.JSONParser",
    ],
    "DEFAULT_AUTHENTICATION_CLASSES": [],  # Set it explicitely to empty, because by default it has basic auth and bypasses our own partner auth decorators.
}

SPECTACULAR_SETTINGS = {
    "TITLE": "AMI API",
    "DESCRIPTION": "API de l’Application Mobile Interministérielle",
    "VERSION": "1.0.0",
    "POSTPROCESSING_HOOKS": [
        "ami.utils.schemas.custom_postprocessing_hook",
        "drf_spectacular.hooks.postprocess_schema_enums",
    ],
}

# Cors
CORS_ALLOW_CREDENTIALS = True

# Reverse-proxy
ORIGINATING_IP_ADDRESS_ENV = CONFIG.get("ORIGINATING_IP_ADDRESS_ENV", "REMOTE_ADDR")


# Sentry
def before_send(event, hint):
    if "exc_info" in hint:
        _, exc_value, _ = hint["exc_info"]
        if hasattr(exc_value, "status_code") and exc_value.status_code == 401:
            return None
    return event


if CONFIG.get("SENTRY_DSN"):
    sentry_sdk.init(
        dsn=CONFIG.get("SENTRY_DSN", ""),
        environment=CONFIG.get("SENTRY_ENV", ""),
        event_scrubber=ami.utils.sentry.CustomEventScrubber(),
        integrations=[DjangoIntegration()],
        traces_sample_rate=float(CONFIG.get("SENTRY_TRACES_SAMPLE_RATE") or 1.0),
        before_send=before_send,  # Filter the exceptions being reported to Sentry.
    )

WEB_APP_ACCESS_KEYS = set(
    CONFIG["WEB_APP_ACCESS_KEYS"].split(",") if CONFIG.get("WEB_APP_ACCESS_KEYS") else []
)
WEB_APP_ACCESS_KEY_RATE_LIMIT = CONFIG.get("WEB_APP_ACCESS_KEY_RATE_LIMIT")
WEB_APP_ACCESS_KEY_RATE_LIMIT_DELAY = CONFIG.get("WEB_APP_ACCESS_KEY_RATE_LIMIT_DELAY")

# httpx connections
HTTPX_TIMEOUT = int(CONFIG.get("HTTPX_TIMEOUT", 25))

# FranceConnect authentication
AUTH_COOKIE_JWT_NAME = "token"
AUTH_COOKIE_JWT_SECRET = CONFIG["AUTH_COOKIE_JWT_SECRET"]
AUTH_COOKIE_JWT_SAMESITE = CONFIG["AUTH_COOKIE_JWT_SAMESITE"]
assert AUTH_COOKIE_JWT_SECRET, "set a random AUTH_COOKIE_JWT_SECRET in your .env.local file"
FC_AMI_CLIENT_ID = CONFIG["FC_AMI_CLIENT_ID"]
FC_AMI_CLIENT_SECRET = CONFIG["FC_AMI_CLIENT_SECRET"]
PUBLIC_FC_BASE_URL = CONFIG["PUBLIC_FC_BASE_URL"]

# This should not be set in production:
# It should be set in the .env.local file for local development
# and in the Scalingo staging and review apps as an env variable.
PUBLIC_FC_PROXY_BASE_URL = CONFIG.get("PUBLIC_FC_PROXY_BASE_URL")

FC_DATAPASS_EXTRA_SCOPES = (
    CONFIG["FC_DATAPASS_EXTRA_SCOPES"].split(",") if CONFIG.get("FC_DATAPASS_EXTRA_SCOPES") else []
)
FC_AMI_REDIRECT_URL = PUBLIC_APP_URL + "/login-callback"
FC_TOKEN_ENDPOINT = "/api/v2/token"
FC_JWKS_ENDPOINT = "/api/v2/jwks"
FC_USERINFO_ENDPOINT = "/api/v2/userinfo"
FC_AUTHORIZATION_ENDPOINT = "/api/v2/authorize"
FC_JWKS_ENDPOINT = "/api/v2/jwks"
FC_LOGOUT_CALLBACK_ENDPOINT = "/api/v2/client/logout-callback"
FC_LOGOUT_ENDPOINT = "/api/v2/session/end"

FEATURE_FLAG_REQUEST_ADDRESS_ON_LOGIN = (
    CONFIG.get("FEATURE_FLAG_REQUEST_ADDRESS_ON_LOGIN") == "true"
)

FC_DATA_PROVIDERS = {
    "api_particulier_quotient": "API Particulier - Quotient familial CAF & MSA",
    "api_particulier_vehicules": "API Particulier - Extrait d’immatriculation véhicule",
}

SECTOR_IDENTIFIER_URL = CONFIG.get("SECTOR_IDENTIFIER_URL", "")

# AMI-FI authentication
FI_CLIENT_ID = CONFIG["FI_CLIENT_ID"]
FI_CLIENT_SECRET = CONFIG["FI_CLIENT_SECRET"]
FI_IDP_ID = CONFIG["FI_IDP_ID"]
USERINFO_COOKIE_NAME = "ami-fi-userinfo"
USERINFO_COOKIE_SAMESITE = CONFIG["USERINFO_COOKIE_SAMESITE"]
FI_HASH_SALT = CONFIG["FI_HASH_SALT"]
assert FI_HASH_SALT, "set a random FI_HASH_SALT in your .env.local file"
FI_SESSION_AGE = CONFIG.get("FI_SESSION_AGE", 5 * 60)
FI_REDIRECT_URI = PUBLIC_FC_BASE_URL + "/api/v2/oidc-callback"
FI_SILENT_LOGIN_ENABLED = CONFIG.get("PUBLIC_FEATURE_FLAG_SILENT_FC_ENABLED") == "true"
FI_PUBLIC_KEY_PEM = CONFIG.get("FI_PUBLIC_KEY_PEM")
FI_PRIVATE_KEY_PEM = CONFIG.get("FI_PRIVATE_KEY_PEM")
FI_KEY_ID = CONFIG.get("FI_KEY_ID")

# Passkey options
PASSKEY_RP_NAME = CONFIG.get("PASSKEY_RP_NAME", "AMI")

# FC Hash options
FEATURE_FLAG_USE_FC_HASH_V2 = CONFIG.get("FEATURE_FLAG_USE_FC_HASH_V2") == "true"

# ProConnect authentication
OIDC_RP_SIGN_ALGO = "RS256"
OIDC_RP_CLIENT_ID = CONFIG["PRO_CONNECT_AGENT_ADMIN_CLIENT_ID"]
OIDC_RP_CLIENT_SECRET = CONFIG["PRO_CONNECT_AGENT_ADMIN_CLIENT_SECRET"]
OIDC_OP_AUTHORIZATION_ENDPOINT = CONFIG["PRO_CONNECT_BASE_URL"] + "/api/v2/authorize"
OIDC_OP_TOKEN_ENDPOINT = CONFIG["PRO_CONNECT_BASE_URL"] + "/api/v2/token"
OIDC_OP_JWKS_ENDPOINT = CONFIG["PRO_CONNECT_BASE_URL"] + "/api/v2/jwks"
OIDC_OP_USER_ENDPOINT = CONFIG["PRO_CONNECT_BASE_URL"] + "/api/v2/userinfo"
OIDC_AUTHENTICATION_CALLBACK_URL = "agent-admin:oidc_authentication_callback"
OIDC_RP_SCOPES = "openid email given_name usual_name"
OIDC_OP_LOGOUT_URL_METHOD = "ami.agent.auth.provider_logout"
OIDC_OP_LOGOUT_ENDPOINT = CONFIG["PRO_CONNECT_BASE_URL"] + "/api/v2/session/end"
OIDC_STORE_ID_TOKEN = True

# inactivity expiration delay for agent/admin sessions
ADMIN_SESSION_INACTIVIY_DELAY = int(CONFIG.get("ADMIN_SESSION_INACTIVIY_DELAY", "86400"))

# API particulier
API_PARTICULIER_BASE_URL = CONFIG["API_PARTICULIER_BASE_URL"]
API_PARTICULIER_RECIPIENT_ID = CONFIG["API_PARTICULIER_RECIPIENT_ID"]
API_PARTICULIER_QUOTIENT_ENDPOINT = (
    f"/v3/dss/quotient_familial/france_connect?recipient={API_PARTICULIER_RECIPIENT_ID}"
)
API_PARTICULIER_QUOTIENT_BASE_URL = API_PARTICULIER_BASE_URL

API_PARTICULIER_VEHICULES_ENDPOINT = "/v3/ants/extrait_immatriculation_vehicule/france_connect"
API_PARTICULIER_VEHICULES_BASE_URL = API_PARTICULIER_BASE_URL

# API data.education.gouv
API_DATA_EDUCATION_BASE_URL = CONFIG["API_DATA_EDUCATION_BASE_URL"]
API_DATA_EDUCATION_HOLIDAYS_ENDPOINT = (
    "/api/explore/v2.1/catalog/datasets/fr-en-calendrier-scolaire/exports/json"
)

# API api-lannuaire.service-public.gouv.fr
API_ANNUNAIRE_SP_BASE_URL = CONFIG["API_ANNUNAIRE_SP_BASE_URL"]
API_ANNUNAIRE_SP_ENDPOINT = (
    "/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/exports/json"
)

# Comarquage URLs
COMARQUAGE_ACTUS_URL = CONFIG["COMARQUAGE_ACTUS_URL"]
COMARQUAGE_THEMES_BASE_URL = CONFIG["COMARQUAGE_THEMES_BASE_URL"]
SP_ACTU_BASE_URL = CONFIG["SP_ACTU_BASE_URL"]

# Partners
PARTNERS_SECRETS = {}
for k, v in CONFIG.items():
    if not k.startswith("PARTNERS_") or not k.endswith("_SECRET"):
        continue
    slug = k
    slug = slug.replace("PARTNERS_", "")
    slug = slug.replace("_SECRET", "")
    slug = slug.replace("_", "-")
    slug = slug.lower()
    PARTNERS_SECRETS[slug] = v

PARTNERS_SECRET_HASHS = {}
for k, v in CONFIG.items():
    if not k.startswith("PARTNERS_") or not k.endswith("_SECRET_HASH"):
        continue
    slug = k
    slug = slug.replace("PARTNERS_", "")
    slug = slug.replace("_SECRET_HASH", "")
    slug = slug.replace("_", "-")
    slug = slug.lower()
    PARTNERS_SECRET_HASHS[slug] = v

FEATURE_FLAG_PARTNER_SLUG_AUTH = CONFIG.get("FEATURE_FLAG_PARTNER_SLUG_AUTH") == "true"
FEATURE_FLAG_PARTNER_CACHE_AUTH = CONFIG.get("FEATURE_FLAG_PARTNER_CACHE_AUTH") == "true"

# Consent
CONSENT_PSL_ENABLED = CONFIG.get("FEATURE_FLAG_CONSENT_PSL_ENABLED") == "true"
CONSENT_DINUM_DN_ENABLED = CONFIG.get("FEATURE_FLAG_CONSENT_DINUM_DN_ENABLED") == "true"
CONSENT_DINUM_AMI_ENABLED = CONFIG.get("FEATURE_FLAG_CONSENT_DINUM_AMI_ENABLED") == "true"
CONSENT_DINUM_RDVSP_ENABLED = CONFIG.get("FEATURE_FLAG_CONSENT_DINUM_RDVSP_ENABLED") == "true"

# PSL OTV variable
PARTNERS_PSL_OTV_JWT_CERT_PFX_B64 = CONFIG.get("PARTNERS_PSL_OTV_JWT_CERT_PFX_B64", "")
PARTNERS_PSL_OTV_JWT_CERT_PUBLIC_KEY = CONFIG.get("PARTNERS_PSL_OTV_JWT_CERT_PUBLIC_KEY", "")
PARTNERS_PSL_OTV_JWE_PUBLIC_KEY = CONFIG.get("PARTNERS_PSL_OTV_JWE_PUBLIC_KEY", "")

# Link checker options
LINK_CHECKER_REPORT_EMAIL = CONFIG.get("LINK_CHECKER_REPORT_EMAIL")

# Development utility views
FEATURE_FLAG_DEV_UTILS_RECIPIENT_FC_HASH = (
    CONFIG.get("FEATURE_FLAG_DEV_UTILS_RECIPIENT_FC_HASH") == "true"
)
FEATURE_FLAG_DEV_UTILS_HEALTH_DB_POOL = (
    CONFIG.get("FEATURE_FLAG_DEV_UTILS_HEALTH_DB_POOL") == "true"
)
FEATURE_FLAG_DEV_UTILS_REVIEW_APPS = CONFIG.get("FEATURE_FLAG_DEV_UTILS_REVIEW_APPS") == "true"

# Github App credentials to list open PRs
GITHUB_APP_ID = CONFIG.get("GITHUB_APP_ID", "")
GITHUB_APP_PRIVATE_KEY = (
    base64.b64decode(CONFIG.get("GITHUB_APP_PRIVATE_KEY", "")).decode()
    if CONFIG.get("GITHUB_APP_PRIVATE_KEY")
    else ""
)
STAGING_URL = CONFIG.get("STAGING_URL", "")

# Trusted navigation
TRUSTED_URLS = CONFIG.get("PUBLIC_TRUSTED_URLS", "")

# Channels
CHANNEL_UNAUTHORIZED_CODE = 4001

CHANNEL_LAYERS = {
    "default": {
        "BACKEND": "channels_postgres.core.PostgresChannelLayer",
        "CONFIG": postgres_database,
    }
}

# AppIDs for iOS
IOS_APP_IDS = CONFIG["IOS_APP_IDS"].split(",") if CONFIG.get("IOS_APP_IDS") else []

# Android package name, certificat fingerprints and key-hash values for passkeys
ANDROID_PACKAGE_NAME = CONFIG.get("ANDROID_PACKAGE_NAME")
ANDROID_CERT_FINGERPRINTS = (
    CONFIG["ANDROID_CERT_FINGERPRINTS"].split(",")
    if CONFIG.get("ANDROID_CERT_FINGERPRINTS")
    else []
)
ANDROID_APK_KEY_HASHES = (
    CONFIG["ANDROID_APK_KEY_HASHES"].split(",") if CONFIG.get("ANDROID_APK_KEY_HASHES") else []
)

# Credentials for firebase
GOOGLE_APPLICATION_CREDENTIALS = CONFIG.get("GOOGLE_APPLICATION_CREDENTIALS", "")

# Forms & DSFR
FORM_RENDERER = "django.forms.renderers.TemplatesSetting"
DSFR_USE_INTEGRITY_CHECKSUMS = False

# CSP headers
CSP_SETTINGS = ami.utils.csp.create_settings_from_env(CONFIG)
if "report-uri" in CSP_SETTINGS:
    SECURE_CSP_REPORT_ONLY = CSP_SETTINGS
else:
    SECURE_CSP = CSP_SETTINGS

if DEBUG:
    ALLOWED_HOSTS += [
        "localhost",
        "127.0.0.1",
    ]

if sys.argv and sys.argv[0].endswith("pytest"):
    MIDDLEWARE = [m for m in MIDDLEWARE if m != "whitenoise.middleware.WhiteNoiseMiddleware"]

    STORAGES["staticfiles"] = {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    }
