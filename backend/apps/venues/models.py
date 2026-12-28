from django.db import models
from apps.societies.models import Society


class Venue(models.Model):
    AVAILABILITY_CHOICES = (
        ('active', 'Active'),
        ('maintenance', 'Maintenance'),
        ('reserved', 'Reserved'),
    )

    society = models.ForeignKey(Society, on_delete=models.CASCADE, related_name='venues')
    name = models.CharField(max_length=140)
    capacity = models.PositiveIntegerField(default=20)
    facilities = models.JSONField(default=list, blank=True)
    availability_status = models.CharField(
        max_length=20,
        choices=AVAILABILITY_CHOICES,
        default='active',
        db_index=True,
    )
    utilization_pct = models.PositiveSmallIntegerField(default=65)
    next_available = models.CharField(max_length=80, default='Thu, 6:00 PM')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['society__name', 'name']
        constraints = [
            models.UniqueConstraint(fields=['society', 'name'], name='unique_venue_per_society')
        ]

    def __str__(self):
        return f'{self.name} ({self.society.name})'
