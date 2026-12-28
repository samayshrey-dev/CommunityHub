from rest_framework import serializers
from .models import Venue


class VenueSerializer(serializers.ModelSerializer):
    society_name = serializers.CharField(source='society.name', read_only=True)

    class Meta:
        model = Venue
        fields = (
            'id',
            'society',
            'society_name',
            'name',
            'capacity',
            'facilities',
            'availability_status',
            'utilization_pct',
            'next_available',
            'created_at',
        )
        read_only_fields = ('id', 'created_at')
