from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.users.models import User
from apps.users.serializers import UserSerializer

from .exceptions import EmailNotVerified
from .validators import get_password_strength_errors


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    default_error_messages = {
        **TokenObtainPairSerializer.default_error_messages,
        "no_active_account": "Incorrect email or password",
    }

    def validate(self, attrs):
        if attrs.get("email"):
            attrs["email"] = attrs["email"].strip().lower()

        data = super().validate(attrs)

        user = self.user
        is_admin = bool(
            getattr(user, "is_superuser", False)
            or getattr(user, "is_staff", False)
            or getattr(user, "user_type", None) == "admin"
        )

        if not user.email_verified and not is_admin:
            raise EmailNotVerified(
                {
                    "detail": "Please verify your email.",
                    "code": "email_not_verified",
                    "email": user.email,
                }
            )

        user_data = UserSerializer(user).data
        user_data.pop("user_id", None)
        data["user"] = user_data

        return data


class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, min_length=8, required=True)
    confirm_password = serializers.CharField(
        write_only=True, min_length=8, required=True
    )

    class Meta:
        model = User
        fields = ["email", "password", "confirm_password"]

    def validate_email(self, value):
        email = (value or "").strip().lower()
        if User.objects.filter(email__iexact=email).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return email

    def validate(self, data):
        errors = {}
        password = data.get("password") or ""
        confirm_password = data.get("confirm_password") or ""

        if password != confirm_password:
            errors["confirm_password"] = "Passwords do not match."

        password_errors = get_password_strength_errors(password)
        if password_errors:
            errors["password"] = password_errors

        if errors:
            raise serializers.ValidationError(errors)

        return data

    def create(self, validated_data):
        validated_data.pop("confirm_password")
        validated_data["email_verified"] = False

        try:
            return User.objects.create_user(**validated_data)
        except ValueError as exc:
            raise serializers.ValidationError({"email": str(exc)})


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.CharField(required=True, trim_whitespace=True)


class ResendVerificationSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField(required=True)


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.CharField(required=True, trim_whitespace=True)
    password = serializers.CharField(write_only=True, min_length=8, required=True)
    confirm_password = serializers.CharField(
        write_only=True, min_length=8, required=True
    )

    def validate(self, data):
        errors = {}
        password = data.get("password") or ""
        confirm_password = data.get("confirm_password") or ""

        if password != confirm_password:
            errors["confirm_password"] = "Passwords do not match."

        password_errors = get_password_strength_errors(password)
        if password_errors:
            errors["password"] = password_errors

        if errors:
            raise serializers.ValidationError(errors)

        return data
