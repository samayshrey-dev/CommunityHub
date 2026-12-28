from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from .models import Notification
from .serializers import NotificationSerializer
from .services import dispatch_upcoming_event_reminders


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]
    filterset_fields = ('is_read', 'notification_type')

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Notification.objects.none()
        return Notification.objects.filter(user=self.request.user)

    @action(detail=True, methods=['post'])
    def read(self, request, pk=None):
        notif = self.get_object()
        notif.is_read = True
        notif.save(update_fields=['is_read'])
        return Response(NotificationSerializer(notif).data)

    @action(detail=False, methods=['post'], url_path='mark-all-read')
    def mark_all_read(self, request):
        self.get_queryset().filter(is_read=False).update(is_read=True)
        return Response({'message': 'All notifications marked as read.'}, status=status.HTTP_200_OK)

    @action(detail=False, methods=['post'], url_path='send-reminders')
    def send_reminders(self, request):
        if request.user.role not in ('admin', 'provider'):
            raise PermissionDenied('Only administrators or providers can trigger upcoming reminders.')
        hours = min(168, max(24, int(request.data.get('hours_ahead', 48))))
        sent = dispatch_upcoming_event_reminders(hours_ahead=hours)
        return Response({'reminders_dispatched': sent}, status=status.HTTP_200_OK)
