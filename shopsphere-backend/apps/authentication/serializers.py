from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from apps.users.serializers import UserSerializer
from apps.users.models import User
from rest_framework import serializers

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # 1. Get standard JWT data (access & refresh tokens)
        data = super().validate(attrs)

        # 2. Get User Data using your UserSerializer
        user_data = UserSerializer(self.user).data

        if 'user_id' in user_data:
            del user_data['user_id']

        # 4. Add the cleaned user data to the response
        data['user'] = user_data

        return data

class RegisterSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(required=True)
    password = serializers.CharField(write_only=True, min_length=8, required=True)
    
    # FIX 2: Rename confirmPassword -> confirm_password
    confirm_password = serializers.CharField(write_only=True, min_length=8, required=True)

    class Meta:
        model = User
        # All request + response data fields
        fields = [
            'email', 'password', 'confirm_password', 
            'first_name', 'last_name', 'user_type', 'phone', 
            'is_active', 'email_verified', 'created_at', 'updated_at'
        ]
        # Won't change in database so not in request
        read_only_fields = [
            'first_name', 'last_name', 'user_type', 'phone', 
            'is_active', 'email_verified', 'created_at', 'updated_at'
        ]

    def validate(self, data):
        errors = {}
        if data.get('password') != data.get('confirm_password'):
            errors['confirm_password'] = "Passwords do not match."

        if errors:
            raise serializers.ValidationError(errors)

        return data

    def create(self, validated_data):
        validated_data.pop('confirm_password')
        
        validated_data['email_verified'] = True
        
        try:
            user = User.objects.create_user(**validated_data)
        except ValueError as e:
            raise serializers.ValidationError({"error": str(e)})
        except Exception as e:
            raise serializers.ValidationError({"error": "Registration failed. Please try again."})
    
        return user