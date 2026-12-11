import copy
import ipaddress
import json
from typing import cast

from django import forms
from django.core import validators
from django.core.exceptions import ValidationError
from django.urls import reverse
from django.utils.timezone import now
from rest_framework.renderers import JSONRenderer

from ami.agent.models import Agent
from ami.agent_admin.utils import audit
from ami.amidsfr.forms import AMIDsfrBaseForm
from ami.amidsfr.widgets import AutocompleteInput, ToggleInput
from ami.checklist.models import CheckList
from ami.page.models import Page, Section
from ami.partner.models import Partner
from ami.service.models import Organism, Service, Universe
from ami.user.models import User


class AgentForm(forms.ModelForm, AMIDsfrBaseForm):
    class Meta:
        model = Agent
        fields = ["role"]

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        self.old_role = self.instance.role

    def save(self, commit=True):
        super().save(commit=commit)
        new_role = self.instance.role

        if self.old_role is None:
            action = "access:role-added"
            extra_data = {"agent": self.instance, "new_role": new_role}
        elif new_role is None:
            action = "access:role-removed"
            extra_data = {"agent": self.instance, "old_role": self.old_role}
        else:
            action = "access:role-updated"
            extra_data = {"agent": self.instance, "new_role": new_role, "old_role": self.old_role}
        audit(action, self.author, extra_data)

        return self.instance


AgentFormSet = forms.modelformset_factory(Agent, extra=0, form=AgentForm)


def simulate_event_call(partner, payload):
    from ami.notification.api_views_v2 import (
        PartnerCreateEventNotFoundException,
        partner_process_create_event_message,
    )
    from ami.notification.serializers import PartnerEventCreateSerializerV2

    serializer = PartnerEventCreateSerializerV2(data=payload, partner=partner)
    if serializer.is_valid(raise_exception=False):
        try:
            _, response_data = partner_process_create_event_message(
                partner, serializer.validated_data
            )
        except PartnerCreateEventNotFoundException as e:
            errors = {None: [str(e)]}
            return None, errors
    else:
        return None, cast(dict, serializer.errors)
    return cast(dict, response_data), None


class NotificationForm(AMIDsfrBaseForm):
    recipient_fc_hash = forms.CharField()

    content_title = forms.CharField()
    content_body = forms.CharField(
        widget=forms.Textarea(attrs={"rows": 4}),
    )
    content_private_body = forms.CharField(
        widget=forms.Textarea(attrs={"rows": 4}),
        required=False,
    )
    content_subheading = forms.CharField(
        required=False,
    )
    content_icon = forms.CharField(
        required=False,
    )
    content_link = forms.CharField(
        required=False,
    )

    item_type = forms.CharField(
        required=False,
    )
    item_id = forms.CharField(
        required=False,
    )
    item_parent_partner_id = forms.ChoiceField(
        required=False,
    )
    item_parent_type = forms.CharField(
        required=False,
    )
    item_parent_id = forms.CharField(
        required=False,
    )
    item_status_label = forms.CharField(
        required=False,
    )
    item_generic_status = forms.ChoiceField(
        required=False,
        choices=[("", "--------"), ("new", "new"), ("wip", "wip"), ("closed", "closed")],
    )
    item_canal = forms.CharField(
        required=False,
    )
    item_milestone_start_date = forms.DateTimeField(
        required=False,
        widget=forms.DateTimeInput(attrs={"type": "datetime-local"}),
    )
    item_milestone_end_date = forms.DateTimeField(
        required=False,
        widget=forms.DateTimeInput(attrs={"type": "datetime-local"}),
    )

    event_date = forms.DateTimeField(
        initial=now,
        widget=forms.DateTimeInput(
            attrs={"type": "datetime-local"}, format="%Y-%m-%dT%H:%M:00.000%Z"
        ),
    )
    valid_until = forms.DateTimeField(
        required=False,
        widget=forms.DateTimeInput(
            attrs={"type": "datetime-local"}, format="%Y-%m-%dT%H:%M:00.000%Z"
        ),
    )
    try_push = forms.BooleanField(
        required=False,
        initial=False,
        widget=ToggleInput,
    )

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["recipient_fc_hash"].widget = AutocompleteInput(
            autocomplete_url=reverse("agent-admin:api-users")
        )
        self.fields["item_parent_partner_id"].choices = [("", "--------")] + [  # type: ignore
            (p.slug, p.name) for p in Partner.objects.all().order_by("name")
        ]

    def submit(self):
        payload = json.loads(JSONRenderer().render(self.cleaned_data))
        # remove empty values
        payload = {k: v for k, v in payload.items() if v not in ["", None]}

        # send notification as AMI partner
        partner = Partner.objects.get(slug="dinum-ami")

        response_data, errors = simulate_event_call(partner, payload)

        if errors:
            for key, values in cast(dict, errors).items():
                for value in values:
                    if key in self.fields:
                        self.add_error(key, value)
                    else:
                        self.add_error(None, value)
        elif response_data:
            # notification request accepted
            message_content = []
            for key, value in response_data.items():
                message_content.append(f"{key}: {value}")
            return "<br />".join(message_content)


