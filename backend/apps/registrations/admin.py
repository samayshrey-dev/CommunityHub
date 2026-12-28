from django.contrib import admin
from .models import (
    BookingReceipt,
    PlatformCommissionConfig,
    RefundRequest,
    Registration,
)

admin.site.register(Registration)
admin.site.register(BookingReceipt)
admin.site.register(RefundRequest)
admin.site.register(PlatformCommissionConfig)
