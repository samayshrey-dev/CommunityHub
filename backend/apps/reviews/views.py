from django.db.models import Avg
from rest_framework import permissions, viewsets
from rest_framework.exceptions import PermissionDenied, ValidationError
from apps.registrations.models import Registration
from .models import Review
from .serializers import ReviewSerializer


class ReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer
    filterset_fields = ('event',)
    http_method_names = ['get', 'post', 'delete', 'head', 'options']

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        return Review.objects.select_related('event', 'resident')

    def perform_create(self, serializer):
        user = self.request.user
        if user.role != 'resident':
            raise PermissionDenied('Only Residents can submit workshop reviews.')

        event = serializer.validated_data['event']
        if event.approval_status != 'completed':
            raise ValidationError({'event': 'Reviews can only be submitted after an event is completed.'})

        has_registration = Registration.objects.filter(
            event=event,
            resident=user,
            registration_status='confirmed',
        ).exists()
        if not has_registration:
            raise PermissionDenied('You can only review workshops you registered for.')

        if Review.objects.filter(event=event, resident=user).exists():
            raise ValidationError({'detail': 'You have already reviewed this workshop.'})

        review = serializer.save(resident=user)
        avg = Review.objects.filter(event__provider=event.provider).aggregate(avg=Avg('rating'))['avg']
        if avg is not None:
            event.provider.rating = round(float(avg), 2)
            event.provider.save(update_fields=['rating'])
        return review

    def perform_destroy(self, instance):
        if instance.resident != self.request.user:
            raise PermissionDenied('You can only delete your own review.')
        instance.delete()
