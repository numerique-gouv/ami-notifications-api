from django.db import migrations


def forward(apps, schema_editor):
    ScheduledNotification = apps.get_model("notification", "ScheduledNotification")

    for scheduled_notification in ScheduledNotification.objects.filter(
        reference__startswith="ami-otv"
    ):
        scheduled_notification.delete()


class Migration(migrations.Migration):
    dependencies = [
        ("notification", "0025_add_user_id_index"),
    ]

    operations = [
        migrations.RunPython(forward, reverse_code=migrations.RunPython.noop),
    ]
