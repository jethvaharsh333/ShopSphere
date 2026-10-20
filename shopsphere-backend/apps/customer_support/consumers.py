import json
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth import get_user_model
from .models import ChatRoom, Message, UserOnlineStatus

User = get_user_model()

class ChatConsumer(AsyncWebsocketConsumer):

    # self refers to the current consumer instance.
    async def connect(self):
        # Get user id from auth and room id from url
        self.user = self.scope['user']
        self.room_id = self.scope['url_route']['kwargs']['room_id']

        # Define redis group name
        self.room_group_name = f'support_chat_{self.room_id}'
        
        if not self.user.is_authenticated:
            await self.close(code=4001)
            return
            
        has_access = await self.verify_room_access()
        if not has_access:
            await self.close(code=4003)
            return
            
        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        await self.accept() # Accept the connection (Frontend sees as connected)
        
        # 1. Update DB Status and Broadcast Online Event
        if self.user.is_authenticated:
            await self.set_online_status(True)

            # Tell redis to send this payload, Broadcast to the group that this user is now online
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'user_status',
                    'user_id': str(self.user.user_id),
                    'sender_type': self.user.user_type,
                    'is_online': True
                }
            )

    async def disconnect(self, close_code):
        if self.user.is_authenticated:
            # 2. Update DB Status and Broadcast Offline Event
            await self.set_online_status(False)
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'user_status',
                    'user_id': str(self.user.user_id),
                    'sender_type': self.user.user_type,
                    'is_online': False
                }
            )
            
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(self.room_group_name, self.channel_name)

    async def receive(self, text_data):
        data = json.loads(text_data)
        message_type = data.get('type')
        
        if message_type == 'chat_message':
            content = data.get('message', '').strip()
            if not content:
                return
                
            # Save message to postgreSQL
            msg = await self.save_message(content)
            
            # Tell redis to send this payload to EVERYONE in the room group
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'new_message',
                    'message_id': str(msg.message_id),
                    'content': msg.content,
                    'sender_email': self.user.email,
                    'sender_type': self.user.user_type,
                    'created_at': msg.created_at.isoformat()
                }
            )
            
        elif message_type == 'mark_read':
            await self.mark_messages_read()
            
        # Typing indicatior not saved in db.
        elif message_type == 'typing':
            is_typing = data.get('is_typing', False)
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    'type': 'typing',
                    'user_id': str(self.user.user_id),
                    'sender_type': self.user.user_type,
                    'is_typing': is_typing
                }
            )

    # --- Handlers to send data down to the frontend ---
    # Redis trigger this funciton on every consumer listening to that group (both customer and admin instance)
    async def new_message(self, event):
        await self.send(text_data=json.dumps(event))

    async def user_status(self, event):
        await self.send(text_data=json.dumps({
            'type': 'user_status',
            'user_id': event['user_id'],
            'sender_type': event['sender_type'],
            'is_online': event['is_online']
        }))

    async def typing(self, event):
        await self.send(text_data=json.dumps({
            'type': 'typing',
            'user_id': event['user_id'],
            'sender_type': event['sender_type'],
            'is_typing': event['is_typing']
        }))

    # --- Database Helpers ---
    @database_sync_to_async
    def verify_room_access(self):
        try:
            room = ChatRoom.objects.get(chat_room_id=self.room_id)
            return self.user.is_admin or room.customer_id == self.user.user_id
        except ChatRoom.DoesNotExist:
            return False

    @database_sync_to_async
    def save_message(self, content):
        room = ChatRoom.objects.get(chat_room_id=self.room_id)
        msg = Message.objects.create(room=room, sender=self.user, content=content)
        room.save()
        return msg

    @database_sync_to_async
    def mark_messages_read(self):
        room = ChatRoom.objects.get(chat_room_id=self.room_id)
        if self.user.is_admin:
            Message.objects.filter(room=room, sender=room.customer, is_read=False).update(is_read=True)
        else:
            Message.objects.filter(room=room, sender__user_type='admin', is_read=False).update(is_read=True)

    @database_sync_to_async
    def set_online_status(self, is_online):
        status, _ = UserOnlineStatus.objects.get_or_create(user=self.user)
        if is_online:
            status.go_online()
        else:
            status.go_offline()
