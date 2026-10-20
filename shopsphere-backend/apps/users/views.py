from rest_framework import viewsets, generics, permissions
from .models import Address
from .serializers import UserSerializer, AddressSerializer
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from djangorestframework_camel_case.parser import CamelCaseJSONParser
from .models import User

class IsAdmin(permissions.BasePermission):
    """Allows access only to Admin users."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_admin)

class IsOwner(permissions.BasePermission):
    """Ensures a user can only access their own data."""
    def has_object_permission(self, request, view, obj):
        # If it's an Address, check the .user field. If it's a User, check the object itself.
        return obj.user == request.user if hasattr(obj, 'user') else obj == request.user

class UserProfileView(generics.RetrieveUpdateDestroyAPIView):
    """GET, UPDATE, or DELETE the logged-in user's profile."""
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwner]

    # Overriding this ensures the API always targets the logged-in user
    def get_object(self):
        return self.request.user

class AddressListCreateView(generics.ListCreateAPIView):
    """GET all my addresses or POST a new one."""
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        # Only return addresses belonging to the current user
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        # Automatically set the 'user' field to the logged-in user on save
        serializer.save(user=self.request.user)

class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    # 3. Add CamelCaseJSONParser here too so 'addressLine1' -> 'address_line1'
    parser_classes = [CamelCaseJSONParser, MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

class UserViewSet(viewsets.ModelViewSet):
    """Admin CRUD operations for all users."""
    from .serializers import UserAdminSerializer
    queryset = User.objects.all().order_by('-created_at')
    serializer_class = UserAdminSerializer
    permission_classes = [permissions.IsAuthenticated, IsAdmin]
    lookup_field = 'user_id'

