import datetime

import pytest
from freezegun import freeze_time

from ami.agent.models import Agent


@pytest.mark.django_db
def test_session_expiration(app, support_agent: Agent) -> None:
    initial_datetime = datetime.datetime(year=2026, month=12, day=3, hour=4, minute=5, second=6)

    with freeze_time(initial_datetime) as frozen_datetime:
        app.set_user(support_agent.user)
        app.get("/agent-admin/", status=200)
        assert app.session.get_expiry_date().strftime("%Y-%m-%d %H:%M") == "2026-12-04 04:05"
        frozen_datetime.tick(delta=datetime.timedelta(minutes=10))
        assert app.session.get_expiry_date().strftime("%Y-%m-%d %H:%M") == "2026-12-04 04:15"
