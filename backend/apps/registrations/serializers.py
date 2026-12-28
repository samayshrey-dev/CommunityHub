from rest_framework import serializers
from .models import (
    BookingReceipt,
    PlatformCommissionConfig,
    RefundRequest,
    Registration,
)


class BookingReceiptSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source='registration.event.title', read_only=True)
    society_name = serializers.CharField(source='registration.event.society.name', read_only=True)
    provider_name = serializers.CharField(
        source='registration.event.provider.user.full_name', read_only=True
    )
    resident_name = serializers.CharField(source='registration.resident.full_name', read_only=True)

    class Meta:
        model = BookingReceipt
        fields = (
            'id',
            'registration',
            'receipt_number',
            'event_title',
            'society_name',
            'provider_name',
            'resident_name',
            'gross_amount',
            'commission_rate_pct',
            'platform_fee',
            'provider_net_amount',
            'currency',
            'payment_method_label',
            'payment_reference',
            'status',
            'issued_at',
        )
        read_only_fields = fields


class RefundRequestSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source='registration.event.title', read_only=True)
    resident_name = serializers.CharField(source='requested_by.full_name', read_only=True)

    class Meta:
        model = RefundRequest
        fields = (
            'id',
            'registration',
            'event_title',
            'resident_name',
            'reason',
            'refund_amount',
            'policy_eligible',
            'status',
            'resolution_note',
            'reviewed_at',
            'created_at',
        )
        read_only_fields = (
            'id',
            'registration',
            'refund_amount',
            'policy_eligible',
            'status',
            'resolution_note',
            'reviewed_at',
            'created_at',
        )


class PlatformCommissionConfigSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlatformCommissionConfig
        fields = (
            'id',
            'name',
            'standard_commission_pct',
            'growth_commission_pct',
            'pro_commission_pct',
            'default_free_cancellation_hours',
            'is_active',
            'updated_at',
        )
        read_only_fields = ('id', 'updated_at')


class RegistrationSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(source='event.title', read_only=True)
    event_date = serializers.DateField(source='event.event_date', read_only=True)
    event_start_time = serializers.TimeField(source='event.start_time', read_only=True)
    event_end_time = serializers.TimeField(source='event.end_time', read_only=True)
    event_venue = serializers.CharField(source='event.venue.name', read_only=True)
    event_society = serializers.CharField(source='event.society.name', read_only=True)
    event_category = serializers.CharField(source='event.category', read_only=True)
    event_banner = serializers.CharField(source='event.banner_url', read_only=True)
    event_status = serializers.CharField(source='event.approval_status', read_only=True)
    event_price = serializers.DecimalField(
        source='event.price', max_digits=8, decimal_places=2, read_only=True
    )
    cancellation_deadline_hours = serializers.IntegerField(
        source='event.cancellation_deadline_hours', read_only=True
    )
    resident_name = serializers.CharField(source='resident.full_name', read_only=True)
    resident_email = serializers.EmailField(source='resident.email', read_only=True)
    receipt = BookingReceiptSerializer(read_only=True)
    refund_request = RefundRequestSerializer(read_only=True)

    class Meta:
        model = Registration
        fields = (
            'id',
            'event',
            'event_title',
            'event_date',
            'event_start_time',
            'event_end_time',
            'event_venue',
            'event_society',
            'event_category',
            'event_banner',
            'event_status',
            'event_price',
            'cancellation_deadline_hours',
            'resident',
            'resident_name',
            'resident_email',
            'apartment_unit',
            'notes',
            'registration_status',
            'waitlist_position',
            'attendance_status',
            'payment_status',
            'amount_paid',
            'cancelled_at',
            'receipt',
            'refund_request',
            'registered_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'resident',
            'registration_status',
            'waitlist_position',
            'attendance_status',
            'payment_status',
            'amount_paid',
            'cancelled_at',
            'registered_at',
            'updated_at',
        )


class AttendanceUpdateSerializer(serializers.Serializer):
    attendance_status = serializers.ChoiceField(choices=('registered', 'attended', 'absent'))


class RefundDecisionSerializer(serializers.Serializer):
    decision = serializers.ChoiceField(choices=('approved', 'processed', 'declined'))
    resolution_note = serializers.CharField(required=False, allow_blank=True)
