from django.conf import settings
from django.db import models
from apps.events.models import Event


class RecommendationImpression(models.Model):
    ACTION_CHOICES = (
        ('shown', 'Shown'),
        ('clicked', 'Clicked'),
        ('registered', 'Registered'),
        ('dismissed', 'Dismissed'),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='recommendation_impressions',
    )
    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name='recommendation_impressions',
    )
    score = models.FloatField(default=0.0)
    matched_signals = models.JSONField(default=list, blank=True)
    action = models.CharField(max_length=20, choices=ACTION_CHOICES, default='shown', db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'action']),
            models.Index(fields=['event', 'action']),
        ]

    def __str__(self):
        return f'{self.user.email} -> {self.event.title} [{self.action}]'
