ifdef CONTAINER
  # We're on scalingo, don't use uv
  RUN :=
else
  RUN := uv run
endif

ssl-key.pem:
	# Generate some local SSL certs for development
	openssl req -x509 -newkey rsa:4096 -keyout ssl-key.pem -out ssl-cert.pem -sha256 -days 3650 -nodes -subj "/C=XX/ST=StateName/L=CityName/O=CompanyName/OU=CompanySectionName/CN=CommonNameOrHostname"

.PHONY: install
install:
	npm ci

.PHONY: lint-and-format
lint-and-format: install
	$(RUN) pre-commit run --all-files

.PHONY: test
test:
	DJANGO_SECRET_KEY=test-secret-key DJANGO_SETTINGS_MODULE=ami.settings FORCE_DATA_WAREHOUSE_ROUTER=true $(RUN) pytest -vvv -ll --ff -x --reuse-db ami

.PHONY: test-create-db
test-create-db:
	DJANGO_SETTINGS_MODULE=ami.settings FORCE_DATA_WAREHOUSE_ROUTER=true $(RUN) pytest -vvv -ll --ff -x --reuse-db ami --create-db

.PHONY: test-ci
test-ci:
	DJANGO_SETTINGS_MODULE=ami.settings FORCE_DATA_WAREHOUSE_ROUTER=true $(RUN) pytest ami

.PHONY: statics
statics:
	$(RUN) python manage.py compilescss
	$(RUN) python manage.py collectstatic --noinput

.PHONY: dev
dev: ssl-key.pem
	DEBUG=true $(RUN) uvicorn ami.asgi:application --reload --ssl-keyfile ssl-key.pem --ssl-certfile ssl-cert.pem --host localhost --port 8000

.PHONY: build-app
build-app:
	cd public/mobile-app && npm ci --include "dev" && npm run build

.PHONY: migrate
migrate:
	$(RUN) python manage.py migrate --fake-initial

.PHONY: migrate-data-ware-house
migrate-data-ware-house:
	$(RUN) python manage.py migrate --database=data_ware_house replication

.PHONY: publish-scheduled-notifications
publish-scheduled-notifications:
	$(RUN) python manage.py publish-scheduled-notifications

.PHONY: cleanup-db
cleanup-db:
	$(RUN) python manage.py cleanup-db

.PHONY: replicate-anonymized-data
replicate-anonymized-data:
	$(RUN) python manage.py replicate-anonymized-data

.PHONY: db-worker
db-worker:
	$(RUN) python manage.py db_worker

.PHONY: init-checklists
init-checklists:
	$(RUN) python manage.py init_checklists

.PHONY: init-annuaire
init-annuaire:
	$(RUN) python manage.py init_annuaire

.PHONY: check-links
check-links:
	$(RUN) python manage.py check_links --sentry

.PHONY: init-sp-actus
init-sp-actus:
	$(RUN) python manage.py import_sp_actus

.PHONY: daily-cron
daily-cron: init-annuaire check-links init-sp-actus
