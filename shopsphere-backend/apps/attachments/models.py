import uuid
import os
import mimetypes
from django.db import models


class Attachment(models.Model):
    class AttachmentRelatedType(models.TextChoices):
        PRODUCT = "product", "Product"
        COMPLAINT = "complaint", "Complaint"
        BULK_UPLOAD = "bulk_upload", "Bulk Upload"
        USER = "user", "User"
        CATEGORY = "category", "Category"
        BANNER = "banner", "Banner"
        REVIEW = "review", "Review"

    attachment_id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )

    file = models.FileField(upload_to="attachments/")

    file_name = models.CharField(max_length=255, blank=True)
    original_name = models.CharField(max_length=255, blank=True)
    file_type = models.CharField(max_length=50, blank=True)
    file_size = models.PositiveIntegerField(blank=True, null=True)

    url = models.URLField(blank=True, null=True)

    display_order = models.IntegerField(default=0, blank=True, null=True)

    related_type = models.CharField(
        max_length=50,
        choices=AttachmentRelatedType.choices
    )
    related_id = models.UUIDField()

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        """Auto-populate metadata and URL before saving."""

        if self.file:
            if not self.original_name:
                self.original_name = self.file.name

            if not self.file_name:
                self.file_name = os.path.basename(self.file.name)

            if not self.file_size:
                try:
                    self.file_size = self.file.size
                except Exception:
                    self.file_size = 0  # Fallback

            if not self.file_type:
                type_guess, _ = mimetypes.guess_type(self.file.name)
                self.file_type = type_guess or "application/octet-stream"

        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.file_name} ({self.related_type})"
