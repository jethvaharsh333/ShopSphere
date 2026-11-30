import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.db import models, transaction
from django.utils import timezone


class AuthToken(models.Model):
    """Single-use, expiring token for email verification and password resets.

    Only a SHA-256 hash of the raw token is stored. The raw token is sent to
    the user by email and never persisted in the database.
    """

    PURPOSE_EMAIL_VERIFICATION = "email_verification"
    PURPOSE_PASSWORD_RESET = "password_reset"
    PURPOSE_CHOICES = (
        (PURPOSE_EMAIL_VERIFICATION, "Email verification"),
        (PURPOSE_PASSWORD_RESET, "Password reset"),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="auth_tokens",
    )
    purpose = models.CharField(max_length=32, choices=PURPOSE_CHOICES)
    token_hash = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "purpose", "created_at"]),
        ]

    def __str__(self):
        return f"{self.purpose} token for {self.user_id}"

    @staticmethod
    def hash_token(raw_token: str) -> str:
        return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

    @classmethod
    def issue(cls, user, purpose: str, lifetime: timedelta):
        """Create a new token and return ``(instance, raw_token)``.

        Any existing unused tokens for the same user and purpose are marked as
        used so old links stop working immediately.
        """
        raw_token = secrets.token_urlsafe(32)
        now = timezone.now()

        with transaction.atomic():
            cls.objects.filter(
                user=user,
                purpose=purpose,
                used_at__isnull=True,
            ).update(used_at=now)

            instance = cls.objects.create(
                user=user,
                purpose=purpose,
                token_hash=cls.hash_token(raw_token),
                expires_at=now + lifetime,
            )

        return instance, raw_token

    @classmethod
    def find_valid(cls, raw_token: str, purpose: str):
        if not raw_token:
            return None

        token = (
            cls.objects.select_related("user")
            .filter(
                token_hash=cls.hash_token(raw_token),
                purpose=purpose,
                used_at__isnull=True,
            )
            .first()
        )

        if token is None or token.expires_at <= timezone.now():
            return None

        return token

    def mark_used(self):
        self.used_at = timezone.now()
        self.save(update_fields=["used_at"])
