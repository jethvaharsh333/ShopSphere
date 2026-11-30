from django.contrib import admin

from .models import AuthToken


@admin.register(AuthToken)
class AuthTokenAdmin(admin.ModelAdmin):
    list_display = ("user", "purpose", "created_at", "expires_at", "used_at")
    list_filter = ("purpose", "used_at")
    search_fields = ("user__email", "token_hash")
    readonly_fields = ("token_hash", "created_at")
