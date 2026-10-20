from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import OrderViewSet, StripeWebhookView, PaymentViewSet

router = DefaultRouter()
router.register(r'payments', PaymentViewSet, basename='payments')
router.register(r'', OrderViewSet, basename='orders')

urlpatterns = [
    path('', include(router.urls)),

    path('webhook/stripe/', StripeWebhookView.as_view({'post':'create'}), name='stripe-webhook')
]