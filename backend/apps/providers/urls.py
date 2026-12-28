from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    MyProviderProfileView,
    ProviderAvailabilityViewSet,
    ProviderSkillViewSet,
    SkillProviderViewSet,
    UpgradeProviderPlanView,
)

router = DefaultRouter()
router.register('my-skills', ProviderSkillViewSet, basename='provider-skill')
router.register('availability', ProviderAvailabilityViewSet, basename='provider-availability')
router.register('', SkillProviderViewSet, basename='provider')

urlpatterns = [
    path('me/', MyProviderProfileView.as_view(), name='provider-me'),
    path('me/upgrade-plan/', UpgradeProviderPlanView.as_view(), name='provider-upgrade-plan'),
    path('', include(router.urls)),
]
