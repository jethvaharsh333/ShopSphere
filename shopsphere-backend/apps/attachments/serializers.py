from rest_framework import serializers
from .models import Attachment


class AttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()
    
    class Meta:
        model = Attachment
        fields = [
            "attachment_id",
            "file",           
            "file_name",
            "original_name",
            "file_type",
            "file_size",
            "url",
            "display_order",
            "related_type",
            "related_id",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "attachment_id",
            # "file_name",
            # "original_name",
            # "file_type",
            # "file_size",
            "url",
            "created_at",
            "updated_at",
        ]
    
    def get_url(self, obj):
        if obj.url:
            return obj.url
        if obj.file:
            try:
                return obj.file.url
            except Exception:
                pass
        return None
