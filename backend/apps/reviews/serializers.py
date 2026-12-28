from rest_framework import serializers
from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    resident_name = serializers.CharField(source='resident.full_name', read_only=True)
    event_title = serializers.CharField(source='event.title', read_only=True)

    class Meta:
        model = Review
        fields = (
            'id',
            'event',
            'event_title',
            'resident',
            'resident_name',
            'rating',
            'feedback',
            'created_at',
        )
        read_only_fields = ('id', 'resident', 'created_at')
