from django.conf import settings
from django.db import models
from config.validators import validate_uploaded_image


class SkillProvider(models.Model):
    VERIFICATION_CHOICES = (
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('suspended', 'Suspended'),
    )

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='provider_profile',
    )
    handle = models.CharField(max_length=64, unique=True, blank=True)
    professional_title = models.CharField(max_length=140)
    profile_photo = models.ImageField(
        upload_to='providers/',
        blank=True,
        null=True,
        validators=[validate_uploaded_image],
    )
    profile_photo_url = models.CharField(max_length=400, blank=True)
    skills = models.JSONField(default=list, blank=True)
    expertise = models.CharField(max_length=180)
    experience_years = models.PositiveSmallIntegerField(default=1)
    description = models.TextField(blank=True)
    qualifications = models.JSONField(default=list, blank=True)
    certifications = models.JSONField(default=list, blank=True)
    portfolio_items = models.JSONField(default=list, blank=True)
    teaching_levels = models.JSONField(default=list, blank=True)
    languages_spoken = models.JSONField(default=list, blank=True)
    preferred_locations = models.JSONField(default=list, blank=True)
    available_schedules = models.JSONField(default=list, blank=True)
    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_CHOICES,
        default='verified',
        db_index=True,
    )
    SUBSCRIPTION_TIER_CHOICES = (
        ('starter', 'Starter'),
        ('growth', 'Growth'),
        ('pro', 'Studio Pro'),
    )
    SUBSCRIPTION_STATUS_CHOICES = (
        ('active', 'Active'),
        ('trialing', 'Trialing'),
        ('past_due', 'Past Due'),
    )
    subscription_tier = models.CharField(
        max_length=20,
        choices=SUBSCRIPTION_TIER_CHOICES,
        default='starter',
    )
    subscription_status = models.CharField(
        max_length=20,
        choices=SUBSCRIPTION_STATUS_CHOICES,
        default='active',
    )
    subscription_renews_at = models.DateField(null=True, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=5.00)
    sessions_hosted = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    @property
    def commission_rate_pct(self) -> float:
        return {'starter': 12.0, 'growth': 8.0, 'pro': 6.0}.get(self.subscription_tier, 12.0)

    class Meta:
        ordering = ['-rating', '-sessions_hosted']

    def save(self, *args, **kwargs):
        if not self.handle:
            base = self.user.full_name.lower().replace(' ', '.')
            self.handle = f'@{base[:28]}'
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.user.full_name} — {self.professional_title}'


class ProviderSkill(models.Model):
    LEVEL_CHOICES = (
        ('beginner', 'Beginner'),
        ('intermediate', 'Intermediate'),
        ('advanced', 'Advanced'),
        ('all_levels', 'All Levels'),
    )

    provider = models.ForeignKey(
        SkillProvider,
        on_delete=models.CASCADE,
        related_name='provider_skills',
    )
    skill = models.ForeignKey(
        'events.Skill',
        on_delete=models.CASCADE,
        related_name='skill_providers',
    )
    teaching_level = models.CharField(max_length=20, choices=LEVEL_CHOICES, default='all_levels')
    years_experience = models.PositiveSmallIntegerField(default=1)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=['provider', 'skill'], name='unique_provider_skill')
        ]

    def __str__(self):
        return f'{self.provider.user.full_name} -> {self.skill.name}'


class ProviderAvailability(models.Model):
    DAY_CHOICES = (
        ('Monday', 'Monday'),
        ('Tuesday', 'Tuesday'),
        ('Wednesday', 'Wednesday'),
        ('Thursday', 'Thursday'),
        ('Friday', 'Friday'),
        ('Saturday', 'Saturday'),
        ('Sunday', 'Sunday'),
    )

    provider = models.ForeignKey(
        SkillProvider,
        on_delete=models.CASCADE,
        related_name='availability_slots',
    )
    day_of_week = models.CharField(max_length=16, choices=DAY_CHOICES)
    start_time = models.TimeField()
    end_time = models.TimeField()
    preferred_society = models.ForeignKey(
        'societies.Society',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='preferred_by_providers',
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['day_of_week', 'start_time']

    def __str__(self):
        return f'{self.provider.user.full_name}: {self.day_of_week} {self.start_time}'
