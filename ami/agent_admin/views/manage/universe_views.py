from django.contrib import messages
from django.db import transaction
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from ami.agent.decorators import (
    agent_login_required,
    role_admin_required,
)
from ami.agent_admin.forms import OrganismForm, UniverseForm
from ami.agent_admin.utils import audit
from ami.service.models import Organism, Universe


@agent_login_required
@role_admin_required
def list_universes(request):
    context = {
        "object_list": Universe.objects.all().order_by("title"),
        "btn_group": {
            "items": [
                {
                    "label": "Ajouter un univers",
                    "type": "button",
                    "onclick": f"window.location.href = '{reverse('agent-admin:manage:add-universe')}';",
                },
            ],
            "extra_classes": "fr-btns-group--inline fr-btns-group--form-actions",
        },
    }
    return render(request, "agent_admin/manage/list_universes.html", context)


def add_edit_universe(universe: Universe, request, for_update=True):
    if request.method == "POST":
        form = UniverseForm(data=request.POST, instance=universe, author=request.user.agent)
        if form.is_valid():
            with transaction.atomic():
                form.save()
            if for_update:
                messages.success(request, "L’univers a bien été modifié.")
            else:
                messages.success(request, "L’univers a bien été ajouté.")
            return redirect(reverse("agent-admin:manage:detail-universe", args=[universe.id]))
    else:
        form = UniverseForm(instance=universe, author=request.user.agent)
    buttons = []
    if for_update:
        buttons.append(
            {
                "label": "Annuler",
                "type": "button",
                "extra_classes": "fr-btn--secondary",
                "onclick": f"window.location.href = '{reverse('agent-admin:manage:detail-universe', args=[universe.id])}';",
            }
        )
        buttons.append(
            {
                "label": "Supprimer",
                "type": "button",
                "extra_classes": "fr-btn--secondary",
                "onclick": "confirmModal('modal-delete-universe');",
            }
        )
    else:
        buttons.append(
            {
                "label": "Annuler",
                "type": "button",
                "extra_classes": "fr-btn--secondary",
                "onclick": f"window.location.href = '{reverse('agent-admin:manage:list-universes')}';",
            }
        )
    buttons.append(
        {
            "label": "Enregistrer",
            "type": "submit",
        }
    )
    context = {
        "for_update": for_update,
        "instance": universe,
        "form": form,
        "btn_group": {
            "items": buttons,
            "extra_classes": "fr-btns-group--inline fr-btns-group--form-actions",
        },
    }
    return render(request, "agent_admin/manage/add_edit_universe.html", context)


@agent_login_required
@role_admin_required
def add_universe(request):
    universe = Universe()
    return add_edit_universe(universe, request, for_update=False)


@agent_login_required
@role_admin_required
def edit_universe(request, universe_id):
    universe = get_object_or_404(Universe, id=universe_id)
    return add_edit_universe(universe, request)


@agent_login_required
@role_admin_required
def detail_universe(request, universe_id):
    universe = get_object_or_404(Universe, id=universe_id)
    context = {
        "instance": universe,
        "object_list": universe.organism_set.order_by("title"),  # type: ignore[reportAttributeAccessIssue]
        "btn_group": {
            "items": [
                {
                    "label": "Ajouter un organisme",
                    "type": "button",
                    "onclick": f"window.location.href = '{reverse('agent-admin:manage:add-organism', args=[universe_id])}';",
                },
            ],
            "extra_classes": "fr-btns-group--inline fr-btns-group--form-actions",
        },
    }
    return render(request, "agent_admin/manage/detail_universe.html", context)


@agent_login_required
@role_admin_required
@require_http_methods(["POST"])
@csrf_exempt
def delete_universe(request, universe_id):
    universe = get_object_or_404(Universe, id=universe_id)
    with transaction.atomic():
        audit("universes:universe-removed", request.user.agent, {"universe": universe})
        universe.delete()

    messages.success(request, "L’univers a bien été supprimé.")
    return redirect(reverse("agent-admin:manage:list-universes"))


def add_edit_organism(organism: Organism, request, for_update=True):
    if request.method == "POST":
        form = OrganismForm(data=request.POST, instance=organism, author=request.user.agent)
        if form.is_valid():
            with transaction.atomic():
                form.save()
            if for_update:
                messages.success(request, "L’organisme a bien été modifié.")
            else:
                messages.success(request, "L’organisme a bien été ajouté.")
            return redirect(
                reverse("agent-admin:manage:detail-universe", args=[organism.universe_id])
            )
    else:
        form = OrganismForm(instance=organism, author=request.user.agent)
    buttons = [
        {
            "label": "Annuler",
            "type": "button",
            "extra_classes": "fr-btn--secondary",
            "onclick": f"window.location.href = '{reverse('agent-admin:manage:detail-universe', args=[organism.universe_id])}';",
        },
    ]
    if for_update:
        buttons.append(
            {
                "label": "Supprimer",
                "type": "button",
                "extra_classes": "fr-btn--secondary",
                "onclick": "confirmModal('modal-delete-organism');",
            }
        )
    buttons.append(
        {
            "label": "Enregistrer",
            "type": "submit",
        }
    )
    context = {
        "for_update": for_update,
        "instance": organism,
        "form": form,
        "btn_group": {
            "items": buttons,
            "extra_classes": "fr-btns-group--inline fr-btns-group--form-actions",
        },
    }
    return render(request, "agent_admin/manage/add_edit_organism.html", context)


@agent_login_required
@role_admin_required
def add_organism(request, universe_id):
    organism = Organism(universe_id=universe_id)
    return add_edit_organism(organism, request, for_update=False)


@agent_login_required
@role_admin_required
def edit_organism(request, universe_id, organism_id):
    organism = get_object_or_404(Organism, id=organism_id, universe_id=universe_id)
    return add_edit_organism(organism, request)


@agent_login_required
@role_admin_required
@require_http_methods(["POST"])
@csrf_exempt
def delete_organism(request, universe_id, organism_id):
    organism = get_object_or_404(Organism, id=organism_id, universe_id=universe_id)
    with transaction.atomic():
        audit("organisms:organism-removed", request.user.agent, {"organism": organism})
        organism.delete()

    messages.success(request, "L’organisme a bien été supprimé.")
    return redirect(reverse("agent-admin:manage:detail-universe", args=[universe_id]))
