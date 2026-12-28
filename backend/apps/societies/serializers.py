from rest_framework import serializers
from .models import Society


class SocietySerializer(serializers.ModelSerializer):
    administrator_name = serializers.CharField(source='administrator.full_name', read_only=True)
    venue_names = serializers.SerializerMethodField()

    class Meta:
        model = Society
        fields = (
            'id',
            'name',
            'address',
            'neighborhood',
            'city',
            'latitude',
            'longitude',
            'description',
            'administrator',
            'administrator_name',
            'total_residents',
            'verification_status',
            'subscription_tier',
            'subscription_status',
            'venue_names',
            'created_at',
        )
        read_only_fields = ('id', 'administrator', 'verification_status', 'subscription_status', 'created_at')

    def get_venue_names(self, obj) -> list[str]:
        return list(obj.venues.values_list('name', flat=True))
