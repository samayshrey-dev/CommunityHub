from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import CommissionConfigView, RefundRequestViewSet, RegistrationViewSet

router = DefaultRouter()
router.register('refunds', RefundRequestViewSet, basename='refund-request')
router.register('', RegistrationViewSet, basename='registration')

urlpatterns = [
    path('commission-config/', CommissionConfigView.as_view(), name='commission-config'),
    path('', include(router.urls)),
]
