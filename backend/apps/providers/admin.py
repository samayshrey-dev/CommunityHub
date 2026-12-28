from django.contrib import admin
from .models import ProviderAvailability, ProviderSkill, SkillProvider


@admin.register(SkillProvider)
class SkillProviderAdmin(admin.ModelAdmin):
    list_display = ('user', 'professional_title', 'expertise', 'experience_years', 'verification_status', 'rating')
    list_filter = ('verification_status',)
    search_fields = ('user__full_name', 'professional_title', 'expertise')


admin.site.register(ProviderSkill)
admin.site.register(ProviderAvailability)
