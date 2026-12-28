import uuid
from datetime import timedelta
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
from django.utils import timezone
from config.validators import validate_uploaded_image


class UserManager(BaseUserManager):
    def create_user(self, email, full_name, password=None, role='resident', **extra_fields):
        if not email:
            raise ValueError('Email address is required.')
        email = self.normalize_email(email)
        user = self.model(
            email=email,
            full_name=full_name,
            role=role,
            **extra_fields,
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, full_name='Platform Admin', password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_email_verified', True)
        extra_fields.setdefault('account_status', 'active')
        return self.create_user(email, full_name, password, role='admin', **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    ROLE_CHOICES = (
        ('admin', 'Society Administrator'),
        ('provider', 'Skill Provider'),
        ('resident', 'Resident'),
    )
    STATUS_CHOICES = (
        ('pending_verification', 'Pending Verification'),
        ('active', 'Active'),
        ('suspended', 'Suspended'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    full_name = models.CharField(max_length=150)
    email = models.EmailField(unique=True, db_index=True)
    phone_number = models.CharField(max_length=24, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='resident', db_index=True)
    profile_image = models.ImageField(
        upload_to='profiles/',
        blank=True,
        null=True,
        validators=[validate_uploaded_image],
    )
    account_status = models.CharField(
        max_length=24,
        choices=STATUS_CHOICES,
        default='pending_verification',
        db_index=True,
    )
    is_email_verified = models.BooleanField(default=False)
    preferred_categories = models.JSONField(default=list, blank=True)
    preferred_skill_level = models.CharField(max_length=24, default='all_levels', blank=True)
    society_id_hint = models.PositiveIntegerField(null=True, blank=True)
    apartment_unit = models.CharField(max_length=50, blank=True)
    fcm_token = models.CharField(max_length=255, blank=True)
    email_notifications = models.BooleanField(default=True)
    push_notifications = models.BooleanField(default=True)
    reminder_notifications = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['full_name']

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['role', 'account_status']),
        ]

    def __str__(self):
        return f'{self.full_name} ({self.email})'


class EmailVerificationToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='verification_tokens')
    token = models.CharField(max_length=128, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @classmethod
    def create_for_user(cls, user, hours=24):
        raw_token = uuid.uuid4().hex + uuid.uuid4().hex[:16]
        return cls.objects.create(
            user=user,
            token=raw_token,
            expires_at=timezone.now() + timedelta(hours=hours),
        )

    def is_valid(self):
        return self.used_at is None and self.expires_at > timezone.now()


class PasswordResetToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='password_reset_tokens')
    token = models.CharField(max_length=128, unique=True, db_index=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    @classmethod
    def create_for_user(cls, user, minutes=30):
        raw_token = uuid.uuid4().hex + uuid.uuid4().hex[:16]
        return cls.objects.create(
            user=user,
            token=raw_token,
            expires_at=timezone.now() + timedelta(minutes=minutes),
        )

    def is_valid(self):
        return self.used_at is None and self.expires_at > timezone.now()
