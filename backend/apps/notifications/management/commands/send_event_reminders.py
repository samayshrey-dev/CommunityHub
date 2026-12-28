from django.core.management.base import BaseCommand
from apps.notifications.services import dispatch_upcoming_event_reminders


class Command(BaseCommand):
    help = 'Dispatches deduplicated reminder notifications for upcoming workshops.'

    def add_arguments(self, parser):
        parser.add_argument('--hours', type=int, default=48, help='Hours lookahead window (default 48)')

    def handle(self, *args, **options):
        sent = dispatch_upcoming_event_reminders(hours_ahead=options['hours'])
        self.stdout.write(self.style.SUCCESS(f'Dispatched {sent} reminder notification(s).'))
