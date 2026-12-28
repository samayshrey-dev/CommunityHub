from rest_framework import serializers
from .models import ProviderAvailability, ProviderSkill, SkillProvider


class ProviderSkillSerializer(serializers.ModelSerializer):
    skill_name = serializers.CharField(source='skill.name', read_only=True)
    category_name = serializers.CharField(source='skill.category.name', read_only=True)

    class Meta:
        model = ProviderSkill
        fields = ('id', 'skill', 'skill_name', 'category_name', 'teaching_level', 'years_experience')


class ProviderAvailabilitySerializer(serializers.ModelSerializer):
    society_name = serializers.CharField(source='preferred_society.name', read_only=True)

    class Meta:
        model = ProviderAvailability
        fields = (
            'id',
            'day_of_week',
            'start_time',
            'end_time',
            'preferred_society',
            'society_name',
            'is_active',
        )


class SkillProviderSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source='user.full_name', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)
    societies_served = serializers.SerializerMethodField()
    provider_skills = ProviderSkillSerializer(many=True, read_only=True)
    availability_slots = ProviderAvailabilitySerializer(many=True, read_only=True)

    class Meta:
        model = SkillProvider
        fields = (
            'id',
            'user',
            'name',
            'email',
            'handle',
            'professional_title',
            'profile_photo',
            'profile_photo_url',
            'skills',
            'expertise',
            'experience_years',
            'description',
            'qualifications',
            'certifications',
            'portfolio_items',
            'teaching_levels',
            'languages_spoken',
            'preferred_locations',
            'available_schedules',
            'provider_skills',
            'availability_slots',
            'verification_status',
            'rating',
            'sessions_hosted',
            'societies_served',
            'subscription_tier',
            'subscription_status',
            'subscription_renews_at',
            'commission_rate_pct',
            'created_at',
        )
        read_only_fields = (
            'id',
            'user',
            'verification_status',
            'rating',
            'sessions_hosted',
            'subscription_status',
            'subscription_renews_at',
            'commission_rate_pct',
            'created_at',
        )

    def get_societies_served(self, obj) -> int:
        return obj.events.filter(approval_status__in=['approved', 'completed']).values('society_id').distinct().count()
