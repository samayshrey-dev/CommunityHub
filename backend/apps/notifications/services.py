from datetime import timedelta
import json
import logging
from urllib.request import Request, urlopen
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from .models import Notification

logger = logging.getLogger('eventhub.notifications')


def dispatch_fcm_push(user, title: str, message: str, data: dict | None = None) -> bool:
    """
    Firebase Cloud Messaging integration hook.
    Respects user push_notifications preference and sends an HTTP payload when FCM_ENABLED=True.
    """
    if not getattr(user, 'push_notifications', True):
        return False
    if not getattr(settings, 'FCM_ENABLED', False):
        return False
    server_key = getattr(settings, 'FCM_SERVER_KEY', '')
    token = getattr(user, 'fcm_token', '')
    if not server_key or not token:
        return False

    payload = json.dumps({
        'to': token,
        'notification': {'title': title, 'body': message},
        'data': data or {},
    }).encode('utf-8')
    req = Request(
        'https://fcm.googleapis.com/fcm/send',
        data=payload,
        headers={
            'Authorization': f'key={server_key}',
            'Content-Type': 'application/json',
        },
        method='POST',
    )
    try:
        with urlopen(req, timeout=4) as resp:
            return resp.status == 200
    except Exception as exc:
        logger.warning('FCM push failed for user %s: %s', user.id, exc)
        return False


def create_notification(
    user,
    title: str,
    message: str,
    notification_type: str = 'registration',
    metadata: dict | None = None,
    dedup_key: str = '',
) -> Notification | None:
    """
    Creates an in-app notification with deduplication and user-preference enforcement.
    """
    if notification_type == 'reminder' and not getattr(user, 'reminder_notifications', True):
        return None

    if dedup_key:
        existing = Notification.objects.filter(user=user, dedup_key=dedup_key).first()
        if existing:
            return existing

    notif = Notification.objects.create(
        user=user,
        title=title,
        message=message,
        notification_type=notification_type,
        dedup_key=dedup_key,
        metadata=metadata or {},
    )
    dispatch_fcm_push(user, title, message, metadata)

    if getattr(user, 'email_notifications', True) and notification_type in ('approval', 'cancellation', 'schedule', 'reminder'):
        try:
            send_mail(
                subject=f'[Community EventHub] {title}',
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )
        except Exception as exc:
            logger.warning('Email alert failed for user %s: %s', user.id, exc)

    return notif


def dispatch_upcoming_event_reminders(hours_ahead: int = 48) -> int:
    """
    Idempotently sends upcoming workshop reminder notifications to confirmed residents
    for workshops occurring between today and `hours_ahead`. Returns count created.
    """
    from apps.registrations.models import Registration

    today = timezone.localdate()
    end_date = today + timedelta(days=max(1, hours_ahead // 24))
    confirmed_regs = Registration.objects.select_related('event__venue', 'event__society', 'resident').filter(
        registration_status='confirmed',
        event__is_archived=False,
        event__approval_status__in=['approved', 'rescheduled'],
        event__event_date__gte=today,
        event__event_date__lte=end_date,
    )

    sent_count = 0
    for reg in confirmed_regs:
        key = f'reminder:{reg.event_id}:{reg.event.event_date.isoformat()}:{reg.resident_id}'
        if Notification.objects.filter(user=reg.resident, dedup_key=key).exists():
            continue
        created = create_notification(
            user=reg.resident,
            title='Upcoming Workshop Reminder',
            message=(
                f'Reminder: "{reg.event.title}" starts on {reg.event.event_date} at '
                f'{reg.event.start_time.strftime("%H:%M")} in {reg.event.venue.name} ({reg.event.society.name}).'
            ),
            notification_type='reminder',
            dedup_key=key,
            metadata={'event_id': reg.event_id, 'registration_id': reg.id},
        )
        if created:
            sent_count += 1
    return sent_count
