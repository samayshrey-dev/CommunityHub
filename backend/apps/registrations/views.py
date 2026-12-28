from datetime import datetime
from decimal import Decimal
import uuid
from django.db import transaction
from django.db.models import Max
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.events.models import Event
from apps.notifications.services import create_notification
from .models import (
    BookingReceipt,
    PlatformCommissionConfig,
    RefundRequest,
    Registration,
)
from .serializers import (
    AttendanceUpdateSerializer,
    BookingReceiptSerializer,
    PlatformCommissionConfigSerializer,
    RefundDecisionSerializer,
    RefundRequestSerializer,
    RegistrationSerializer,
)


def _issue_booking_receipt(registration: Registration, event: Event) -> BookingReceipt:
    config = PlatformCommissionConfig.get_active()
    gross = Decimal(event.price or 0)
    rate_pct = config.rate_for_provider(event.provider)
    platform_fee = (gross * rate_pct / Decimal('100')).quantize(Decimal('0.01'))
    provider_net = (gross - platform_fee).quantize(Decimal('0.01'))
    is_paid = gross > Decimal('0.00')
    receipt, _ = BookingReceipt.objects.update_or_create(
        registration=registration,
        defaults={
            'receipt_number': BookingReceipt.generate_number(),
            'gross_amount': gross,
            'commission_rate_pct': rate_pct,
            'platform_fee': platform_fee,
            'provider_net_amount': provider_net,
            'currency': 'INR',
            'payment_method_label': 'Digital Gateway Token (PCI-Free)' if is_paid else 'Free Community Pass',
            'payment_reference': f'TXN-{uuid.uuid4().hex[:12].upper()}' if is_paid else 'FREE-PASS',
            'status': 'issued',
        },
    )
    return receipt


def _resequence_waitlist(event: Event) -> None:
    waitlisted = list(
        Registration.objects.filter(event=event, registration_status='waitlisted').order_by(
            'waitlist_position', 'registered_at'
        )
    )
    for idx, item in enumerate(waitlisted, start=1):
        if item.waitlist_position != idx:
            item.waitlist_position = idx
            item.save(update_fields=['waitlist_position', 'updated_at'])


