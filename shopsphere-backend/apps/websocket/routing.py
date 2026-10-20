from django.urls import re_path
from apps.customer_support import consumers as support_consumers

websocket_urlpatterns = [
    # 1. Capture 'room_id' instead of 'customer_id'
    # 2. Use [0-9a-f-]+ to safely capture UUIDs (which contain hyphens)
    # 3. Use ChatConsumer to match the class name in your consumers.py
    re_path(
        r'^ws/customer-support/(?P<room_id>[0-9a-f-]+)/$', 
        support_consumers.ChatConsumer.as_asgi()
    ),
]
