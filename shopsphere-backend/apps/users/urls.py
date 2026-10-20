from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import UserProfileView, AddressViewSet, UserViewSet

# Create a router and register the AddressViewSet
router = DefaultRouter()
router.register(r'addresses', AddressViewSet, basename='address')
router.register(r'admin', UserViewSet, basename='admin-users')

urlpatterns = [
    # Profile is a single view, so we keep it as a standard path
    path('profile/', UserProfileView.as_view(), name='user-profile'),
    
    # Addresses are handled by the router (lists, details, updates, deletes)
    path('', include(router.urls)),
]