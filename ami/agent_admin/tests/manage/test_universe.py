import uuid

import pytest

from ami.agent.models import Agent
from ami.agent_admin.models import AuditEntry
from ami.agent_admin.tests.utils import assert_query_fails_without_agent_admin_auth
from ami.service.models import Organism, Service, Universe


@pytest.mark.django_db
def test_list_universes(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get("/agent-admin/manage/universe/")
    assert response.pyquery("table").text().strip() == "Univers 1\ndétail"


@pytest.mark.django_db
def test_list_universes_empty(app, admin_agent: Agent) -> None:
    app.set_user(admin_agent.user)
    response = app.get("/agent-admin/manage/universe/")
    assert "Gestion des univers" in response.pyquery("main").text()
    assert response.pyquery("table").text().strip() == ""


@pytest.mark.django_db
def test_list_universes_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(app, "/agent-admin/manage/universe/")


@pytest.mark.django_db
def test_detail_universe(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.pk}/detail/")
    assert response.pyquery("table").text().strip() == "Organisme 1\nmodifier"


@pytest.mark.django_db
def test_detail_universes_empty(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.pk}/detail/")
    assert "Univers 1" in response.pyquery("main").text()
    assert response.pyquery("table").text().strip() == "Organisme 1\nmodifier"


@pytest.mark.django_db
def test_detail_universe_unknown_id(app, admin_agent: Agent) -> None:
    app.set_user(admin_agent.user)
    app.get(f"/agent-admin/manage/universe/{uuid.uuid4()}/detail/", status=404)


@pytest.mark.django_db
def test_detail_universes_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(
        app, f"/agent-admin/manage/universe/{uuid.uuid4()}/detail/"
    )


@pytest.mark.django_db
def test_add_universe(app, admin_agent: Agent) -> None:
    app.set_user(admin_agent.user)
    response = app.get("/agent-admin/manage/universe/add/")
    assert "Ajouter un univers" in response.pyquery("main").text()

    assert response.forms["universe-form"]["slug"].value == ""
    assert response.forms["universe-form"]["title"].value == ""
    assert response.forms["universe-form"]["pictogram"].value == ""
    assert response.forms["universe-form"]["enabled"].value is None


@pytest.mark.django_db
def test_add_universe_submit_validation_errors(app, admin_agent: Agent) -> None:
    app.set_user(admin_agent.user)
    response = app.get("/agent-admin/manage/universe/add/")
    response = response.forms["universe-form"].submit()
    assert response.context["form"].errors == {
        "slug": ["Ce champ est obligatoire."],
        "title": ["Ce champ est obligatoire."],
        "pictogram": ["Ce champ est obligatoire."],
    }


@pytest.mark.django_db
def test_add_universe_submit_success(app, admin_agent: Agent) -> None:
    app.set_user(admin_agent.user)
    response = app.get("/agent-admin/manage/universe/add/")
    assert Universe.objects.count() == 0

    response.forms["universe-form"]["slug"] = "univers-1"
    response.forms["universe-form"]["title"] = "Univers 1"
    response.forms["universe-form"]["pictogram"] = "pictogram-1"
    response.forms["universe-form"]["enabled"] = True

    response = response.forms["universe-form"].submit()
    assert Universe.objects.count() == 1
    universe = Universe.objects.get()
    assert response.headers["location"] == f"/agent-admin/manage/universe/{universe.id}/detail/"
    assert universe.slug == "univers-1"
    assert universe.title == "Univers 1"
    assert universe.pictogram == "pictogram-1"
    assert universe.enabled is True

    assert AuditEntry.objects.count() == 1
    ae1 = AuditEntry.objects.get()

    assert ae1.author == admin_agent
    assert ae1.author_first_name == "Admin"
    assert ae1.author_last_name == "AGENT"
    assert ae1.author_email == "admin@agent.com"
    assert ae1.author_proconnect_sub == "admin"
    assert ae1.action_type == "universes"
    assert ae1.action_code == "universe-added"
    assert ae1.extra_data == {
        "universe_slug": "univers-1",
    }


@pytest.mark.django_db
def test_add_universe_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(app, "/agent-admin/manage/universe/add/")


@pytest.mark.django_db
def test_edit_universe(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/")
    assert "Modifier un univers" in response.pyquery("main").text()

    assert response.forms["universe-form"]["slug"].value == "univers-1"
    assert response.forms["universe-form"]["title"].value == "Univers 1"
    assert response.forms["universe-form"]["pictogram"].value == "pictogram-1"
    assert response.forms["universe-form"]["enabled"].value == "on"


@pytest.mark.django_db
def test_edit_universe_unknown_id(app, admin_agent: Agent) -> None:
    app.set_user(admin_agent.user)
    app.get(f"/agent-admin/manage/universe/{uuid.uuid4()}/", status=404)


@pytest.mark.django_db
def test_edit_universe_submit_validation_errors(
    app, admin_agent: Agent, universe: Universe
) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/")
    response.forms["universe-form"]["slug"].value = ""
    response.forms["universe-form"]["title"].value = ""
    response.forms["universe-form"]["pictogram"].value = ""
    response.forms["universe-form"]["enabled"] = False
    response = response.forms["universe-form"].submit()
    assert response.context["form"].errors == {
        "slug": ["Ce champ est obligatoire."],
        "title": ["Ce champ est obligatoire."],
        "pictogram": ["Ce champ est obligatoire."],
    }


@pytest.mark.django_db
def test_edit_universe_submit_success(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/")

    response.forms["universe-form"]["slug"] = "univers-1-updated"
    response.forms["universe-form"]["title"] = "Univers 1 updated"
    response.forms["universe-form"]["pictogram"] = "pictogram-1-updated"
    response.forms["universe-form"]["enabled"] = False

    response = response.forms["universe-form"].submit()
    assert response.headers["location"] == f"/agent-admin/manage/universe/{universe.id}/detail/"
    assert Universe.objects.count() == 1
    universe.refresh_from_db()
    assert universe.slug == "univers-1-updated"
    assert universe.title == "Univers 1 updated"
    assert universe.pictogram == "pictogram-1-updated"
    assert universe.enabled is False

    response = response.follow()
    assert response.pyquery(".fr-notice.success").text() == "L’univers a bien été modifié."

    assert AuditEntry.objects.count() == 1
    ae1 = AuditEntry.objects.get()

    assert ae1.author == admin_agent
    assert ae1.author_first_name == "Admin"
    assert ae1.author_last_name == "AGENT"
    assert ae1.author_email == "admin@agent.com"
    assert ae1.author_proconnect_sub == "admin"
    assert ae1.action_type == "universes"
    assert ae1.action_code == "universe-updated"
    assert ae1.extra_data == {
        "universe_slug": "univers-1-updated",
        "old_universe_values_slug": "univers-1",
    }


@pytest.mark.django_db
def test_edit_universe_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(
        app, f"/agent-admin/manage/universe/{uuid.uuid4()}/"
    )


@pytest.mark.django_db
def test_delete_universe(app, admin_agent: Agent, universe: Universe, service: Service):
    app.set_user(admin_agent.user)
    service.universes.add(universe)
    response = app.post(f"/agent-admin/manage/universe/{universe.id}/delete/")
    assert response.headers["location"] == "/agent-admin/manage/universe/"
    assert Universe.objects.count() == 0
    assert Service.objects.count() == 1
    assert service.universes.count() == 0

    response = response.follow()
    assert response.pyquery(".fr-notice.success").text() == "L’univers a bien été supprimé."

    assert AuditEntry.objects.count() == 1
    ae1 = AuditEntry.objects.get()

    assert ae1.author == admin_agent
    assert ae1.author_first_name == "Admin"
    assert ae1.author_last_name == "AGENT"
    assert ae1.author_email == "admin@agent.com"
    assert ae1.author_proconnect_sub == "admin"
    assert ae1.action_type == "universes"
    assert ae1.action_code == "universe-removed"
    assert ae1.extra_data == {
        "universe_slug": "univers-1",
    }


@pytest.mark.django_db
def test_delete_universe_not_found(app, admin_agent: Agent):
    app.set_user(admin_agent.user)
    app.post(f"/agent-admin/manage/universe/{uuid.uuid4()}/delete/", status=404)


@pytest.mark.django_db
def test_delete_universe_method_not_allowed(app, admin_agent: Agent):
    app.set_user(admin_agent.user)
    app.get(f"/agent-admin/manage/universe/{uuid.uuid4()}/delete/", status=405)


@pytest.mark.django_db
def test_delete_universe_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(
        app, f"/agent-admin/manage/universe/{uuid.uuid4()}/delete/", method="post"
    )


@pytest.mark.django_db
def test_add_organism(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/organism/add/")
    assert "Ajouter un organisme" in response.pyquery("main").text()

    assert response.forms["organism-form"]["title"].value == ""
    assert response.forms["organism-form"]["url"].value == ""


@pytest.mark.django_db
def test_add_organism_submit_validation_errors(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/organism/add/")
    response = response.forms["organism-form"].submit()
    assert response.context["form"].errors == {
        "title": ["Ce champ est obligatoire."],
        "url": ["Ce champ est obligatoire."],
    }


@pytest.mark.django_db
def test_add_organism_submit_success(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/organism/add/")
    assert Organism.objects.count() == 1

    response.forms["organism-form"]["title"] = "Organisme 2"
    response.forms["organism-form"]["url"] = "url-organisme-2"

    response = response.forms["organism-form"].submit()
    assert response.headers["location"] == f"/agent-admin/manage/universe/{universe.id}/detail/"
    assert Organism.objects.count() == 2
    organism = Organism.objects.latest("created_at")
    assert organism.title == "Organisme 2"
    assert organism.url == "url-organisme-2"

    assert AuditEntry.objects.count() == 1
    ae1 = AuditEntry.objects.get()

    assert ae1.author == admin_agent
    assert ae1.author_first_name == "Admin"
    assert ae1.author_last_name == "AGENT"
    assert ae1.author_email == "admin@agent.com"
    assert ae1.author_proconnect_sub == "admin"
    assert ae1.action_type == "organisms"
    assert ae1.action_code == "organism-added"
    assert ae1.extra_data == {
        "organism_title": "Organisme 2",
        "universe_slug": "univers-1",
    }


@pytest.mark.django_db
def test_add_organism_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(
        app, f"/agent-admin/manage/universe/{uuid.uuid4()}/organism/add/"
    )


@pytest.mark.django_db
def test_edit_organism(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    organism = universe.organism_set.get()  # type: ignore[reportAttributeAccessIssue]
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/organism/{organism.id}/")
    assert "Modifier un organisme" in response.pyquery("main").text()

    assert response.forms["organism-form"]["title"].value == "Organisme 1"
    assert response.forms["organism-form"]["url"].value == "url-organisme-1"


@pytest.mark.django_db
def test_edit_organism_unknown_id(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    app.get(f"/agent-admin/manage/universe/{universe.id}/organism/{uuid.uuid4()}/", status=404)


@pytest.mark.django_db
def test_edit_organism_submit_validation_errors(
    app, admin_agent: Agent, universe: Universe
) -> None:
    app.set_user(admin_agent.user)
    organism = universe.organism_set.get()  # type: ignore[reportAttributeAccessIssue]
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/organism/{organism.id}/")
    response.forms["organism-form"]["title"].value = ""
    response.forms["organism-form"]["url"].value = ""
    response = response.forms["organism-form"].submit()
    assert response.context["form"].errors == {
        "title": ["Ce champ est obligatoire."],
        "url": ["Ce champ est obligatoire."],
    }


@pytest.mark.django_db
def test_edit_organism_submit_success(app, admin_agent: Agent, universe: Universe) -> None:
    app.set_user(admin_agent.user)
    organism = universe.organism_set.get()  # type: ignore[reportAttributeAccessIssue]
    response = app.get(f"/agent-admin/manage/universe/{universe.id}/organism/{organism.id}/")

    response.forms["organism-form"]["title"] = "Organisme 1 updated"
    response.forms["organism-form"]["url"] = "url-organisme-1-updated"

    response = response.forms["organism-form"].submit()
    assert response.headers["location"] == f"/agent-admin/manage/universe/{universe.id}/detail/"
    assert Universe.objects.count() == 1
    organism.refresh_from_db()
    assert organism.title == "Organisme 1 updated"
    assert organism.url == "url-organisme-1-updated"

    response = response.follow()
    assert response.pyquery(".fr-notice.success").text() == "L’organisme a bien été modifié."

    assert AuditEntry.objects.count() == 1
    ae1 = AuditEntry.objects.get()

    assert ae1.author == admin_agent
    assert ae1.author_first_name == "Admin"
    assert ae1.author_last_name == "AGENT"
    assert ae1.author_email == "admin@agent.com"
    assert ae1.author_proconnect_sub == "admin"
    assert ae1.action_type == "organisms"
    assert ae1.action_code == "organism-updated"
    assert ae1.extra_data == {
        "organism_title": "Organisme 1 updated",
        "old_organism_values_title": "Organisme 1",
        "universe_slug": "univers-1",
    }


@pytest.mark.django_db
def test_edit_organism_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(
        app, f"/agent-admin/manage/universe/{uuid.uuid4()}/organism/{uuid.uuid4()}/"
    )


@pytest.mark.django_db
def test_delete_organism(app, admin_agent: Agent, universe: Universe):
    app.set_user(admin_agent.user)
    organism = universe.organism_set.get()  # type: ignore[reportAttributeAccessIssue]
    response = app.post(
        f"/agent-admin/manage/universe/{universe.id}/organism/{organism.id}/delete/"
    )
    assert response.headers["location"] == f"/agent-admin/manage/universe/{universe.id}/detail/"
    assert Organism.objects.count() == 0
    assert Universe.objects.count() == 1

    response = response.follow()
    assert response.pyquery(".fr-notice.success").text() == "L’organisme a bien été supprimé."

    assert AuditEntry.objects.count() == 1
    ae1 = AuditEntry.objects.get()

    assert ae1.author == admin_agent
    assert ae1.author_first_name == "Admin"
    assert ae1.author_last_name == "AGENT"
    assert ae1.author_email == "admin@agent.com"
    assert ae1.author_proconnect_sub == "admin"
    assert ae1.action_type == "organisms"
    assert ae1.action_code == "organism-removed"
    assert ae1.extra_data == {
        "organism_title": "Organisme 1",
        "universe_slug": "univers-1",
    }


@pytest.mark.django_db
def test_delete_organism_not_found(app, admin_agent: Agent, universe: Universe):
    app.set_user(admin_agent.user)
    organism = universe.organism_set.get()  # type: ignore[reportAttributeAccessIssue]
    app.post(
        f"/agent-admin/manage/universe/{universe.id}/organism/{uuid.uuid4()}/delete/", status=404
    )
    app.post(
        f"/agent-admin/manage/universe/{uuid.uuid4()}/organism/{organism.id}/delete/", status=404
    )


@pytest.mark.django_db
def test_delete_organism_method_not_allowed(app, admin_agent: Agent):
    app.set_user(admin_agent.user)
    app.get(
        f"/agent-admin/manage/universe/{uuid.uuid4()}/organism/{uuid.uuid4()}/delete/", status=405
    )


@pytest.mark.django_db
def test_delete_organism_without_agent_admin_auth(app) -> None:
    assert_query_fails_without_agent_admin_auth(
        app,
        f"/agent-admin/manage/universe/{uuid.uuid4()}/organism/{uuid.uuid4()}/delete/",
        method="post",
    )
