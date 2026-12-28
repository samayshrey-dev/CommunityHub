from datetime import timedelta
from django.db.models import Q
from django_filters import rest_framework as filters
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from apps.notifications.services import create_notification
from apps.providers.models import SkillProvider
from config.permissions import IsSocietyAdmin
from .models import (
    ClassSession,
    Event,
    LearningProgram,
    Skill,
    SkillCategory,
    WorkshopMaterial,
)
from .serializers import (
    EventDecisionSerializer,
    EventSerializer,
    SkillCategorySerializer,
    SkillSerializer,
)

CATEGORY_DEFAULT_BANNERS = {
    'Music & Performing Arts': '/images/sound-music.jpg',
    'Dance & Movement': '/images/yoga-sunrise.jpg',
    'Art & Creativity': '/images/design-sketch.jpg',
    'Technology & Programming': '/images/robotics-kids.jpg',
    'Fitness & Wellness': '/images/yoga-sunrise.jpg',
    'Cooking & Lifestyle': '/images/culinary-sourdough.jpg',
    'Academic & Professional Development': '/images/hero-workshop.jpg',
    'Craft & Ceramics': '/images/pottery-session.jpg',
    'Botanical & Urban': '/images/botanical-terrace.jpg',
    'Culinary Arts': '/images/culinary-sourdough.jpg',
    'Sound & Music': '/images/sound-music.jpg',
    'Visual Arts': '/images/design-sketch.jpg',
    'Wellness & Movement': '/images/yoga-sunrise.jpg',
    'Tech & Making': '/images/robotics-kids.jpg',
}


class SkillCategoryViewSet(viewsets.ModelViewSet):
    serializer_class = SkillCategorySerializer
    pagination_class = None

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsSocietyAdmin()]

    def get_queryset(self):
        qs = SkillCategory.objects.prefetch_related('skills', 'events')
        if self.request.query_params.get('include_inactive') == 'true' and (
            self.request.user.is_authenticated and self.request.user.role == 'admin'
        ):
            return qs
        return qs.filter(is_active=True)


class SkillViewSet(viewsets.ModelViewSet):
    serializer_class = SkillSerializer
    filterset_fields = ('category', 'is_active')
    search_fields = ('name', 'category__name')
    pagination_class = None

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [IsSocietyAdmin()]

    def get_queryset(self):
        return Skill.objects.select_related('category').filter(is_active=True)


class EventFilter(filters.FilterSet):
    neighborhood = filters.CharFilter(field_name='society__neighborhood', lookup_expr='iexact')
    date_from = filters.DateFilter(field_name='event_date', lookup_expr='gte')
    date_to = filters.DateFilter(field_name='event_date', lookup_expr='lte')
    max_price = filters.NumberFilter(field_name='price', lookup_expr='lte')
    price_type = filters.CharFilter(method='filter_price_type')
    category = filters.CharFilter(field_name='category', lookup_expr='iexact')

    class Meta:
        model = Event
        fields = (
            'category',
            'skill_category',
            'skill',
            'program_type',
            'learning_format',
            'skill_level',
            'age_group',
            'society',
            'approval_status',
            'neighborhood',
            'date_from',
            'date_to',
            'max_price',
        )

    def filter_price_type(self, queryset, name, value):
        if value == 'free':
            return queryset.filter(price=0)
        if value == 'paid':
            return queryset.filter(price__gt=0)
        return queryset