class RegistrationViewSet(viewsets.ModelViewSet):
    serializer_class = RegistrationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ('event', 'registration_status', 'attendance_status', 'payment_status')
    http_method_names = ['get', 'post', 'patch', 'head', 'options']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Registration.objects.none()
        user = self.request.user
        qs = Registration.objects.select_related(
            'event__society',
            'event__venue',
            'event__provider__user',
            'resident',
            'receipt',
            'refund_request',
        )
        if user.role == 'resident':
            return qs.filter(resident=user)
        if user.role == 'provider':
            return qs.filter(event__provider__user=user)
        if user.role == 'admin':
            return qs.filter(event__society__administrator=user)
        return qs.none()

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        if request.user.role != 'resident':
            raise PermissionDenied('Only Residents can register for community events.')

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        event_id = serializer.validated_data['event'].id

        try:
            event = (
                Event.objects.select_for_update()
                .select_related('society', 'venue', 'provider__user')
                .get(pk=event_id, is_archived=False)
            )
        except Event.DoesNotExist as exc:
            raise ValidationError({'event': 'Event not found or archived.'}) from exc

        if event.approval_status not in ('approved', 'rescheduled'):
            raise ValidationError({'event': 'Registrations are only open for approved events.'})

        existing = Registration.objects.filter(event=event, resident=request.user).first()
        if existing and existing.registration_status in ('confirmed', 'waitlisted'):
            raise ValidationError({'detail': 'You are already registered or on the waitlist for this workshop.'})

        apartment_unit = serializer.validated_data.get('apartment_unit', '')
        notes = serializer.validated_data.get('notes', '')

        has_capacity = event.current_registrations < event.max_participants
        if not has_capacity and not event.allow_waitlist:
            raise ValidationError({'detail': 'This workshop has reached full capacity.'})

        if has_capacity:
            gross = Decimal(event.price or 0)
            pay_status = 'paid' if gross > Decimal('0.00') else 'free'
            reg_status = 'confirmed'
            waitlist_pos = None
        else:
            max_pos = (
                Registration.objects.filter(event=event, registration_status='waitlisted').aggregate(
                    max_pos=Max('waitlist_position')
                )['max_pos']
                or 0
            )
            gross = Decimal('0.00')
            pay_status = 'not_required'
            reg_status = 'waitlisted'
            waitlist_pos = max_pos + 1

        if existing:
            existing.registration_status = reg_status
            existing.waitlist_position = waitlist_pos
            existing.attendance_status = 'registered'
            existing.payment_status = pay_status
            existing.amount_paid = gross
            existing.cancelled_at = None
            existing.apartment_unit = apartment_unit
            existing.notes = notes
            existing.save(
                update_fields=[
                    'registration_status',
                    'waitlist_position',
                    'attendance_status',
                    'payment_status',
                    'amount_paid',
                    'cancelled_at',
                    'apartment_unit',
                    'notes',
                    'updated_at',
                ]
            )
            registration = existing
        else:
            registration = Registration.objects.create(
                event=event,
                resident=request.user,
                apartment_unit=apartment_unit,
                notes=notes,
                registration_status=reg_status,
                waitlist_position=waitlist_pos,
                payment_status=pay_status,
                amount_paid=gross,
            )

        if reg_status == 'confirmed':
            event.current_registrations += 1
            event.save(update_fields=['current_registrations', 'updated_at'])
            _issue_booking_receipt(registration, event)

            create_notification(
                user=request.user,
                title='Seat Confirmed',
                message=f'Your gate pass for "{event.title}" at {event.venue.name} ({event.society.name}) is confirmed.',
                notification_type='registration',
                metadata={'event_id': event.id, 'registration_id': registration.id},
            )
            create_notification(
                user=event.provider.user,
                title='New Registration',
                message=f'{request.user.full_name} reserved a seat in "{event.title}" ({event.current_registrations}/{event.max_participants}).',
                notification_type='registration',
                metadata={'event_id': event.id},
            )
        else:
            create_notification(
                user=request.user,
                title=f'Waitlist Position #{waitlist_pos}',
                message=f'"{event.title}" is currently full. You are #{waitlist_pos} on the waitlist and will be promoted automatically if a seat opens.',
                notification_type='registration',
                metadata={'event_id': event.id, 'registration_id': registration.id, 'waitlist_position': waitlist_pos},
            )

        registration.refresh_from_db()
        return Response(
            RegistrationSerializer(registration).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def cancel(self, request, pk=None):
        registration = self.get_object()
        if registration.resident != request.user:
            raise PermissionDenied('You can only cancel your own registration.')
        if registration.registration_status == 'cancelled':
            raise ValidationError({'detail': 'Registration is already cancelled.'})

        event = (
            Event.objects.select_for_update()
            .select_related('provider__user', 'venue', 'society')
            .get(pk=registration.event_id)
        )
        was_confirmed = registration.registration_status == 'confirmed'
        now = timezone.now()

        # Evaluate cancellation policy eligibility for paid bookings
        event_start_dt = timezone.make_aware(
            datetime.combine(event.event_date, event.start_time),
            timezone.get_current_timezone(),
        )
        hours_remaining = (event_start_dt - now).total_seconds() / 3600.0
        policy_eligible = hours_remaining >= float(event.cancellation_deadline_hours)

        registration.registration_status = 'cancelled'
        registration.waitlist_position = None
        registration.cancelled_at = now

        if registration.amount_paid > Decimal('0.00'):
            if policy_eligible:
                registration.payment_status = 'refunded'
                RefundRequest.objects.update_or_create(
                    registration=registration,
                    defaults={
                        'requested_by': request.user,
                        'reason': f'Auto-refunded within {event.cancellation_deadline_hours}h cancellation policy window.',
                        'refund_amount': registration.amount_paid,
                        'policy_eligible': True,
                        'status': 'processed',
                        'resolution_note': 'Instant policy-eligible refund issued.',
                        'reviewed_at': now,
                    },
                )
                if hasattr(registration, 'receipt'):
                    registration.receipt.status = 'refunded'
                    registration.receipt.save(update_fields=['status'])
            else:
                registration.payment_status = 'refund_pending'
                RefundRequest.objects.update_or_create(
                    registration=registration,
                    defaults={
                        'requested_by': request.user,
                        'reason': f'Late cancellation (< {event.cancellation_deadline_hours}h before start).',
                        'refund_amount': registration.amount_paid,
                        'policy_eligible': False,
                        'status': 'pending',
                    },
                )

        registration.save(
            update_fields=[
                'registration_status',
                'waitlist_position',
                'cancelled_at',
                'payment_status',
                'updated_at',
            ]
        )

        promoted_user = None
        if was_confirmed:
            event.current_registrations = max(0, event.current_registrations - 1)
            event.save(update_fields=['current_registrations', 'updated_at'])

            # Auto-promote earliest waitlisted resident cleanly inside transaction
            next_waitlisted = (
                Registration.objects.select_for_update()
                .select_related('resident')
                .filter(event=event, registration_status='waitlisted')
                .order_by('waitlist_position', 'registered_at')
                .first()
            )
            if next_waitlisted and event.current_registrations < event.max_participants:
                gross = Decimal(event.price or 0)
                next_waitlisted.registration_status = 'confirmed'
                next_waitlisted.waitlist_position = None
                next_waitlisted.payment_status = 'paid' if gross > Decimal('0.00') else 'free'
                next_waitlisted.amount_paid = gross
                next_waitlisted.save(
                    update_fields=[
                        'registration_status',
                        'waitlist_position',
                        'payment_status',
                        'amount_paid',
                        'updated_at',
                    ]
                )
                event.current_registrations += 1
                event.save(update_fields=['current_registrations', 'updated_at'])
                _issue_booking_receipt(next_waitlisted, event)
                _resequence_waitlist(event)
                promoted_user = next_waitlisted.resident

                create_notification(
                    user=promoted_user,
                    title='Waitlist Spot Confirmed!',
                    message=f'A seat opened up for "{event.title}" and your waitlist spot has been automatically confirmed.',
                    notification_type='registration',
                    metadata={'event_id': event.id, 'registration_id': next_waitlisted.id},
                )
                create_notification(
                    user=event.provider.user,
                    title='Waitlist Promotion',
                    message=f'{promoted_user.full_name} was promoted from waitlist into "{event.title}".',
                    notification_type='registration',
                    metadata={'event_id': event.id},
                )
        else:
            _resequence_waitlist(event)

        create_notification(
            user=request.user,
            title='Registration Cancelled',
            message=f'Your seat for "{event.title}" has been released.',
            notification_type='cancellation',
            metadata={'event_id': event.id, 'policy_eligible': policy_eligible},
        )
        registration.refresh_from_db()
        return Response(RegistrationSerializer(registration).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['patch'])
    def attendance(self, request, pk=None):
        registration = self.get_object()
        event = registration.event
        user = request.user
        allowed = (
            (user.role == 'provider' and event.provider.user == user)
            or (user.role == 'admin' and event.society.administrator == user)
        )
        if not allowed:
            raise PermissionDenied('Only the event provider or society admin can update attendance.')

        serializer = AttendanceUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        registration.attendance_status = serializer.validated_data['attendance_status']
        registration.save(update_fields=['attendance_status', 'updated_at'])
        return Response(RegistrationSerializer(registration).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['get'])
    def receipt(self, request, pk=None):
        registration = self.get_object()
        if not hasattr(registration, 'receipt'):
            raise ValidationError({'detail': 'No receipt issued for this registration (for example, waitlisted seats have no charge yet).'})
        return Response(BookingReceiptSerializer(registration.receipt).data, status=status.HTTP_200_OK)

    @action(detail=True, methods=['post'], url_path='request-refund')
    def request_refund(self, request, pk=None):
        registration = self.get_object()
        if registration.resident != request.user:
            raise PermissionDenied('You can only request a refund for your own registration.')
        if registration.amount_paid <= Decimal('0.00'):
            raise ValidationError({'detail': 'Free passes do not require a refund.'})
        reason = request.data.get('reason', 'Resident requested refund review.')
        refund_obj, _ = RefundRequest.objects.get_or_create(
            registration=registration,
            defaults={
                'requested_by': request.user,
                'reason': reason[:255],
                'refund_amount': registration.amount_paid,
                'policy_eligible': False,
                'status': 'pending',
            },
        )
        if refund_obj.status == 'pending' and reason:
            refund_obj.reason = reason[:255]
            refund_obj.save(update_fields=['reason'])
        return Response(RefundRequestSerializer(refund_obj).data, status=status.HTTP_200_OK)


class RefundRequestViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = RefundRequestSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ('status', 'policy_eligible')

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return RefundRequest.objects.none()
        user = self.request.user
        qs = RefundRequest.objects.select_related('registration__event__society', 'registration__event__provider__user', 'requested_by')
        if user.role == 'resident':
            return qs.filter(requested_by=user)
        if user.role == 'provider':
            return qs.filter(registration__event__provider__user=user)
        if user.role == 'admin':
            return qs.filter(registration__event__society__administrator=user)
        return qs.none()

    @action(detail=True, methods=['post'])
    @transaction.atomic
    def decide(self, request, pk=None):
        refund_req = self.get_object()
        user = request.user
        event = refund_req.registration.event
        allowed = (
            (user.role == 'admin' and event.society.administrator == user)
            or (user.role == 'provider' and event.provider.user == user)
        )
        if not allowed:
            raise PermissionDenied('Only the event provider or society admin can decide refund requests.')

        serializer = RefundDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        decision = serializer.validated_data['decision']

        refund_req.status = decision
        refund_req.resolution_note = serializer.validated_data.get('resolution_note', '')
        refund_req.reviewed_by = user
        refund_req.reviewed_at = timezone.now()
        refund_req.save(update_fields=['status', 'resolution_note', 'reviewed_by', 'reviewed_at'])

        reg = refund_req.registration
        if decision in ('approved', 'processed'):
            reg.payment_status = 'refunded'
            reg.save(update_fields=['payment_status', 'updated_at'])
            if hasattr(reg, 'receipt'):
                reg.receipt.status = 'refunded'
                reg.receipt.save(update_fields=['status'])
            create_notification(
                user=reg.resident,
                title='Refund Approved',
                message=f'Your refund of INR {refund_req.refund_amount} for "{event.title}" has been {decision}.',
                notification_type='cancellation',
                metadata={'registration_id': reg.id},
            )
        elif decision == 'declined':
            create_notification(
                user=reg.resident,
                title='Refund Request Declined',
                message=f'Your refund request for "{event.title}" was declined: {refund_req.resolution_note or "Outside policy window."}',
                notification_type='cancellation',
                metadata={'registration_id': reg.id},
            )

        return Response(RefundRequestSerializer(refund_req).data, status=status.HTTP_200_OK)


class CommissionConfigView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: PlatformCommissionConfigSerializer})
    def get(self, request):
        config = PlatformCommissionConfig.get_active()
        return Response(PlatformCommissionConfigSerializer(config).data)

    @extend_schema(request=PlatformCommissionConfigSerializer, responses={200: PlatformCommissionConfigSerializer})
    def patch(self, request):
        if request.user.role != 'admin':
            raise PermissionDenied('Only Society Administrators can update platform commission policy.')
        config = PlatformCommissionConfig.get_active()
        serializer = PlatformCommissionConfigSerializer(config, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
