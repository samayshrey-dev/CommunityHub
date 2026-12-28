from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import EventViewSet, SkillCategoryViewSet, SkillViewSet

router = DefaultRouter()
router.register('categories', SkillCategoryViewSet, basename='skill-category')
router.register('skills', SkillViewSet, basename='skill')
router.register('', EventViewSet, basename='event')

urlpatterns = [path('', include(router.urls))]
