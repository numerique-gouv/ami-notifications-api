from django.db import migrations

sql_notification_partner_id = """
DROP TRIGGER IF EXISTS sync_notification_partner_uuid_tgr ON notification;
DROP FUNCTION IF EXISTS sync_notification_partner_uuid_func();

ALTER TABLE notification DROP COLUMN IF EXISTS partner_id;
"""


sql_notification_item_parent_partner_id = """
DROP TRIGGER IF EXISTS sync_notification_item_parent_partner_uuid_tgr ON notification;
DROP FUNCTION IF EXISTS sync_notification_item_parent_partner_uuid_func();

ALTER TABLE notification DROP COLUMN IF EXISTS item_parent_partner_id;
"""


class Migration(migrations.Migration):
    dependencies = [
        ("notification", "0026_remove_otv_scheduled"),
    ]

    operations = [
        migrations.RunSQL(sql=sql_notification_partner_id, reverse_sql=migrations.RunSQL.noop),
        migrations.RunSQL(
            sql=sql_notification_item_parent_partner_id, reverse_sql=migrations.RunSQL.noop
        ),
    ]