class UserSearchForm(AMIDsfrBaseForm):
    fc_hash = forms.CharField(label="Identifiant FC-Hash")

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["fc_hash"].widget = AutocompleteInput(
            autocomplete_url=reverse("agent-admin:api-users"),
            with_button=True,
        )
        self.user = None

    def clean_fc_hash(self):
        value = self.cleaned_data["fc_hash"]
        try:
            self.user = User.objects.get(fc_hash=value)
        except User.DoesNotExist:
            raise forms.ValidationError("Utilisateur non trouvé")
        return value


class ServiceForm(forms.ModelForm, AMIDsfrBaseForm):
    add_fc_hash = forms.CharField(
        label="Ajouter un identifiant FC-Hash au champ « Restricted to »", required=False
    )

    class Meta:
        model = Service
        exclude = ["kind"]
        widgets = {
            "universes": forms.CheckboxSelectMultiple,
            "with_silent_login": ToggleInput,
            "with_followup_integration": ToggleInput,
            "restricted_to": forms.Textarea,
        }

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        self.fields["add_fc_hash"].widget = AutocompleteInput(
            autocomplete_url=reverse("agent-admin:api-users"),
            attrs={"data-append-to": "restricted_to"},
        )
        self.fields["partner"].queryset = Partner.objects.all().order_by("name")  # type: ignore
        self.old_instance = copy.deepcopy(self.instance)
        if self.instance.kind == Service.Kind.CATALOG:
            self.fields.pop("icon")
        if self.instance.kind == Service.Kind.STEPS:
            self.fields.pop("with_silent_login")
        if self.instance.kind == Service.Kind.SOS:
            self.fields.pop("universes")
        if self.instance.kind != Service.Kind.CATALOG:
            self.fields.pop("with_followup_integration")

    def clean_restricted_to(self):
        value = self.cleaned_data["restricted_to"] or ""
        return " ".join(sorted(set(value.split(" "))))

    def clean(self):
        cleaned_data = super().clean()

        partner = cleaned_data.get("partner")  # type: ignore
        item_type = cleaned_data.get("item_type")  # type: ignore
        if partner and item_type:
            service_qs = Service.objects.filter(
                kind=self.instance.kind,
                partner=partner,
                item_type=item_type,
            ).exclude(id=self.instance.id)
            if service_qs.exists():
                self.add_error(None, "Ce service existe déjà.")

        return cleaned_data

    def save(self, commit=True):
        created = self.instance._state.adding
        super().save(commit=commit)

        if created:
            action = "services:service-added"
            extra_data = {"service": self.instance}
        else:
            action = "services:service-updated"
            extra_data = {"service": self.instance, "old_service_values": self.old_instance}
        audit(action, self.author, extra_data)

        return self.instance


class UniverseForm(forms.ModelForm, AMIDsfrBaseForm):
    class Meta:
        model = Universe
        exclude = []
        widgets = {
            "enabled": ToggleInput,
        }

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        self.old_instance = copy.deepcopy(self.instance)

    def save(self, commit=True):
        created = self.instance._state.adding
        super().save(commit=commit)

        if created:
            action = "universes:universe-added"
            extra_data = {"universe": self.instance}
        else:
            action = "universes:universe-updated"
            extra_data = {"universe": self.instance, "old_universe_values": self.old_instance}
        audit(action, self.author, extra_data)

        return self.instance


