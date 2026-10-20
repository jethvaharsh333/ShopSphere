from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ChatRoomViewSet, MessageViewSet, AIChatbotViewSet, UploadDocView, UploadImageView

router = DefaultRouter()
router.register(r'rooms', ChatRoomViewSet, basename='chatroom')
router.register(r'chatbot', AIChatbotViewSet, basename='chatbot')

urlpatterns = [
    path('', include(router.urls)),
    path('upload-doc/', UploadDocView.as_view(), name='upload-doc'),
    path('upload-image/', UploadImageView.as_view(), name='upload-image'),
    # path("admin/clear-pinecone/", clear_pinecone_index, name="clear-pinecone"),  # Add this
    # path("admin/pinecone-stats/", pinecone_stats, name="pinecone-stats"),
    path('rooms/<uuid:room_pk>/messages/', MessageViewSet.as_view({'get': 'list'}), name='room-messages'),
]
