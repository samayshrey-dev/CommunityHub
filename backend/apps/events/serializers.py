from django.db.models import Avg
from rest_framework import serializers
from .models import (
    ClassSession,
    Event,
    LearningProgram,
    Skill,
    SkillCategory,
    WorkshopMaterial,
)


class SkillSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
        model = Skill
        fields = ('id', 'category', 'category_name', 'name', 'slug', 'description', 'is_active')
        read_only_fields = ('id', 'slug')


class SkillCategorySerializer(serializers.ModelSerializer):
    skills = serializers.SerializerMethodField()
    event_count = serializers.SerializerMethodField()

    class Meta:
        model = SkillCategory
        fields = (
            'id',
            'name',
            'slug',
            'icon_name',
            'accent_color',
            'surface_color',
            'description',
            'banner_url',
            'display_order',
            'is_active',
            'skills',
            'event_count',
        )
        read_only_fields = ('id', 'slug')

    def get_skills(self, obj) -> list[dict]:
        active_skills = obj.skills.filter(is_active=True)
        return SkillSerializer(active_skills, many=True).data

    def get_event_count(self, obj) -> int:
        return obj.events.filter(
            is_archived=False,
            approval_status__in=['approved', 'rescheduled'],
        ).count()


class ClassSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClassSession
        fields = ('id', 'session_number', 'topic', 'session_date', 'start_time', 'end_time', 'is_completed')


class WorkshopMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkshopMaterial
        fields = ('id', 'name', 'provided_by_instructor', 'notes')


class LearningProgramSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningProgram
        fields = ('id', 'recurrence_pattern', 'syllabus_summary', 'certificate_included')


class EventSerializer(serializers.ModelSerializer):
    provider_name = serializers.CharField(source='provider.user.full_name', read_only=True)
    provider_role = serializers.CharField(source='provider.professional_title', read_only=True)
    provider_rating = serializers.DecimalField(
        source='provider.rating', max_digits=3, decimal_places=2, read_only=True
    )
    society_name = serializers.CharField(source='society.name', read_only=True)
    neighborhood = serializers.CharField(source='society.neighborhood', read_only=True)
    latitude = serializers.FloatField(source='society.latitude', read_only=True)
    longitude = serializers.FloatField(source='society.longitude', read_only=True)
    venue_name = serializers.CharField(source='venue.name', read_only=True)
    skill_name = serializers.CharField(source='skill.name', read_only=True, default='')
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    waitlist_count = serializers.SerializerMethodField()
    class_sessions = ClassSessionSerializer(many=True, read_only=True)
    materials = WorkshopMaterialSerializer(many=True, read_only=True)
    learning_program = LearningProgramSerializer(read_only=True)

    class Meta:
        model = Event
        fields = (
            'id',
            'title',
            'subtitle',
            'description',
            'category',
            'skill_category',
            'skill',
            'skill_name',
            'banner_image',
            'banner_url',
            'provider',
            'provider_name',
            'provider_role',
            'provider_rating',
            'society',
            'society_name',
            'neighborhood',
            'latitude',
            'longitude',
            'venue',
            'venue_name',
            'event_date',
            'start_time',
            'end_time',
            'duration_minutes',
            'total_sessions',
            'program_type',
            'learning_format',
            'skill_level',
            'age_group',
            'max_participants',
            'current_registrations',
            'allow_waitlist',
            'cancellation_deadline_hours',
            'waitlist_count',
            'price',
            'approval_status',
            'admin_feedback',
            'learning_objectives',
            'required_materials',
            'highlights',
            'tags',
            'class_sessions',
            'materials',
            'learning_program',
            'is_archived',
            'average_rating',
            'review_count',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'provider',
            'current_registrations',
            'approval_status',
            'admin_feedback',
            'created_at',
            'updated_at',
        )

    def get_average_rating(self, obj) -> float | None:
        agg = obj.reviews.aggregate(avg=Avg('rating'))
        return round(float(agg['avg']), 2) if agg['avg'] is not None else None

    def get_review_count(self, obj) -> int:
        return obj.reviews.count()

    def get_waitlist_count(self, obj) -> int:
        return obj.registrations.filter(registration_status='waitlisted').count()

    def validate(self, attrs):
        society = attrs.get('society') or getattr(self.instance, 'society', None)
        venue = attrs.get('venue') or getattr(self.instance, 'venue', None)
        start_time = attrs.get('start_time') or getattr(self.instance, 'start_time', None)
        end_time = attrs.get('end_time') or getattr(self.instance, 'end_time', None)
        max_participants = attrs.get('max_participants') or getattr(self.instance, 'max_participants', None)

        if society and venue and venue.society_id != society.id:
            raise serializers.ValidationError({'venue': 'Selected venue does not belong to the chosen society.'})
        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError({'end_time': 'End time must be after start time.'})
        if venue and max_participants and max_participants > venue.capacity:
            raise serializers.ValidationError(
                {'max_participants': f'Max participants cannot exceed venue capacity ({venue.capacity}).'}
            )
        return attrs


class EventDecisionSerializer(serializers.Serializer):
    ACTION_CHOICES = (
        ('approve', 'Approve'),
        ('reject', 'Reject'),
        ('request_changes', 'Request Changes'),
        ('complete', 'Mark Completed'),
        ('cancel', 'Cancel Event'),
        ('reschedule', 'Reschedule Event'),
    )
    action = serializers.ChoiceField(choices=ACTION_CHOICES)
    feedback = serializers.CharField(required=False, allow_blank=True)
    event_date = serializers.DateField(required=False)
    start_time = serializers.TimeField(required=False)
    end_time = serializers.TimeField(required=False)
