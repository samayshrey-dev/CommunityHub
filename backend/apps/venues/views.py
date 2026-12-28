from rest_framework import permissions, viewsets
from rest_framework.exceptions import PermissionDenied
from .models import Venue
from .serializers import VenueSerializer


class VenueViewSet(viewsets.ModelViewSet):
    serializer_class = VenueSerializer
    filterset_fields = ('society', 'availability_status')
    search_fields = ('name', 'society__name')

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        qs = Venue.objects.select_related('society')
        user = self.request.user
        if user.is_authenticated and user.role == 'admin' and self.request.query_params.get('mine') == 'true':
            return qs.filter(society__administrator=user)
        return qs

    def perform_create(self, serializer):
        society = serializer.validated_data['society']
        if self.request.user.role != 'admin' or society.administrator != self.request.user:
            raise PermissionDenied('You can only add venues for your assigned society.')
        serializer.save()

    def perform_update(self, serializer):
        if self.request.user.role != 'admin' or serializer.instance.society.administrator != self.request.user:
            raise PermissionDenied('You can only modify venues for your assigned society.')
        serializer.save()

    def perform_destroy(self, instance):
        if self.request.user.role != 'admin' or instance.society.administrator != self.request.user:
            raise PermissionDenied('You can only delete venues for your assigned society.')
        instance.delete()
