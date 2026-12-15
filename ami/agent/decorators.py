from functools import wraps

from django.conf import settings
from django.contrib.auth import REDIRECT_FIELD_NAME
from django.contrib.auth.decorators import login_required, user_passes_test
from django.shortcuts import redirect


def agent_login_required(function, redirect_field_name=REDIRECT_FIELD_NAME, login_url=None):
    def check(user):
        return getattr(user, "agent", None) is not None

    @wraps(function)
    def wrapper(request, *args, **kwargs):
        request.session.set_expiry(settings.ADMIN_SESSION_INACTIVIY_DELAY)
        return function(request, *args, **kwargs)

    def actual_decorator(f):
        return login_required(
            user_passes_test(
                check,
                login_url=login_url,
                redirect_field_name=redirect_field_name,
            )(f),
            login_url=login_url,
            redirect_field_name=redirect_field_name,
        )

    return actual_decorator(wrapper)


def role_support_required(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.agent.has_role_support:
            return redirect("agent-admin:access-denied")
        return view_func(request, *args, **kwargs)

    return wrapper


def role_notifications_required(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.agent.has_role_notifications:
            return redirect("agent-admin:access-denied")
        return view_func(request, *args, **kwargs)

    return wrapper


def role_admin_required(view_func):
    @wraps(view_func)
    def wrapper(request, *args, **kwargs):
        if not request.user.agent.has_role_admin:
            return redirect("agent-admin:access-denied")
        return view_func(request, *args, **kwargs)

    return wrapper
