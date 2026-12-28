from django.urls import path
from .views import (
    ProviderAnalyticsView,
    PublicOverviewAnalyticsView,
    ResidentAnalyticsView,
    SocietyAdminAnalyticsView,
)

urlpatterns = [
    path('overview/', PublicOverviewAnalyticsView.as_view(), name='analytics-overview'),
    path('admin/', SocietyAdminAnalyticsView.as_view(), name='analytics-admin'),
    path('provider/', ProviderAnalyticsView.as_view(), name='analytics-provider'),
    path('resident/', ResidentAnalyticsView.as_view(), name='analytics-resident'),
]
