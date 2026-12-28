from decimal import Decimal
import uuid
from django.conf import settings
from django.db import models
from apps.events.models import Event


class PlatformCommissionConfig(models.Model):
    name = models.CharField(max_length=80, default='Default Marketplace Policy')
    standard_commission_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('12.00'))
    growth_commission_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('8.00'))
    pro_commission_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('6.00'))
    default_free_cancellation_hours = models.PositiveIntegerField(default=24)
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at']

    @classmethod
    def get_active(cls):
        obj = cls.objects.filter(is_active=True).first()
        if not obj:
            obj = cls.objects.create()
        return obj

    def rate_for_provider(self, provider) -> Decimal:
        tier = getattr(provider, 'subscription_tier', 'starter')
        if tier == 'pro':
            return self.pro_commission_pct
        if tier == 'growth':
            return self.growth_commission_pct
        return self.standard_commission_pct

    def __str__(self):
        return f'{self.name} ({self.standard_commission_pct}%)'


class Registration(models.Model):
    REG_STATUS_CHOICES = (
        ('confirmed', 'Confirmed'),
        ('waitlisted', 'Waitlisted'),
        ('cancelled', 'Cancelled'),
    )
    ATTENDANCE_STATUS_CHOICES = (
        ('registered', 'Registered'),
        ('attended', 'Attended'),
        ('absent', 'Absent'),
    )
    PAYMENT_STATUS_CHOICES = (
        ('free', 'Free'),
        ('paid', 'Paid'),
        ('refund_pending', 'Refund Pending'),
        ('refunded', 'Refunded'),
        ('not_required', 'Not Required'),
    )

    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations')
    resident = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='event_registrations',
    )
    apartment_unit = models.CharField(max_length=80, blank=True)
    notes = models.CharField(max_length=255, blank=True)
    registration_status = models.CharField(
        max_length=20,
        choices=REG_STATUS_CHOICES,
        default='confirmed',
        db_index=True,
    )
    waitlist_position = models.PositiveIntegerField(null=True, blank=True)
    attendance_status = models.CharField(
        max_length=20,
        choices=ATTENDANCE_STATUS_CHOICES,
        default='registered',
    )
    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUS_CHOICES,
        default='free',
    )
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    cancelled_at = models.DateTimeField(null=True, blank=True)
    registered_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-registered_at']
        constraints = [
            models.UniqueConstraint(
                fields=['event', 'resident'],
                name='unique_registration_per_event_resident',
            )
        ]
        indexes = [
            models.Index(fields=['resident', 'registration_status']),
            models.Index(fields=['event', 'registration_status']),
            models.Index(fields=['event', 'waitlist_position']),
        ]

    def __str__(self):
        return f'{self.resident.full_name} -> {self.event.title} ({self.registration_status})'


class BookingReceipt(models.Model):
    """
    Stores server-calculated payment ledger, commission split, and tokenized reference.
    Never stores raw card numbers, CVVs, or expiry data.
    """

    STATUS_CHOICES = (
        ('issued', 'Issued'),
        ('refunded', 'Refunded'),
        ('voided', 'Voided'),
    )

    registration = models.OneToOneField(
        Registration, on_delete=models.CASCADE, related_name='receipt'
    )
    receipt_number = models.CharField(max_length=40, unique=True, db_index=True)
    gross_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    commission_rate_pct = models.DecimalField(max_digits=5, decimal_places=2, default=Decimal('12.00'))
    platform_fee = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    provider_net_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    currency = models.CharField(max_length=8, default='INR')
    payment_method_label = models.CharField(max_length=60, default='Free Community Pass')
    payment_reference = models.CharField(max_length=80, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='issued')
    issued_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-issued_at']

    @classmethod
    def generate_number(cls) -> str:
        return f'EVH-{uuid.uuid4().hex[:10].upper()}'

    def __str__(self):
        return f'{self.receipt_number} ({self.gross_amount} {self.currency})'


class RefundRequest(models.Model):
    STATUS_CHOICES = (
        ('pending', 'Pending Review'),
        ('approved', 'Approved'),
        ('processed', 'Processed'),
        ('declined', 'Declined'),
    )

    registration = models.OneToOneField(
        Registration, on_delete=models.CASCADE, related_name='refund_request'
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='refund_requests',
    )
    reason = models.CharField(max_length=255, blank=True)
    refund_amount = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    policy_eligible = models.BooleanField(default=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True)
    resolution_note = models.CharField(max_length=255, blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reviewed_refunds',
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'Refund #{self.id} for reg #{self.registration_id} ({self.status})'
