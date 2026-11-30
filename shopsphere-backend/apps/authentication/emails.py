from urllib.parse import urlencode

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string


def _frontend_link(path: str, token: str) -> str:
    base_url = (settings.FRONTEND_URL or "http://localhost:8080").rstrip("/")
    return f"{base_url}{path}?{urlencode({'token': token})}"


def _send_email(subject: str, template_name: str, recipient: str, context: dict) -> None:
    text_body = render_to_string(f"emails/{template_name}.txt", context)
    html_body = render_to_string(f"emails/{template_name}.html", context)

    message = EmailMultiAlternatives(
        subject=subject,
        body=text_body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[recipient],
    )
    message.attach_alternative(html_body, "text/html")
    message.send(fail_silently=False)


def send_verification_email(user, raw_token: str) -> None:
    verification_url = _frontend_link("/verify-email", raw_token)
    _send_email(
        subject="Verify your ShopSphere email",
        template_name="verify_email",
        recipient=user.email,
        context={
            "email": user.email,
            "verification_url": verification_url,
            "expires_minutes": 5,
        },
    )


def send_password_reset_email(user, raw_token: str) -> None:
    reset_url = _frontend_link("/reset-password", raw_token)
    _send_email(
        subject="Reset your ShopSphere password",
        template_name="password_reset",
        recipient=user.email,
        context={
            "email": user.email,
            "reset_url": reset_url,
            "expires_minutes": 60,
        },
    )
