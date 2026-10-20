from rest_framework import serializers
from .models import User, Address

class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = ['address_id', 'user', 'address_type', 'address_line_1',  
                  'address_line_2', 'city', 'state', 'postal_code', 'country', 'is_default']
        read_only_fields = ['address_id', 'user']

    def validate_postal_code(self, value):
        if not value.isdigit(): 
            raise serializers.ValidationError("Postal code must contain only numbers.") 
        return value
    
    def validate(self, data):
        if data.get("is_default") and Address.objects.filter(user=self.context['request'].user, is_default=True).exists():
            raise serializers.ValidationError({"is_default": "You already have a default address."})
        return data

class UserSerializer(serializers.ModelSerializer):
    addresses = AddressSerializer(many=True, read_only=True)

    class Meta:
        model = User
        fields = [
            'email', 'first_name', 'last_name', 'phone', 
            'user_type', 'is_active', 'email_verified', 'addresses', 
        ]
        read_only_fields = ['created_at', 'updated_at']

    def validate_phone(self, value):
        if value and (not value.isdigit() or len(value) != 10):
            raise serializers.ValidationError("Phone number must be exactly 10 digits.")
        return value
    
    def validate_email(self, value):
        return value.lower()

class UserAdminSerializer(serializers.ModelSerializer):
    """Serializer for Admin to view and edit all users."""
    class Meta:
        model = User
        fields = [
            'user_id', 'email', 'first_name', 'last_name', 'phone', 
            'user_type', 'is_active', 'email_verified', 'last_login',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['user_id', 'created_at', 'updated_at', 'last_login']