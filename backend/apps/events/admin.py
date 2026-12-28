from django.contrib import admin
from .models import ClassSession, Event, LearningProgram, Skill, SkillCategory, WorkshopMaterial


@admin.register(SkillCategory)
class SkillCategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug', 'icon_name', 'accent_color', 'display_order', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('name',)


@admin.register(Skill)
class SkillAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'is_active')
    list_filter = ('category', 'is_active')
    search_fields = ('name', 'category__name')


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = (
        'title',
        'category',
        'skill_level',
        'program_type',
        'society',
        'provider',
        'event_date',
        'current_registrations',
        'max_participants',
        'approval_status',
    )
    list_filter = ('approval_status', 'category', 'skill_level', 'program_type', 'learning_format', 'society')
    search_fields = ('title', 'description', 'society__name', 'provider__user__full_name')


admin.site.register(LearningProgram)
admin.site.register(ClassSession)
admin.site.register(WorkshopMaterial)
