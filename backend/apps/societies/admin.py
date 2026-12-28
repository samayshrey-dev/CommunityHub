from django.contrib import admin
from .models import Society


@admin.register(Society)
class SocietyAdmin(admin.ModelAdmin):
    list_display = ('name', 'neighborhood', 'city', 'administrator', 'total_residents', 'verification_status')
    list_filter = ('city', 'verification_status')
    search_fields = ('name', 'neighborhood', 'address')
