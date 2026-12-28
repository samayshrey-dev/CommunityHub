from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            'id',
            'full_name',
            'email',
            'phone_number',
            'role',
            'profile_image',
            'account_status',
            'is_email_verified',
            'preferred_categories',
            'preferred_skill_level',
            'society_id_hint',
            'apartment_unit',
            'email_notifications',
            'push_notifications',
            'reminder_notifications',
            'created_at',
        )
        read_only_fields = ('id', 'email', 'role', 'account_status', 'is_email_verified', 'created_at')


class SignupSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    professional_title = serializers.CharField(write_only=True, required=False, allow_blank=True)
    expertise = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = User
        fields = (
            'full_name',
            'email',
            'password',
            'phone_number',
            'role',
            'preferred_categories',
            'apartment_unit',
            'professional_title',
            'expertise',
        )

    def validate_email(self, value):
        normalized = value.strip().lower()
        if User.objects.filter(email=normalized).exists():
            raise serializers.ValidationError('An account with this email already exists.')
        return normalized

    def validate_password(self, value):
        validate_password(value)
        return value

    def validate_role(self, value):
        if value not in ('admin', 'provider', 'resident'):
            raise serializers.ValidationError('Role must be admin, provider, or resident.')
        return value

    def create(self, validated_data):
        validated_data.pop('professional_title', None)
        validated_data.pop('expertise', None)
        password = validated_data.pop('password')
        return User.objects.create_user(password=password, **validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        email = attrs.get('email', '').strip().lower()
        password = attrs.get('password', '')
        user = authenticate(username=email, password=password)
        if not user:
            raise serializers.ValidationError('Invalid email or password.')
        if user.account_status == 'suspended' or not user.is_active:
            raise serializers.ValidationError('This account is suspended or inactive.')
        attrs['user'] = user
        return attrs


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.CharField()


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_new_password(self, value):
        validate_password(value)
        return value


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()
