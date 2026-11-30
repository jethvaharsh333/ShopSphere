from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import AuthenticationFailed


class ShopSphereJWTAuthentication(JWTAuthentication):
    """JWT authentication that also enforces password-reset session invalidation."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is None:
            return None

        user, validated_token = result
        invalidated_at = getattr(user, "sessions_invalidated_at", None)
        issued_at = validated_token.get("iat")

        if invalidated_at and issued_at is not None:
            try:
                issued_at_timestamp = int(issued_at)
            except (TypeError, ValueError):
                raise AuthenticationFailed(
                    {
                        "detail": "Session is no longer valid. Please log in again.",
                        "code": "session_invalidated",
                    }
                )

            # JWT `iat` has second precision. Comparing against the integer
            # timestamp of the reset keeps tokens issued immediately after a
            # reset valid while rejecting older sessions.
            if issued_at_timestamp < int(invalidated_at.timestamp()):
                raise AuthenticationFailed(
                    {
                        "detail": "Session is no longer valid. Please log in again.",
                        "code": "session_invalidated",
                    }
                )

        return result
