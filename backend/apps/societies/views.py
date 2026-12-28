from rest_framework import permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from .models import Society
from .serializers import SocietySerializer


class SocietyViewSet(viewsets.ModelViewSet):
    serializer_class = SocietySerializer
    search_fields = ('name', 'neighborhood', 'city', 'address')
    filterset_fields = ('city', 'neighborhood', 'verification_status')

    def get_permissions(self):
        if self.action in ('list', 'retrieve'):
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        qs = Society.objects.prefetch_related('venues').select_related('administrator')
        if user.is_authenticated and user.role == 'admin' and self.request.query_params.get('mine') == 'true':
            return qs.filter(administrator=user)
        return qs.filter(verification_status='verified')

    def perform_create(self, serializer):
        if self.request.user.role != 'admin':
            raise PermissionDenied('Only Society Administrators can register a society.')
        serializer.save(administrator=self.request.user)

    def perform_update(self, serializer):
        if serializer.instance.administrator != self.request.user:
            raise PermissionDenied('You can only manage your assigned society.')
        serializer.save()

    def perform_destroy(self, instance):
        if instance.administrator != self.request.user:
            raise PermissionDenied('You can only delete your assigned society.')
        instance.delete()

    @action(detail=True, methods=['post'], url_path='upgrade-plan')
    def upgrade_plan(self, request, pk=None):
        society = self.get_object()
        if request.user.role != 'admin' or society.administrator != request.user:
            raise PermissionDenied('Only the assigned society administrator can manage the society plan.')
        tier = request.data.get('subscription_tier')
        valid_tiers = {choice[0] for choice in Society.SUBSCRIPTION_TIER_CHOICES}
        if tier not in valid_tiers:
            raise ValidationError({'subscription_tier': f'Choose one of: {", ".join(sorted(valid_tiers))}'})
        society.subscription_tier = tier
        society.subscription_status = 'active'
        society.save(update_fields=['subscription_tier', 'subscription_status'])
        return Response(SocietySerializer(society).data, status=status.HTTP_200_OK)
