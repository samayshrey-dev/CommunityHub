from django.contrib import admin
from .models import EmailVerificationToken, PasswordResetToken, User


@admin.register(User)
class UserAdmin(admin.ModelAdmin):
    list_display = ('email', 'full_name', 'role', 'account_status', 'is_email_verified', 'created_at')
    list_filter = ('role', 'account_status', 'is_email_verified')
    search_fields = ('email', 'full_name', 'phone_number')


admin.site.register(EmailVerificationToken)
admin.site.register(PasswordResetToken)
