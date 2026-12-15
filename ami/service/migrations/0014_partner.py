from django.db import migrations

sql_service_partner_id = """
DROP TRIGGER IF EXISTS sync_service_partner_uuid_tgr ON service_service;
DROP FUNCTION IF EXISTS sync_service_partner_uuid_func();

ALTER TABLE service_service DROP COLUMN IF EXISTS partner_id;
"""


class Migration(migrations.Migration):
    dependencies = [
        ("service", "0013_with_followup_integration"),
    ]

    operations = [
        migrations.RunSQL(sql=sql_service_partner_id, reverse_sql=migrations.RunSQL.noop),
    ]