class OrganismForm(forms.ModelForm, AMIDsfrBaseForm):
    class Meta:
        model = Organism
        exclude = ["universe"]

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        self.old_instance = copy.deepcopy(self.instance)

    def save(self, commit=True):
        created = self.instance._state.adding
        super().save(commit=commit)

        if created:
            action = "organisms:organism-added"
            extra_data = {"organism": self.instance}
        else:
            action = "organisms:organism-updated"
            extra_data = {"organism": self.instance, "old_organism_values": self.old_instance}
        audit(action, self.author, extra_data)

        return self.instance


class CheckListForm(forms.ModelForm, AMIDsfrBaseForm):
    class Meta:
        model = CheckList
        exclude = ["title"]

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        self.old_instance = copy.deepcopy(self.instance)

    def clean_definition(self):
        value = self.cleaned_data["definition"]
        if not value.get("title"):
            raise forms.ValidationError(
                "Format invalide: le titre de la liste d’étapes n’a pas été trouvé dans la définition."
            )
        return value

    def save(self, commit=True):
        created = self.instance._state.adding
        super().save(commit=False)

        self.instance.title = self.instance.definition["title"]

        if commit:
            self.instance.save()

        if created:
            action = "checklists:checklist-added"
            extra_data = {"checklist": self.instance}
        else:
            action = "checklists:checklist-updated"
            extra_data = {"checklist": self.instance, "old_checklist_values": self.old_instance}
        audit(action, self.author, extra_data)

        return self.instance


class PartnerForm(forms.ModelForm, AMIDsfrBaseForm):
    class Meta:
        model = Partner
        exclude = []
        widgets = {
            "consent_is_enabled": ToggleInput,
            "displayed_on_front": ToggleInput,
        }

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        if not self.instance._state.adding:
            self.fields.pop("slug")
        self.old_instance = copy.deepcopy(self.instance)

    def clean_ip_allow_list(self):
        value = self.cleaned_data["ip_allow_list"]
        errors = []
        for i, line_value in enumerate(value.splitlines()):
            if not line_value.strip() or line_value.startswith("#"):
                continue
            try:
                ipaddress.ip_network(line_value)
            except ValueError as e:
                errors.append(f"Valeur invalide ligne {i + 1} ({e})")
        if errors:
            raise forms.ValidationError(", ".join(errors))
        return value

    def clean_trusted_base_uris(self):
        value = self.cleaned_data["trusted_base_uris"]
        errors = []
        for i, line_value in enumerate(value.splitlines()):
            if not line_value.strip() or line_value.startswith("#"):
                continue
            try:
                validators.URLValidator()(line_value)
            except ValidationError:
                errors.append(f"URL invalide ligne {i + 1}")
        if errors:
            raise forms.ValidationError(", ".join(errors))
        return value

    def save(self, commit=True):
        created = self.instance._state.adding
        super().save(commit=commit)

        if created:
            action = "partners:partner-added"
            extra_data = {"partner": self.instance}
        else:
            action = "partners:partner-updated"
            extra_data = {"partner": self.instance, "old_partner_values": self.old_instance}
        audit(action, self.author, extra_data)

        return self.instance


class PageForm(forms.ModelForm, AMIDsfrBaseForm):
    class Meta:
        model = Page
        exclude = []

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        if not self.instance._state.adding:
            self.fields.pop("slug")
        self.old_instance = copy.deepcopy(self.instance)

    def save(self, commit=True):
        created = self.instance._state.adding
        super().save(commit=commit)

        if created:
            action = "pages:page-added"
            extra_data = {"page": self.instance}
        else:
            action = "pages:page-updated"
            extra_data = {"page": self.instance, "old_page_values": self.old_instance}
        audit(action, self.author, extra_data)

        return self.instance


class SectionForm(forms.ModelForm, AMIDsfrBaseForm):
    class Meta:
        model = Section
        exclude = ["page"]

    def __init__(self, *args, **kwargs):
        self.author = kwargs.pop("author")
        super().__init__(*args, **kwargs)
        if not self.instance._state.adding:
            self.fields.pop("slug")
        self.old_instance = copy.deepcopy(self.instance)

    def save(self, commit=True):
        created = self.instance._state.adding
        super().save(commit=commit)

        if created:
            action = "pages:section-added"
            extra_data = {"section": self.instance}
        else:
            action = "pages:section-updated"
            extra_data = {"section": self.instance, "old_section_values": self.old_instance}
        audit(action, self.author, extra_data)

        return self.instance
