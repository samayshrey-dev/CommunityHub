from django.conf import settings
from django.db import models


class Society(models.Model):
    VERIFICATION_CHOICES = (
        ('pending', 'Pending'),
        ('verified', 'Verified'),
        ('rejected', 'Rejected'),
    )
    SUBSCRIPTION_TIER_CHOICES = (
        ('community', 'Community Free'),
        ('plus', 'Township Plus'),
        ('enterprise', 'Enterprise Campus'),
    )

    name = models.CharField(max_length=160, unique=True)
    address = models.CharField(max_length=255)
    neighborhood = models.CharField(max_length=120, db_index=True)
    city = models.CharField(max_length=100, default='Bengaluru', db_index=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    description = models.TextField(blank=True)
    administrator = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='managed_societies',
        limit_choices_to={'role': 'admin'},
    )
    total_residents = models.PositiveIntegerField(default=0)
    verification_status = models.CharField(
        max_length=20,
        choices=VERIFICATION_CHOICES,
        default='verified',
        db_index=True,
    )
    subscription_tier = models.CharField(
        max_length=20,
        choices=SUBSCRIPTION_TIER_CHOICES,
        default='community',
    )
    subscription_status = models.CharField(max_length=20, default='active')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = 'Societies'
        ordering = ['name']
        indexes = [
            models.Index(fields=['city', 'verification_status']),
            models.Index(fields=['administrator']),
        ]

    def __str__(self):
        return f'{self.name} ({self.neighborhood})'
