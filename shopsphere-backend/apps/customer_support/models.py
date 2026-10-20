import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone

class ChatRoom(models.Model):
    """One-to-One chat room for each customer."""
    chat_room_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    
    customer = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='chat_room',
        limit_choices_to={'user_type': 'customer'}
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['-updated_at']
    
    def __str__(self):
        return f"Chat Room for {self.customer.email}"
    
    @property
    def unread_by_admin(self):
        """Count messages from customer that admin hasn't read"""
        return self.messages.filter(sender=self.customer, is_read=False).count()
    
    @property
    def unread_by_customer(self):
        """Count messages from admin that customer hasn't read"""
        return self.messages.filter(sender__user_type='admin', is_read=False).count()


class Message(models.Model):
    """Individual chat messages."""
    message_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    room = models.ForeignKey(ChatRoom, on_delete=models.CASCADE, related_name='messages')
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_chat_messages')
    
    content = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        ordering = ['created_at']
        indexes = [
            models.Index(fields=['room', 'created_at']),
            models.Index(fields=['is_read']),
        ]
    
    def __str__(self):
        return f"{self.sender.email}: {self.content[:30]}"


class UserOnlineStatus(models.Model):
    """Tracks if a user is currently connected to the WebSocket."""
    status_id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='online_status')
    
    is_online = models.BooleanField(default=False)
    last_seen = models.DateTimeField(default=timezone.now)
    
    def go_online(self):
        self.is_online = True
        self.last_seen = timezone.now()
        self.save(update_fields=['is_online', 'last_seen'])
    
    def go_offline(self):
        self.is_online = False
        self.last_seen = timezone.now()
        self.save(update_fields=['is_online', 'last_seen'])

class AIChatSession(models.Model):
    """Session for AI Chatbot, supports both guests and customers."""
    session_id = models.CharField(max_length=100, primary_key=True) # UUID or session string
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='ai_chat_sessions'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"AI Session {self.session_id} ({self.user.email if self.user else 'Guest'})"


class AIChatMessage(models.Model):
    """Individual messages within an AI Chat Session."""
    session = models.ForeignKey(AIChatSession, on_delete=models.CASCADE, related_name='messages')
    role = models.CharField(max_length=20, choices=[('user', 'User'), ('assistant', 'AI')])
    content = models.TextField()
    thoughts = models.JSONField(null=True, blank=True) # List of node names/messages
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.role}: {self.content[:30]}"
