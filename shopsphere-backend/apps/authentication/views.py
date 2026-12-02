import logging
from datetime import timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView

from apps.interactions.services import cart_service
from apps.users.models import User

from .emails import send_password_reset_email, send_verification_email
from .models import AuthToken
from .serializers import (
    CustomTokenObtainPairSerializer,
    ForgotPasswordSerializer,
    RegisterSerializer,
    ResendVerificationSerializer,
    ResetPasswordSerializer,
    VerifyEmailSerializer,
)

logger = logging.getLogger(__name__)

VERIFICATION_TOKEN_LIFETIME = timedelta(minutes=5)
PASSWORD_RESET_TOKEN_LIFETIME = timedelta(hours=1)
RESEND_COOLDOWN_SECONDS = 60


def _generic_forgot_password_message():
    return "If an account exists, we've sent a reset link."


def _token_invalid_response():
    return Response(
        {
            "detail": "This link is invalid or has expired.",
            "code": "token_invalid_or_expired",
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


def _blacklist_user_refresh_tokens(user):
    for outstanding_token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=outstanding_token)


def _assign_guest_cart_to_user(request, user):
    """Merge the guest cart cookie into the user's cart.

    Returns True when the cookie is safe to clear. A cart failure must never
    block a successful login or registration.
    """
    try:
        guest_cart, _ = cart_service.get_guest_cart(request)
        if guest_cart is None:
            return True
        return cart_service.merge_guest_cart_into_user(guest_cart, user) is not None
    except Exception:
        logger.exception("Could not assign guest cart to user %s", user.pk)
        return False


class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        try:
            serializer.is_valid(raise_exception=True)
        except TokenError as exc:
            raise InvalidToken(exc.args[0])

        user = serializer.user
        cookie_can_be_cleared = _assign_guest_cart_to_user(request, user)

        response = Response(serializer.validated_data, status=status.HTTP_200_OK)
        if cookie_can_be_cleared:
            cart_service.clear_guest_cart_cookie(response)
        return response


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            user = serializer.save()
            _, raw_token = AuthToken.issue(
                user=user,
                purpose=AuthToken.PURPOSE_EMAIL_VERIFICATION,
                lifetime=VERIFICATION_TOKEN_LIFETIME,
            )

        cookie_can_be_cleared = _assign_guest_cart_to_user(request, user)

        email_sent = True
        try:
            send_verification_email(user, raw_token)
        except Exception:
            email_sent = False
            logger.exception("Could not send verification email to %s", user.email)

        message = (
            "Confirmation email sent!"
            if email_sent
            else "Account created, but we couldn't send the verification email. Please resend it."
        )

        response = Response(
            {
                "message": message,
                "email": user.email,
                "email_sent": email_sent,
                "retry_after": RESEND_COOLDOWN_SECONDS,
            },
            status=status.HTTP_201_CREATED,
        )
        if cookie_can_be_cleared:
            cart_service.clear_guest_cart_cookie(response)
        return response


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = AuthToken.find_valid(
            serializer.validated_data["token"],
            AuthToken.PURPOSE_EMAIL_VERIFICATION,
        )
        if token is None:
            return _token_invalid_response()

        with transaction.atomic():
            user = token.user
            user.email_verified = True
            user.save(update_fields=["email_verified"])
            token.mark_used()

        return Response({"message": "Email verified"})


class ResendVerificationView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = ResendVerificationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"].strip().lower()
        user = User.objects.filter(email__iexact=email, is_active=True).first()

        # Do not reveal whether an account exists or is already verified.
        if user is None or user.email_verified:
            return Response(
                {
                    "message": "If this email needs verification, a new link has been sent."
                }
            )

        last_token = (
            AuthToken.objects.filter(
                user=user,
                purpose=AuthToken.PURPOSE_EMAIL_VERIFICATION,
            )
            .order_by("-created_at")
            .first()
        )

        if last_token is not None:
            elapsed = (timezone.now() - last_token.created_at).total_seconds()
            if elapsed < RESEND_COOLDOWN_SECONDS:
                retry_after = int(RESEND_COOLDOWN_SECONDS - elapsed) + 1
                return Response(
                    {
                        "detail": "Please wait before requesting another email.",
                        "code": "rate_limited",
                        "retry_after": retry_after,
                    },
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )

        _, raw_token = AuthToken.issue(
            user=user,
            purpose=AuthToken.PURPOSE_EMAIL_VERIFICATION,
            lifetime=VERIFICATION_TOKEN_LIFETIME,
        )

        try:
            send_verification_email(user, raw_token)
        except Exception:
            logger.exception("Could not resend verification email to %s", user.email)
            return Response(
                {
                    "detail": "We couldn't send the email right now. Please try again later.",
                    "code": "email_send_failed",
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            {
                "message": "Verification email sent.",
                "retry_after": RESEND_COOLDOWN_SECONDS,
            }
        )


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data["email"].strip().lower()
        user = User.objects.filter(email__iexact=email, is_active=True).first()

        if user is not None:
            last_token = (
                AuthToken.objects.filter(
                    user=user,
                    purpose=AuthToken.PURPOSE_PASSWORD_RESET,
                )
                .order_by("-created_at")
                .first()
            )

            should_send = True
            if last_token is not None:
                elapsed = (timezone.now() - last_token.created_at).total_seconds()
                should_send = elapsed >= RESEND_COOLDOWN_SECONDS

            if should_send:
                _, raw_token = AuthToken.issue(
                    user=user,
                    purpose=AuthToken.PURPOSE_PASSWORD_RESET,
                    lifetime=PASSWORD_RESET_TOKEN_LIFETIME,
                )
                try:
                    send_password_reset_email(user, raw_token)
                except Exception:
                    logger.exception(
                        "Could not send password reset email to %s", user.email
                    )

        return Response({"message": _generic_forgot_password_message()})


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request, *args, **kwargs):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        token = AuthToken.find_valid(
            serializer.validated_data["token"],
            AuthToken.PURPOSE_PASSWORD_RESET,
        )
        if token is None:
            return _token_invalid_response()

        user = token.user
        if not user.is_active:
            return _token_invalid_response()

        with transaction.atomic():
            user.set_password(serializer.validated_data["password"])
            user.sessions_invalidated_at = timezone.now()
            user.save(update_fields=["password", "sessions_invalidated_at"])
            token.mark_used()
            _blacklist_user_refresh_tokens(user)

        return Response({"message": "Password reset successful."})


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if not refresh_token:
                return Response(
                    {"error": "Refresh token is required"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            token = RefreshToken(refresh_token)
            token.blacklist()
            response = Response(status=status.HTTP_205_RESET_CONTENT)
            cart_service.clear_guest_cart_cookie(response)
            return response
        except Exception as exc:
            return Response(
                {"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST
            )
