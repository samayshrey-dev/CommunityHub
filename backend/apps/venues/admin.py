from django.contrib import admin
from .models import Venue


@admin.register(Venue)
class VenueAdmin(admin.ModelAdmin):
    list_display = ('name', 'society', 'capacity', 'availability_status', 'utilization_pct')
    list_filter = ('availability_status', 'society')
    search_fields = ('name', 'society__name')
