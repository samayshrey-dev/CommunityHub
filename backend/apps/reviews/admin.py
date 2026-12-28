from django.contrib import admin
from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('event', 'resident', 'rating', 'created_at')
    list_filter = ('rating',)
    search_fields = ('event__title', 'resident__email', 'feedback')
