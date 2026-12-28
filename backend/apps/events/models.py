from django.db import models
from django.utils.text import slugify
from config.validators import validate_uploaded_image
from apps.providers.models import SkillProvider
from apps.societies.models import Society
from apps.venues.models import Venue


class SkillCategory(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=110, unique=True, blank=True)
    icon_name = models.CharField(max_length=48, default='Sparkles')
    accent_color = models.CharField(max_length=24, default='#7047EB')
    surface_color = models.CharField(max_length=24, default='#F1ECFF')
    description = models.TextField(blank=True)
    banner_url = models.CharField(max_length=400, blank=True)
    display_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Skill Categories'
        ordering = ['display_order', 'name']

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Skill(models.Model):
    category = models.ForeignKey(
        SkillCategory,
        on_delete=models.CASCADE,
        related_name='skills',
    )
    name = models.CharField(max_length=120, db_index=True)
    slug = models.SlugField(max_length=130, blank=True)
    description = models.CharField(max_length=240, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['category__display_order', 'name']
        constraints = [
            models.UniqueConstraint(fields=['category', 'name'], name='unique_skill_per_category')
        ]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.name} ({self.category.name})'


class Event(models.Model):
    APPROVAL_CHOICES = (
        ('pending', 'Pending Approval'),
        ('approved', 'Approved'),
        ('rejected', 'Rejected'),
        ('changes_requested', 'Changes Requested'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
        ('rescheduled', 'Rescheduled'),
    )

    PROGRAM_TYPE_CHOICES = (
        ('one_time', 'One-Time Workshop'),
        ('recurring_weekly', 'Recurring Weekly Class'),
        ('multi_day', 'Multi-Day Program'),
        ('course', 'Structured Course'),
    )

    LEARNING_FORMAT_CHOICES = (
        ('group', 'Group Session'),
        ('individual', '1-on-1 / Individual Class'),
    )

    SKILL_LEVEL_CHOICES = (
        ('beginner', 'Beginner'),
        ('intermediate', 'Intermediate'),
        ('advanced', 'Advanced'),
        ('all_levels', 'All Levels'),
    )

    AGE_GROUP_CHOICES = (
        ('all_ages', 'All Ages'),
        ('kids', 'Kids (6–12)'),
        ('teens', 'Teens (13–17)'),
        ('adults', 'Adults (18+)'),
        ('seniors', 'Seniors (55+)'),
    )

    title = models.CharField(max_length=180, db_index=True)
    subtitle = models.CharField(max_length=240, blank=True)
    description = models.TextField()
    category = models.CharField(max_length=100, db_index=True)
    skill_category = models.ForeignKey(
        SkillCategory,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='events',
    )
    skill = models.ForeignKey(
        Skill,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='events',
    )
    banner_image = models.ImageField(
        upload_to='events/',
        blank=True,
        null=True,
        validators=[validate_uploaded_image],
    )
    banner_url = models.CharField(max_length=400, blank=True)
    provider = models.ForeignKey(SkillProvider, on_delete=models.CASCADE, related_name='events')
    society = models.ForeignKey(Society, on_delete=models.CASCADE, related_name='events')
    venue = models.ForeignKey(Venue, on_delete=models.PROTECT, related_name='events')
    event_date = models.DateField(db_index=True)
    start_time = models.TimeField()
    end_time = models.TimeField()
    duration_minutes = models.PositiveIntegerField(default=90)
    total_sessions = models.PositiveSmallIntegerField(default=1)
    program_type = models.CharField(
        max_length=24,
        choices=PROGRAM_TYPE_CHOICES,
        default='one_time',
        db_index=True,
    )
    learning_format = models.CharField(
        max_length=20,
        choices=LEARNING_FORMAT_CHOICES,
        default='group',
        db_index=True,
    )
    skill_level = models.CharField(
        max_length=20,
        choices=SKILL_LEVEL_CHOICES,
        default='all_levels',
        db_index=True,
    )
    age_group = models.CharField(
        max_length=20,
        choices=AGE_GROUP_CHOICES,
        default='all_ages',
    )
    max_participants = models.PositiveIntegerField(default=16)
    current_registrations = models.PositiveIntegerField(default=0)
    allow_waitlist = models.BooleanField(default=True)
    cancellation_deadline_hours = models.PositiveIntegerField(default=24)
    price = models.DecimalField(max_digits=8, decimal_places=2, default=0.00)
    approval_status = models.CharField(
        max_length=24,
        choices=APPROVAL_CHOICES,
        default='pending',
        db_index=True,
    )
    admin_feedback = models.TextField(blank=True)
    learning_objectives = models.JSONField(default=list, blank=True)
    required_materials = models.JSONField(default=list, blank=True)
    highlights = models.JSONField(default=list, blank=True)
    tags = models.JSONField(default=list, blank=True)
    is_archived = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['event_date', 'start_time']
        indexes = [
            models.Index(fields=['approval_status', 'event_date']),
            models.Index(fields=['society', 'approval_status']),
            models.Index(fields=['category', 'approval_status']),
            models.Index(fields=['skill_level', 'program_type']),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(current_registrations__lte=models.F('max_participants')),
                name='event_registrations_within_capacity',
            ),
            models.CheckConstraint(
                condition=models.Q(max_participants__gte=1),
                name='event_positive_capacity',
            ),
        ]

    def __str__(self):
        return f'{self.title} ({self.society.name})'


class LearningProgram(models.Model):
    event = models.OneToOneField(Event, on_delete=models.CASCADE, related_name='learning_program')
    recurrence_pattern = models.CharField(max_length=80, blank=True, default='Single Session')
    syllabus_summary = models.TextField(blank=True)
    certificate_included = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Program: {self.event.title}'


class ClassSession(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='class_sessions')
    session_number = models.PositiveSmallIntegerField(default=1)
    topic = models.CharField(max_length=180)
    session_date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_completed = models.BooleanField(default=False)

    class Meta:
        ordering = ['session_number', 'session_date']

    def __str__(self):
        return f'{self.event.title} — Session {self.session_number}'


class WorkshopMaterial(models.Model):
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='materials')
    name = models.CharField(max_length=140)
    provided_by_instructor = models.BooleanField(default=True)
    notes = models.CharField(max_length=200, blank=True)

    def __str__(self):
        return f'{self.name} ({self.event.title})'
