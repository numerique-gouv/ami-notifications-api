from ami.agent.models import Agent
from ami.agent_admin.models import AuditEntry


def audit(action, author, extra_data):
    action_type, action_code = action.split(":", 1)

    if "agent" in extra_data:
        agent = extra_data["agent"]
        extra_data["agent_id"] = str(agent.id)
        extra_data["agent_first_name"] = agent.user.first_name
        extra_data["agent_last_name"] = agent.user.last_name
        extra_data["agent_email"] = agent.user.email
        extra_data["agent_proconnect_sub"] = agent.proconnect_sub
        del extra_data["agent"]

    for key in ["old_role", "new_role"]:
        if key in extra_data:
            extra_data[f"{key}_name"] = Agent.Role(extra_data[key]).label

    for key in ["service", "old_service_values"]:
        if key in extra_data:
            extra_data[f"{key}_kind"] = extra_data[key].kind
            extra_data[f"{key}_partner_id"] = extra_data[key].partner.slug
            extra_data[f"{key}_item_type"] = extra_data[key].item_type
            del extra_data[key]

    for key in ["organism", "old_organism_values"]:
        if key in extra_data:
            extra_data[f"{key}_title"] = extra_data[key].title
            extra_data["universe"] = extra_data[key].universe
            del extra_data[key]

    for key in ["universe", "old_universe_values"]:
        if key in extra_data:
            extra_data[f"{key}_slug"] = extra_data[key].slug
            del extra_data[key]

    for key in ["checklist", "old_checklist_values"]:
        if key in extra_data:
            extra_data[f"{key}_partner_id"] = extra_data[key].partner.slug
            extra_data[f"{key}_external_id"] = extra_data[key].external_id
            del extra_data[key]

    for key in ["partner", "old_partner_values"]:
        if key in extra_data:
            extra_data[f"{key}_slug"] = extra_data[key].slug
            extra_data[f"{key}_name"] = extra_data[key].name
            extra_data[f"{key}_consent_is_enabled"] = extra_data[key].consent_is_enabled
            extra_data[f"{key}_authentication_identifier"] = extra_data[
                key
            ].authentication_identifier
            extra_data[f"{key}_ip_allow_list"] = extra_data[key].ip_allow_list
            extra_data[f"{key}_trusted_base_uris"] = extra_data[key].trusted_base_uris
            del extra_data[key]

    for key in ["page", "old_page_values"]:
        if key in extra_data:
            extra_data[f"{key}_slug"] = extra_data[key].slug
            extra_data[f"{key}_title"] = extra_data[key].title
            del extra_data[key]

    for key in ["section", "old_section_values"]:
        if key in extra_data:
            extra_data[f"{key}_slug"] = extra_data[key].slug
            extra_data[f"{key}_title"] = extra_data[key].title
            extra_data[f"{key}_order"] = extra_data[key].order
            extra_data[f"{key}_text"] = extra_data[key].text
            extra_data[f"{key}_page_id"] = str(extra_data[key].page_id)
            extra_data[f"{key}_page_slug"] = extra_data[key].page.slug
            del extra_data[key]

    if "user" in extra_data:
        user = extra_data["user"]
        extra_data["user_id"] = str(user.id)
        extra_data["user_fc_hash"] = str(user.fc_hash)
        del extra_data["user"]

    return AuditEntry.objects.create(
        author=author,
        author_first_name=author.user.first_name,
        author_last_name=author.user.last_name,
        author_email=author.user.email,
        author_proconnect_sub=author.proconnect_sub,
        action_type=action_type,
        action_code=action_code,
        extra_data=extra_data,
    )