class EventViewSet(viewsets.ModelViewSet):
    serializer_class = EventSerializer
    filterset_class = EventFilter
    search_fields = (
        'title',
        'subtitle',
        'description',
        'category',
        'skill__name',
        'society__name',
        'society__neighborhood',
        'venue__name',
        'provider__user__full_name',
    )
    ordering_fields = ('event_date', 'price', 'current_registrations', 'created_at')

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = (
            Event.objects.select_related(
                'provider__user', 'society', 'venue', 'skill_category', 'skill'
            )
            .prefetch_related('reviews', 'class_sessions', 'materials', 'learning_program')
            .filter(is_archived=False)
        )
        user = self.request.user
        scope = self.request.query_params.get('scope')

        if not user.is_authenticated:
            return qs.filter(approval_status__in=['approved', 'completed', 'rescheduled'])

        if user.role == 'admin':
            if scope == 'managed':
                return qs.filter(society__administrator=user)
            return qs.filter(
                Q(society__administrator=user)
                | Q(approval_status__in=['approved', 'completed', 'rescheduled'])
            )

        if user.role == 'provider':
            if scope == 'mine':
                return qs.filter(provider__user=user)
            return qs.filter(
                Q(provider__user=user)
                | Q(approval_status__in=['approved', 'completed', 'rescheduled'])
            )

        return qs.filter(approval_status__in=['approved', 'completed', 'rescheduled'])

    def perform_create(self, serializer):
        if self.request.user.role != 'provider':
            raise PermissionDenied('Only verified Skill Providers can submit event requests.')
        provider, _ = SkillProvider.objects.get_or_create(
            user=self.request.user,
            defaults={
                'professional_title': 'Community Skill Instructor',
                'expertise': serializer.validated_data.get('category', 'Workshop'),
            },
        )
        cat_name = serializer.validated_data.get('category', '')
        skill_cat = serializer.validated_data.get('skill_category')
        if not skill_cat and cat_name:
            skill_cat = SkillCategory.objects.filter(name__iexact=cat_name).first()

        banner_url = (
            serializer.validated_data.get('banner_url')
            or (skill_cat.banner_url if skill_cat and skill_cat.banner_url else '')
            or CATEGORY_DEFAULT_BANNERS.get(cat_name, '/images/hero-workshop.jpg')
        )
        event = serializer.save(
            provider=provider,
            skill_category=skill_cat,
            approval_status='pending',
            banner_url=banner_url,
        )

        # Create structured LearningProgram, ClassSession schedule & WorkshopMaterials
        LearningProgram.objects.create(
            event=event,
            recurrence_pattern=(
                'Weekly Recurring'
                if event.program_type == 'recurring_weekly'
                else 'Multi-Day Intensive'
                if event.program_type == 'multi_day'
                else 'Structured Course'
                if event.program_type == 'course'
                else 'Single Workshop'
            ),
            syllabus_summary=event.description[:280],
            certificate_included=event.total_sessions >= 4,
        )

        step_days = 7 if event.program_type == 'recurring_weekly' else 1
        for idx in range(event.total_sessions):
            ClassSession.objects.create(
                event=event,
                session_number=idx + 1,
                topic=f'{event.title} — Session {idx + 1}',
                session_date=event.event_date + timedelta(days=idx * step_days),
                start_time=event.start_time,
                end_time=event.end_time,
            )

        for mat in event.required_materials or []:
            if isinstance(mat, str) and mat.strip():
                WorkshopMaterial.objects.create(
                    event=event,
                    name=mat.strip(),
                    provided_by_instructor=True,
                )

        create_notification(
            user=event.society.administrator,
            title='New Workshop Request',
            message=f'{self.request.user.full_name} requested {event.venue.name} for "{event.title}".',
            notification_type='request',
            metadata={'event_id': event.id},
        )

    def perform_update(self, serializer):
        event = self.get_object()
        user = self.request.user
        is_provider_owner = user.role == 'provider' and event.provider.user == user
        is_society_admin = user.role == 'admin' and event.society.administrator == user
        if not (is_provider_owner or is_society_admin):
            raise PermissionDenied('You do not have permission to edit this event.')
        serializer.save()

    def perform_destroy(self, instance):
        user = self.request.user
        is_provider_owner = user.role == 'provider' and instance.provider.user == user
        is_society_admin = user.role == 'admin' and instance.society.administrator == user
        if not (is_provider_owner or is_society_admin):
            raise PermissionDenied('You do not have permission to archive this event.')
        instance.is_archived = True
        instance.save(update_fields=['is_archived'])

    @action(detail=True, methods=['post'], url_path='review-decision')
    def review_decision(self, request, pk=None):
        event = self.get_object()
        if request.user.role != 'admin' or event.society.administrator != request.user:
            raise PermissionDenied('Only the assigned Society Administrator can review this event.')

        serializer = EventDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        action_name = serializer.validated_data['action']
        feedback = serializer.validated_data.get('feedback', '')

        action_map = {
            'approve': ('approved', 'Workshop Approved & Published', 'approval'),
            'reject': ('rejected', 'Workshop Request Declined', 'approval'),
            'request_changes': ('changes_requested', 'Revisions Requested', 'approval'),
            'complete': ('completed', 'Workshop Marked Completed', 'milestone'),
            'cancel': ('cancelled', 'Workshop Cancelled', 'cancellation'),
            'reschedule': ('rescheduled', 'Workshop Rescheduled', 'schedule'),
        }
        next_status, notif_title, notif_type = action_map[action_name]
        event.approval_status = next_status
        if feedback:
            event.admin_feedback = feedback

        update_fields = ['approval_status', 'admin_feedback', 'updated_at']
        if action_name == 'reschedule':
            if 'event_date' in serializer.validated_data:
                event.event_date = serializer.validated_data['event_date']
                update_fields.append('event_date')
            if 'start_time' in serializer.validated_data:
                event.start_time = serializer.validated_data['start_time']
                update_fields.append('start_time')
            if 'end_time' in serializer.validated_data:
                event.end_time = serializer.validated_data['end_time']
                update_fields.append('end_time')

        event.save(update_fields=update_fields)

        create_notification(
            user=event.provider.user,
            title=notif_title,
            message=feedback or f'"{event.title}" status updated to {next_status.replace("_", " ")}.',
            notification_type=notif_type,
            metadata={'event_id': event.id},
        )

        if action_name in ('cancel', 'reschedule', 'complete'):
            confirmed_regs = event.registrations.select_related('resident').filter(
                registration_status='confirmed'
            )
            for reg in confirmed_regs:
                create_notification(
                    user=reg.resident,
                    title=notif_title,
                    message=(
                        f'"{event.title}" at {event.society.name} is now {next_status}. '
                        + (feedback or '')
                    ).strip(),
                    notification_type=notif_type,
                    metadata={'event_id': event.id},
                )

        return Response(EventSerializer(event).data, status=status.HTTP_200_OK)
