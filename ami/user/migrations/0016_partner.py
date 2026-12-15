from django.db import migrations

sql_consent_partner_id = """
DROP TRIGGER IF EXISTS sync_consent_partner_uuid_tgr ON consent;
DROP FUNCTION IF EXISTS sync_consent_partner_uuid_func();

ALTER TABLE consent DROP COLUMN IF EXISTS partner_id;
"""


class Migration(migrations.Migration):
    dependencies = [
        ("user", "0015_remove_webpush_registrations"),
    ]

    operations = [
        migrations.RunSQL(sql=sql_consent_partner_id, reverse_sql=migrations.RunSQL.noop),
    ]
