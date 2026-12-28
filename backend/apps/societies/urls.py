from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import SocietyViewSet

router = DefaultRouter()
router.register('', SocietyViewSet, basename='society')

urlpatterns = [path('', include(router.urls))]
