from datetime import timedelta
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.reviews.models import Review
from apps.reviews.serializers import ReviewSerializer
from .models import ProviderAvailability, ProviderSkill, SkillProvider
from .serializers import (
    ProviderAvailabilitySerializer,
    ProviderSkillSerializer,
    SkillProviderSerializer,
)


class SkillProviderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SkillProviderSerializer
    permission_classes = [permissions.AllowAny]
    search_fields = ('user__full_name', 'professional_title', 'expertise')
    filterset_fields = ('verification_status',)

    def get_queryset(self):
        return (
            SkillProvider.objects.select_related('user')
            .prefetch_related('provider_skills__skill__category', 'availability_slots__preferred_society')
            .filter(verification_status='verified')
        )

    @action(detail=True, methods=['get'], url_path='reviews')
    def reviews(self, request, pk=None):
        provider = self.get_object()
        qs = Review.objects.select_related('event', 'resident').filter(event__provider=provider)
        return Response(ReviewSerializer(qs, many=True).data)


class MyProviderProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = SkillProviderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        if self.request.user.role != 'provider':
            raise PermissionDenied('Only skill providers have an instructor profile.')
        profile, _ = SkillProvider.objects.get_or_create(
            user=self.request.user,
            defaults={
                'professional_title': 'Community Skill Instructor',
                'expertise': 'Workshop Facilitation',
            },
        )
        return profile


class ProviderSkillViewSet(viewsets.ModelViewSet):
    serializer_class = ProviderSkillSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'post', 'delete', 'head', 'options']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False) or self.request.user.role != 'provider':
            return ProviderSkill.objects.none()
        return ProviderSkill.objects.select_related('skill__category').filter(provider__user=self.request.user)

    def perform_create(self, serializer):
        if self.request.user.role != 'provider':
            raise PermissionDenied('Only skill providers can add offered skills.')
        provider = self.request.user.provider_profile
        serializer.save(provider=provider)


class ProviderAvailabilityViewSet(viewsets.ModelViewSet):
    serializer_class = ProviderAvailabilitySerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'post', 'delete', 'head', 'options']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False) or self.request.user.role != 'provider':
            return ProviderAvailability.objects.none()
        return ProviderAvailability.objects.select_related('preferred_society').filter(
            provider__user=self.request.user
        )

    def perform_create(self, serializer):
        if self.request.user.role != 'provider':
            raise PermissionDenied('Only skill providers can manage teaching availability.')
        serializer.save(provider=self.request.user.provider_profile)


class UpgradeProviderPlanView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=dict, responses={200: SkillProviderSerializer})
    def post(self, request):
        if request.user.role != 'provider':
            raise PermissionDenied('Only Skill Providers can manage provider subscription plans.')
        provider, _ = SkillProvider.objects.get_or_create(
            user=request.user,
            defaults={
                'professional_title': 'Community Skill Instructor',
                'expertise': 'Workshop Facilitation',
            },
        )
        tier = request.data.get('subscription_tier')
        valid_tiers = {choice[0] for choice in SkillProvider.SUBSCRIPTION_TIER_CHOICES}
        if tier not in valid_tiers:
            raise ValidationError({'subscription_tier': f'Choose one of: {", ".join(sorted(valid_tiers))}'})
        provider.subscription_tier = tier
        provider.subscription_status = 'active'
        provider.subscription_renews_at = timezone.localdate() + timedelta(days=30)
        provider.save(
            update_fields=['subscription_tier', 'subscription_status', 'subscription_renews_at']
        )
        return Response(SkillProviderSerializer(provider).data, status=status.HTTP_200_OK)
