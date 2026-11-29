from rest_framework import serializers
from .models import ChatRoom, Message

class MessageSerializer(serializers.ModelSerializer):
    sender_email = serializers.ReadOnlyField(source='sender.email')
    sender_type = serializers.ReadOnlyField(source='sender.user_type')
    
    class Meta:
        model = Message
        fields = [
            'message_id', 'room', 'sender', 'sender_email', 
            'sender_type', 'content', 'is_read', 'created_at'
        ]

class ChatRoomSerializer(serializers.ModelSerializer):
    customer_email = serializers.ReadOnlyField(source='customer.email')
    customer_name = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = ChatRoom
        fields = [
            'chat_room_id', 'customer', 'customer_email', 'customer_name',
            'is_active', 'last_message', 'unread_count', 'updated_at'
        ]

    def get_customer_name(self, obj):
        return f"{obj.customer.first_name or ''} {obj.customer.last_name or ''}".strip()

    def get_last_message(self, obj):
        prefetched = getattr(obj, "prefetched_messages", None)
        if prefetched is not None:
            msg = prefetched[0] if prefetched else None
        else:
            msg = obj.messages.select_related("sender").last()
        if msg:
            return MessageSerializer(msg).data
        return None

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return 0
            
        if request.user.is_admin:
            return obj.unread_by_admin
        return obj.unread_by_customer
