# Hand-written migration: Django cannot generate this primary key swap automatically.
#
# Replacing `replication_id` (the old primary key) with `id` (the copied source PK)
# requires dropping the unique constraints on AnonymizedPartner.id / AnonymizedUser.id,
# which Postgres refuses while the AnonymizedService and Anonymized*Consent foreign
# keys depend on them ("cannot drop constraint ... because other objects depend on it").
#
# The database operations run in this order:
# 1. fail fast if a table holds duplicate `id` values (they would block ADD PRIMARY KEY),
# 2. drop the foreign keys referencing AnonymizedUser / AnonymizedPartner,
# 3. drop `replication_id` (drops the old primary key), drop the old unique constraint
#    on `id`, then set `id` as the new primary key,
# 4. recreate the foreign keys, now referencing the `id` primary key.

import django.db.models.deletion
from django.db import migrations, models

TABLES = [
    "ami_notification_anonymized",
    "ami_user_anonymized",
    "ami_registration_anonymized",
    "ami_partner_anonymized",
    "ami_service_anonymized",
    "ami_consent_anonymized",
    "ami_anonymized_personal_data_consent",
]
# Tables whose `id` column carried a unique constraint (the FK target before this
# migration); they get it back when migrating back to replication_id.
UNIQUE_ID_TABLES = [
    "ami_user_anonymized",
    "ami_partner_anonymized",
    "ami_consent_anonymized",
    "ami_anonymized_personal_data_consent",
]

CHECK_DUPLICATE_IDS = """
DO $$ DECLARE t text; n int; BEGIN
    FOREACH t IN ARRAY ARRAY[{tables}] LOOP
        EXECUTE format(
            'SELECT count(*) FROM (SELECT 1 FROM %I GROUP BY id HAVING count(*) > 1 LIMIT 1) d', t
        ) INTO n;
        IF n > 0 THEN
            RAISE EXCEPTION 'Cannot use source ids as primary keys: table % holds duplicates', t;
        END IF;
    END LOOP;
END $$;
""".format(tables=", ".join(f"'{t}'" for t in TABLES))

DROP_FOREIGN_KEYS = """
DO $$ DECLARE r record; BEGIN
    FOR r IN (
        SELECT conname, conrelid::regclass AS table_name
        FROM pg_constraint
        WHERE contype = 'f'
          AND conrelid IN (
              'ami_service_anonymized'::regclass,
              'ami_consent_anonymized'::regclass,
              'ami_anonymized_personal_data_consent'::regclass
          )
    ) LOOP
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.table_name, r.conname);
    END LOOP;
END $$;
"""

USE_ID_AS_PRIMARY_KEY = "\n".join(
    f"""
ALTER TABLE {table} DROP COLUMN replication_id;
ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {table}_id_key;
ALTER TABLE {table} ADD PRIMARY KEY (id);"""
    for table in TABLES
)

RESTORE_REPLICATION_ID_AS_PRIMARY_KEY = "\n".join(
    line
    for table in TABLES
    for line in [
        f"ALTER TABLE {table} DROP CONSTRAINT {table}_pkey;",
        f"ALTER TABLE {table} ADD COLUMN replication_id uuid NOT NULL DEFAULT gen_random_uuid();",
        f"ALTER TABLE {table} ADD PRIMARY KEY (replication_id);",
        f"ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {table}_id_key;",
        (
            f"ALTER TABLE {table} ADD CONSTRAINT {table}_id_key UNIQUE (id);"
            if table in UNIQUE_ID_TABLES
            else ""
        ),
    ]
    if line
)

CREATE_FOREIGN_KEYS = """
ALTER TABLE ami_service_anonymized
    ADD CONSTRAINT ami_service_anonymized_partner_uuid_fk
    FOREIGN KEY (partner_uuid) REFERENCES ami_partner_anonymized (id)
    ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE ami_consent_anonymized
    ADD CONSTRAINT ami_consent_anonymized_user_id_fk
    FOREIGN KEY (user_id) REFERENCES ami_user_anonymized (id)
    ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE ami_consent_anonymized
    ADD CONSTRAINT ami_consent_anonymized_partner_uuid_fk
    FOREIGN KEY (partner_uuid) REFERENCES ami_partner_anonymized (id)
    ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE ami_anonymized_personal_data_consent
    ADD CONSTRAINT ami_anonymized_personal_data_consent_user_id_fk
    FOREIGN KEY (user_id) REFERENCES ami_user_anonymized (id)
    ON DELETE RESTRICT DEFERRABLE INITIALLY DEFERRED;
"""


