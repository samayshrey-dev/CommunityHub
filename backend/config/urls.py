from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.db import connections
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)


def health_check(request):
    db_status = 'connected'
    status_code = 200
    try:
        with connections['default'].cursor() as cursor:
            cursor.execute('SELECT 1;')
            cursor.fetchone()
    except Exception:
        db_status = 'unavailable'
        status_code = 503

    return JsonResponse(
        {
            'status': 'ok' if status_code == 200 else 'degraded',
            'service': 'community-eventhub-api',
            'database': db_status,
        },
        status=status_code,
    )


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/health/', health_check, name='api-health'),
    path('api/v1/health/', health_check, name='api-v1-health'),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/v1/accounts/', include('apps.accounts.urls')),
    path('api/v1/societies/', include('apps.societies.urls')),
    path('api/v1/providers/', include('apps.providers.urls')),
    path('api/v1/venues/', include('apps.venues.urls')),
    path('api/v1/events/', include('apps.events.urls')),
    path('api/v1/registrations/', include('apps.registrations.urls')),
    path('api/v1/notifications/', include('apps.notifications.urls')),
    path('api/v1/reviews/', include('apps.reviews.urls')),
    path('api/v1/analytics/', include('apps.analytics.urls')),
    path('api/v1/recommendations/', include('apps.recommendations.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
