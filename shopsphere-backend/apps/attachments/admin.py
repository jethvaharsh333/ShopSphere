from django.contrib import admin
from .models import Attachment

@admin.register(Attachment)
class AttachmentAdmin(admin.ModelAdmin):
    list_display = (
        "file", "display_order",
        "related_type", "related_id", 
        "file_name", "original_name", "file_type", "file_size",
        "created_at", "updated_at"
    )
    search_fields = ("file_name", "original_name", "related_type")
    list_filter = ("related_type",)