class Migration(migrations.Migration):
    dependencies = [
        ("replication", "0015_alter_anonymizeduser_id_and_more"),
    ]

    operations = [
        migrations.RunSQL(CHECK_DUPLICATE_IDS, reverse_sql=migrations.RunSQL.noop),
        migrations.RunSQL(DROP_FOREIGN_KEYS, reverse_sql=CREATE_FOREIGN_KEYS),
        migrations.RunSQL(
            USE_ID_AS_PRIMARY_KEY,
            reverse_sql=RESTORE_REPLICATION_ID_AS_PRIMARY_KEY,
        ),
        migrations.RunSQL(CREATE_FOREIGN_KEYS, reverse_sql=DROP_FOREIGN_KEYS),
        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.RemoveField(
                    model_name="anonymizednotification",
                    name="replication_id",
                ),
                migrations.RemoveField(
                    model_name="anonymizeduser",
                    name="replication_id",
                ),
                migrations.RemoveField(
                    model_name="anonymizedregistration",
                    name="replication_id",
                ),
                migrations.RemoveField(
                    model_name="anonymizedpartner",
                    name="replication_id",
                ),
                migrations.RemoveField(
                    model_name="anonymizedservice",
                    name="replication_id",
                ),
                migrations.RemoveField(
                    model_name="anonymizedconsent",
                    name="replication_id",
                ),
                migrations.RemoveField(
                    model_name="anonymizedpersonaldataconsent",
                    name="replication_id",
                ),
                migrations.AlterField(
                    model_name="anonymizednotification",
                    name="id",
                    field=models.UUIDField(editable=False, primary_key=True, serialize=False),
                ),
                migrations.AlterField(
                    model_name="anonymizeduser",
                    name="id",
                    field=models.UUIDField(editable=False, primary_key=True, serialize=False),
                ),
                migrations.AlterField(
                    model_name="anonymizedregistration",
                    name="id",
                    field=models.UUIDField(editable=False, primary_key=True, serialize=False),
                ),
                migrations.AlterField(
                    model_name="anonymizedpartner",
                    name="id",
                    field=models.UUIDField(editable=False, primary_key=True, serialize=False),
                ),
                migrations.AlterField(
                    model_name="anonymizedservice",
                    name="id",
                    field=models.UUIDField(editable=False, primary_key=True, serialize=False),
                ),
                migrations.AlterField(
                    model_name="anonymizedconsent",
                    name="id",
                    field=models.UUIDField(editable=False, primary_key=True, serialize=False),
                ),
                migrations.AlterField(
                    model_name="anonymizedpersonaldataconsent",
                    name="id",
                    field=models.UUIDField(editable=False, primary_key=True, serialize=False),
                ),
                # The foreign keys now target the `id` primary key, no to_field needed.
                migrations.AlterField(
                    model_name="anonymizedservice",
                    name="partner",
                    field=models.ForeignKey(
                        db_column="partner_uuid",
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="services",
                        to="replication.anonymizedpartner",
                    ),
                ),
                migrations.AlterField(
                    model_name="anonymizedconsent",
                    name="user",
                    field=models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        to="replication.anonymizeduser",
                    ),
                ),
                migrations.AlterField(
                    model_name="anonymizedconsent",
                    name="partner",
                    field=models.ForeignKey(
                        db_column="partner_uuid",
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="consents",
                        to="replication.anonymizedpartner",
                    ),
                ),
                migrations.AlterField(
                    model_name="anonymizedpersonaldataconsent",
                    name="user",
                    field=models.OneToOneField(
                        on_delete=django.db.models.deletion.PROTECT,
                        to="replication.anonymizeduser",
                    ),
                ),
            ]
        ),
    ]
