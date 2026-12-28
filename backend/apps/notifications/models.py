from django.conf import settings
from django.db import models


class Notification(models.Model):
    TYPE_CHOICES = (
        ('registration', 'Registration'),
        ('approval', 'Approval'),
        ('cancellation', 'Cancellation'),
        ('schedule', 'Schedule Change'),
        ('reminder', 'Reminder'),
        ('request', 'New Request'),
        ('milestone', 'Milestone'),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications',
    )
    title = models.CharField(max_length=160)
    message = models.TextField()
    notification_type = models.CharField(
        max_length=24,
        choices=TYPE_CHOICES,
        default='registration',
        db_index=True,
    )
    is_read = models.BooleanField(default=False, db_index=True)
    dedup_key = models.CharField(max_length=140, blank=True, db_index=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read', '-created_at']),
            models.Index(fields=['user', 'dedup_key']),
        ]

    def __str__(self):
        return f'{self.user.email}: {self.title}'
