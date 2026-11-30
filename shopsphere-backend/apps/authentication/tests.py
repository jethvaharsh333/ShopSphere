from datetime import timedelta
from unittest.mock import patch

from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User

from .models import AuthToken

STRONG_PASSWORD = "Str0ng!Pass"


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class AuthenticationFlowTests(APITestCase):
    def create_user(self, email="user@example.com", verified=True, **kwargs):
        return User.objects.create_user(
            email=email,
            password=STRONG_PASSWORD,
            email_verified=verified,
            **kwargs,
        )

    def test_register_creates_unverified_user_and_hashes_token(self):
        with patch("apps.authentication.views.send_verification_email") as send:
            response = self.client.post(
                "/api/auth/register/",
                {
                    "email": "new@example.com",
                    "password": STRONG_PASSWORD,
                    "confirm_password": STRONG_PASSWORD,
                },
                format="json",
            )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(email="new@example.com")
        self.assertFalse(user.email_verified)
        self.assertTrue(send.called)

        raw_token = send.call_args.args[1]
        token = AuthToken.objects.get(user=user)
        self.assertEqual(token.token_hash, AuthToken.hash_token(raw_token))
        self.assertNotEqual(token.token_hash, raw_token)
        self.assertNotIn(raw_token, response.data)

    def test_verify_email_is_single_use(self):
        with patch("apps.authentication.views.send_verification_email") as send:
            self.client.post(
                "/api/auth/register/",
                {
                    "email": "verify@example.com",
                    "password": STRONG_PASSWORD,
                    "confirm_password": STRONG_PASSWORD,
                },
                format="json",
            )

        raw_token = send.call_args.args[1]
        first = self.client.post(
            "/api/auth/verify-email/", {"token": raw_token}, format="json"
        )
        second = self.client.post(
            "/api/auth/verify-email/", {"token": raw_token}, format="json"
        )

        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(second.data["code"], "token_invalid_or_expired")
        self.assertTrue(User.objects.get(email="verify@example.com").email_verified)

    def test_expired_verification_token_is_rejected(self):
        user = self.create_user(verified=False)
        token, raw_token = AuthToken.issue(
            user,
            AuthToken.PURPOSE_EMAIL_VERIFICATION,
            timedelta(minutes=5),
        )
        token.expires_at = timezone.now() - timedelta(seconds=1)
        token.save(update_fields=["expires_at"])

        response = self.client.post(
            "/api/auth/verify-email/", {"token": raw_token}, format="json"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["code"], "token_invalid_or_expired")

    def test_login_blocks_unverified_user_and_allows_admin(self):
        unverified = self.create_user(email="unverified@example.com", verified=False)
        admin = self.create_user(
            email="admin@example.com",
            verified=False,
            user_type="admin",
            is_staff=True,
            is_superuser=True,
        )

        blocked = self.client.post(
            "/api/auth/login/",
            {"email": unverified.email, "password": STRONG_PASSWORD},
            format="json",
        )
        allowed = self.client.post(
            "/api/auth/login/",
            {"email": admin.email, "password": STRONG_PASSWORD},
            format="json",
        )

        self.assertEqual(blocked.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(blocked.data["code"], "email_not_verified")
        self.assertEqual(allowed.status_code, status.HTTP_200_OK)

    def test_wrong_credentials_are_generic(self):
        self.create_user(email="login@example.com")

        response = self.client.post(
            "/api/auth/login/",
            {"email": "login@example.com", "password": "wrong"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data["detail"], "Incorrect email or password")

    def test_verified_customer_can_login(self):
        user = self.create_user(email="verified@example.com")

        response = self.client.post(
            "/api/auth/login/",
            {"email": user.email, "password": STRONG_PASSWORD},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data["user"]["email"], user.email)

    def test_resend_verification_is_rate_limited(self):
        user = self.create_user(email="resend@example.com", verified=False)

        with patch("apps.authentication.views.send_verification_email") as send:
            first = self.client.post(
                "/api/auth/resend-verification/",
                {"email": user.email},
                format="json",
            )
            second = self.client.post(
                "/api/auth/resend-verification/",
                {"email": user.email},
                format="json",
            )

        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(first.data["retry_after"], 60)
        self.assertEqual(second.status_code, status.HTTP_429_TOO_MANY_REQUESTS)
        self.assertEqual(second.data["code"], "rate_limited")
        self.assertGreater(second.data["retry_after"], 0)
        self.assertEqual(send.call_count, 1)

    def test_forgot_password_unknown_email_is_generic(self):
        with patch(
            "apps.authentication.views.send_password_reset_email"
        ) as send:
            response = self.client.post(
                "/api/auth/forgot-password/",
                {"email": "missing@example.com"},
                format="json",
            )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["message"],
            "If an account exists, we've sent a reset link.",
        )
        self.assertFalse(send.called)

    def test_password_reset_is_single_use_and_invalidates_sessions(self):
        user = self.create_user(email="reset@example.com")

        with patch(
            "apps.authentication.views.send_password_reset_email"
        ) as send:
            response = self.client.post(
                "/api/auth/forgot-password/",
                {"email": user.email},
                format="json",
            )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(
            response.data["message"],
            "If an account exists, we've sent a reset link.",
        )
        raw_token = send.call_args.args[1]
        old_token = AuthToken.objects.get(
            user=user, purpose=AuthToken.PURPOSE_PASSWORD_RESET
        )

        reset = self.client.post(
            "/api/auth/reset-password/",
            {
                "token": raw_token,
                "password": "N3w!Password",
                "confirm_password": "N3w!Password",
            },
            format="json",
        )
        reuse = self.client.post(
            "/api/auth/reset-password/",
            {
                "token": raw_token,
                "password": "An0ther!Pass",
                "confirm_password": "An0ther!Pass",
            },
            format="json",
        )

        self.assertEqual(reset.status_code, status.HTTP_200_OK)
        self.assertEqual(reuse.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(reuse.data["code"], "token_invalid_or_expired")

        old_token.refresh_from_db()
        user.refresh_from_db()
        self.assertIsNotNone(old_token.used_at)
        self.assertIsNotNone(user.sessions_invalidated_at)
        self.assertTrue(user.check_password("N3w!Password"))

    def test_registration_enforces_password_policy(self):
        response = self.client.post(
            "/api/auth/register/",
            {
                "email": "weak@example.com",
                "password": "password",
                "confirm_password": "password",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", response.data)
        self.assertFalse(User.objects.filter(email="weak@example.com").exists())
