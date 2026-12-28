from datetime import date, time, timedelta
from django.core.management import call_command
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import EmailVerificationToken, PasswordResetToken, User
from apps.events.models import Event
from apps.notifications.models import Notification
from apps.providers.models import SkillProvider
from apps.registrations.models import Registration
from apps.societies.models import Society
from apps.venues.models import Venue


class CommunityEventHubAPITests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            email='admin1@test.local',
            full_name='Admin One',
            password='StrongPassword123!',
            role='admin',
            is_email_verified=True,
            account_status='active',
        )
        self.other_admin = User.objects.create_user(
            email='admin2@test.local',
            full_name='Admin Two',
            password='StrongPassword123!',
            role='admin',
            is_email_verified=True,
            account_status='active',
        )
        self.provider_user = User.objects.create_user(
            email='provider@test.local',
            full_name='Anya Maker',
            password='StrongPassword123!',
            role='provider',
            is_email_verified=True,
            account_status='active',
        )
        self.provider_profile = SkillProvider.objects.create(
            user=self.provider_user,
            professional_title='Ceramicist',
            expertise='Ceramics',
        )
        self.resident_user = User.objects.create_user(
            email='resident1@test.local',
            full_name='Isha Resident',
            password='StrongPassword123!',
            role='resident',
            preferred_categories=['Craft & Ceramics'],
            is_email_verified=True,
            account_status='active',
        )
        self.resident_two = User.objects.create_user(
            email='resident2@test.local',
            full_name='Kabir Resident',
            password='StrongPassword123!',
            role='resident',
            is_email_verified=True,
            account_status='active',
        )

        self.society = Society.objects.create(
            name='Veranda Test',
            address='100 Ft Rd',
            neighborhood='Indiranagar',
            city='Bengaluru',
            latitude=12.9784,
            longitude=77.6408,
            administrator=self.admin_user,
            total_residents=300,
            verification_status='verified',
        )
        self.venue = Venue.objects.create(
            society=self.society,
            name='Glass Pavilion',
            capacity=20,
            facilities=['Power', 'Tables'],
            availability_status='active',
        )

    def _auth_as(self, user):
        self.client.force_authenticate(user=user)

    def test_signup_verify_email_login_password_reset_and_logout(self):
        # Signup
        resp = self.client.post(
            '/api/v1/accounts/signup/',
            {
                'full_name': 'New Provider',
                'email': 'newprov@test.local',
                'password': 'SecurePassword99!',
                'role': 'provider',
                'professional_title': 'Botanist',
                'expertise': 'Terrariums',
            },
            format='json',
        )
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertIn('access', resp.data)
        self.assertTrue(SkillProvider.objects.filter(user__email='newprov@test.local').exists())

        # Verify email with invalid token fails
        bad_verify = self.client.post('/api/v1/accounts/verify-email/', {'token': 'bad-token'}, format='json')
        self.assertEqual(bad_verify.status_code, status.HTTP_400_BAD_REQUEST)

        # Verify email with valid token succeeds
        token_obj = EmailVerificationToken.objects.get(user__email='newprov@test.local')
        good_verify = self.client.post('/api/v1/accounts/verify-email/', {'token': token_obj.token}, format='json')
        self.assertEqual(good_verify.status_code, status.HTTP_200_OK)
        self.assertTrue(good_verify.data['user']['is_email_verified'])

        # Invalid login rejected
        bad_login = self.client.post(
            '/api/v1/accounts/login/',
            {'email': 'newprov@test.local', 'password': 'WrongPassword1!'},
            format='json',
        )
        self.assertEqual(bad_login.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid login returns access + refresh
        login_resp = self.client.post(
            '/api/v1/accounts/login/',
            {'email': 'newprov@test.local', 'password': 'SecurePassword99!'},
            format='json',
        )
        self.assertEqual(login_resp.status_code, status.HTTP_200_OK)
        refresh_token = login_resp.data['refresh']
        access_token = login_resp.data['access']

        # Forgot & reset password
        self.client.post('/api/v1/accounts/forgot-password/', {'email': 'newprov@test.local'}, format='json')
        reset_obj = PasswordResetToken.objects.get(user__email='newprov@test.local')
        reset_resp = self.client.post(
            '/api/v1/accounts/reset-password/',
            {'token': reset_obj.token, 'new_password': 'UpdatedPassword88!'},
            format='json',
        )
        self.assertEqual(reset_resp.status_code, status.HTTP_200_OK)

        # Reusing reset token fails
        reuse_resp = self.client.post(
            '/api/v1/accounts/reset-password/',
            {'token': reset_obj.token, 'new_password': 'AnotherPassword88!'},
            format='json',
        )
        self.assertEqual(reuse_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Logout blacklists refresh token
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access_token}')
        logout_resp = self.client.post('/api/v1/accounts/logout/', {'refresh': refresh_token}, format='json')
        self.assertEqual(logout_resp.status_code, status.HTTP_200_OK)

        refresh_again = self.client.post('/api/v1/accounts/token/refresh/', {'refresh': refresh_token}, format='json')
        self.assertEqual(refresh_again.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_rbac_event_creation_and_approval_workflow(self):
        # Resident cannot create event
        self._auth_as(self.resident_user)
        res_create = self.client.post(
            '/api/v1/events/',
            {
                'title': 'Unauthorized Event',
                'description': 'Residents should not create events.',
                'category': 'Craft & Ceramics',
                'society': self.society.id,
                'venue': self.venue.id,
                'event_date': str(date.today() + timedelta(days=3)),
                'start_time': '18:00:00',
                'end_time': '20:00:00',
                'max_participants': 10,
                'price': '500.00',
            },
            format='json',
        )
        self.assertEqual(res_create.status_code, status.HTTP_403_FORBIDDEN)

        # Provider creates pending event -> notifies society admin
        self._auth_as(self.provider_user)
        prov_create = self.client.post(
            '/api/v1/events/',
            {
                'title': 'Stoneware Night',
                'description': 'Guided ceramic throwing session.',
                'category': 'Craft & Ceramics',
                'society': self.society.id,
                'venue': self.venue.id,
                'event_date': str(date.today() + timedelta(days=3)),
                'start_time': '18:00:00',
                'end_time': '20:00:00',
                'max_participants': 10,
                'price': '900.00',
            },
            format='json',
        )
        self.assertEqual(prov_create.status_code, status.HTTP_201_CREATED)
        event_id = prov_create.data['id']
        self.assertEqual(prov_create.data['approval_status'], 'pending')
        self.assertTrue(Notification.objects.filter(user=self.admin_user, notification_type='request').exists())

        # Unassigned admin cannot see or approve another society's pending event
        self._auth_as(self.other_admin)
        wrong_admin_decision = self.client.post(
            f'/api/v1/events/{event_id}/review-decision/',
            {'action': 'approve'},
            format='json',
        )
        self.assertIn(
            wrong_admin_decision.status_code,
            (status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND),
        )

        # Assigned admin approves -> notifies provider
        self._auth_as(self.admin_user)
        approve_resp = self.client.post(
            f'/api/v1/events/{event_id}/review-decision/',
            {'action': 'approve', 'feedback': 'Pavilion reserved.'},
            format='json',
        )
        self.assertEqual(approve_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(approve_resp.data['approval_status'], 'approved')
        self.assertTrue(
            Notification.objects.filter(user=self.provider_user, notification_type='approval').exists()
        )

        # Unassigned admin gets 403 on visible approved event owned by another society
        self._auth_as(self.other_admin)
        wrong_admin_cancel = self.client.post(
            f'/api/v1/events/{event_id}/review-decision/',
            {'action': 'cancel'},
            format='json',
        )
        self.assertEqual(wrong_admin_cancel.status_code, status.HTTP_403_FORBIDDEN)

    def test_registration_duplicate_and_capacity_constraints(self):
        event = Event.objects.create(
            title='Micro Terrarium Lab',
            description='Limited seat ecological workshop.',
            category='Botanical & Urban',
            provider=self.provider_profile,
            society=self.society,
            venue=self.venue,
            event_date=date.today() + timedelta(days=4),
            start_time=time(17, 0),
            end_time=time(19, 0),
            max_participants=1,
            allow_waitlist=False,
            price=800,
            approval_status='approved',
        )
        pending_event = Event.objects.create(
            title='Pending Event',
            description='Should reject registration.',
            category='Visual Arts',
            provider=self.provider_profile,
            society=self.society,
            venue=self.venue,
            event_date=date.today() + timedelta(days=5),
            start_time=time(17, 0),
            end_time=time(19, 0),
            max_participants=10,
            price=400,
            approval_status='pending',
        )

        # Pending event registration fails
        self._auth_as(self.resident_user)
        pending_reg = self.client.post('/api/v1/registrations/', {'event': pending_event.id}, format='json')
        self.assertEqual(pending_reg.status_code, status.HTTP_400_BAD_REQUEST)

        # First resident registers successfully
        reg1 = self.client.post(
            '/api/v1/registrations/',
            {'event': event.id, 'apartment_unit': 'B-402'},
            format='json',
        )
        self.assertEqual(reg1.status_code, status.HTTP_201_CREATED)
        event.refresh_from_db()
        self.assertEqual(event.current_registrations, 1)

        # Duplicate registration rejected
        dup_reg = self.client.post('/api/v1/registrations/', {'event': event.id}, format='json')
        self.assertEqual(dup_reg.status_code, status.HTTP_400_BAD_REQUEST)

        # Second resident blocked by full capacity
        self._auth_as(self.resident_two)
        full_reg = self.client.post('/api/v1/registrations/', {'event': event.id}, format='json')
        self.assertEqual(full_reg.status_code, status.HTTP_400_BAD_REQUEST)

        # Resident one cannot cancel resident two (not applicable) & resident two cannot access resident one's registration
        reg1_id = reg1.data['id']
        forbidden_get = self.client.get(f'/api/v1/registrations/{reg1_id}/')
        self.assertEqual(forbidden_get.status_code, status.HTTP_404_NOT_FOUND)

        # Resident one cancels -> frees capacity -> resident two can register
        self._auth_as(self.resident_user)
        cancel_resp = self.client.post(f'/api/v1/registrations/{reg1_id}/cancel/')
        self.assertEqual(cancel_resp.status_code, status.HTTP_200_OK)
        event.refresh_from_db()
        self.assertEqual(event.current_registrations, 0)

        self._auth_as(self.resident_two)
        reg2 = self.client.post('/api/v1/registrations/', {'event': event.id}, format='json')
        self.assertEqual(reg2.status_code, status.HTTP_201_CREATED)

    def test_reviews_recommendations_and_analytics_permissions(self):
        completed_ev = Event.objects.create(
            title='Completed Indigo Salon',
            description='Completed craft workshop.',
            category='Craft & Ceramics',
            provider=self.provider_profile,
            society=self.society,
            venue=self.venue,
            event_date=date.today() - timedelta(days=2),
            start_time=time(17, 0),
            end_time=time(19, 0),
            max_participants=10,
            price=850,
            approval_status='completed',
        )
        upcoming_ev = Event.objects.create(
            title='Upcoming Clay Lab',
            description='Matches resident preference.',
            category='Craft & Ceramics',
            provider=self.provider_profile,
            society=self.society,
            venue=self.venue,
            event_date=date.today() + timedelta(days=2),
            start_time=time(18, 0),
            end_time=time(20, 0),
            max_participants=10,
            price=950,
            approval_status='approved',
        )
        Registration.objects.create(
            event=completed_ev,
            resident=self.resident_user,
            registration_status='confirmed',
            attendance_status='attended',
        )

        # Non-registered resident cannot review
        self._auth_as(self.resident_two)
        unauth_review = self.client.post(
            '/api/v1/reviews/',
            {'event': completed_ev.id, 'rating': 5, 'feedback': 'Great'},
            format='json',
        )
        self.assertEqual(unauth_review.status_code, status.HTTP_403_FORBIDDEN)

        # Registered resident can review once
        self._auth_as(self.resident_user)
        good_review = self.client.post(
            '/api/v1/reviews/',
            {'event': completed_ev.id, 'rating': 5, 'feedback': 'Inspiring workshop!'},
            format='json',
        )
        self.assertEqual(good_review.status_code, status.HTTP_201_CREATED)

        # Recommendations return personalized event
        rec_resp = self.client.get('/api/v1/recommendations/')
        self.assertEqual(rec_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(rec_resp.data['results'][0]['id'], upcoming_ev.id)

        # Resident cannot access admin analytics
        admin_analytics_denied = self.client.get('/api/v1/analytics/admin/')
        self.assertEqual(admin_analytics_denied.status_code, status.HTTP_403_FORBIDDEN)

        # Admin can access admin analytics
        self._auth_as(self.admin_user)
        admin_analytics_ok = self.client.get('/api/v1/analytics/admin/')
        self.assertEqual(admin_analytics_ok.status_code, status.HTTP_200_OK)
        self.assertIn('approved_events_count', admin_analytics_ok.data)

    def test_seed_command_and_public_overview(self):
        call_command('seed_eventhub')
        overview = self.client.get('/api/v1/analytics/overview/')
        self.assertEqual(overview.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(overview.data['partnered_societies'], 4)
        events_resp = self.client.get('/api/v1/events/')
        self.assertEqual(events_resp.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(events_resp.data['count'], 8)
        cats_resp = self.client.get('/api/v1/events/categories/')
        self.assertEqual(cats_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(cats_resp.data), 7)

        # Resident cannot create skill category; Admin can
        self._auth_as(self.resident_user)
        denied_cat = self.client.post(
            '/api/v1/events/categories/',
            {'name': 'Blocked Category'},
            format='json',
        )
        self.assertEqual(denied_cat.status_code, status.HTTP_403_FORBIDDEN)

        self._auth_as(self.admin_user)
        allowed_cat = self.client.post(
            '/api/v1/events/categories/',
            {'name': 'Photography & Film', 'icon_name': 'Sparkles'},
            format='json',
        )
        self.assertEqual(allowed_cat.status_code, status.HTTP_201_CREATED)

    def test_waitlist_enrollment_receipt_and_auto_promotion(self):
        event = Event.objects.create(
            title='Wheel-Throwing Masterclass',
            description='Intensive clay wheel clinic.',
            category='Craft & Ceramics',
            provider=self.provider_profile,
            society=self.society,
            venue=self.venue,
            event_date=date.today() + timedelta(days=5),
            start_time=time(18, 0),
            end_time=time(20, 0),
            max_participants=1,
            allow_waitlist=True,
            cancellation_deadline_hours=24,
            price=1000,
            approval_status='approved',
        )

        # Resident 1 gets confirmed seat + receipt (12% default commission)
        self._auth_as(self.resident_user)
        r1 = self.client.post(
            '/api/v1/registrations/',
            {'event': event.id, 'apartment_unit': 'A-101'},
            format='json',
        )
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r1.data['registration_status'], 'confirmed')
        self.assertEqual(float(r1.data['receipt']['platform_fee']), 120.0)
        self.assertEqual(float(r1.data['receipt']['provider_net_amount']), 880.0)

        # Resident 2 joins waitlist (#1)
        self._auth_as(self.resident_two)
        r2 = self.client.post(
            '/api/v1/registrations/',
            {'event': event.id, 'apartment_unit': 'B-202'},
            format='json',
        )
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r2.data['registration_status'], 'waitlisted')
        self.assertEqual(r2.data['waitlist_position'], 1)
        self.assertEqual(r2.data['payment_status'], 'not_required')

        # Resident 1 cancels early (>24h) -> refunded & Resident 2 auto-promoted!
        self._auth_as(self.resident_user)
        c1 = self.client.post(f"/api/v1/registrations/{r1.data['id']}/cancel/")
        self.assertEqual(c1.status_code, status.HTTP_200_OK)
        self.assertEqual(c1.data['payment_status'], 'refunded')

        reg2 = Registration.objects.get(pk=r2.data['id'])
        self.assertEqual(reg2.registration_status, 'confirmed')
        self.assertIsNone(reg2.waitlist_position)
        self.assertEqual(float(reg2.amount_paid), 1000.0)
        self.assertTrue(
            Notification.objects.filter(
                user=self.resident_two, title='Waitlist Spot Confirmed!'
            ).exists()
        )

    def test_provider_subscription_commission_and_late_refund_workflow(self):
        # Provider upgrades to Studio Pro (6% commission)
        self._auth_as(self.provider_user)
        upgrade_resp = self.client.post(
            '/api/v1/providers/me/upgrade-plan/',
            {'subscription_tier': 'pro'},
            format='json',
        )
        self.assertEqual(upgrade_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(upgrade_resp.data['subscription_tier'], 'pro')
        self.assertEqual(float(upgrade_resp.data['commission_rate_pct']), 6.0)

        # Create workshop happening today (<48h cancellation policy -> refund requires review)
        event = Event.objects.create(
            title='Same-Day Acoustic Jam',
            description='Same day guitar workshop.',
            category='Music & Performing Arts',
            provider=self.provider_profile,
            society=self.society,
            venue=self.venue,
            event_date=date.today() + timedelta(days=1),
            start_time=time(10, 0),
            end_time=time(12, 0),
            max_participants=8,
            cancellation_deadline_hours=48,
            price=500,
            approval_status='approved',
        )

        self._auth_as(self.resident_user)
        reg = self.client.post('/api/v1/registrations/', {'event': event.id}, format='json')
        self.assertEqual(reg.status_code, status.HTTP_201_CREATED)
        self.assertEqual(float(reg.data['receipt']['commission_rate_pct']), 6.0)
        self.assertEqual(float(reg.data['receipt']['platform_fee']), 30.0)

        # Late cancel -> pending refund request
        cancel_resp = self.client.post(f"/api/v1/registrations/{reg.data['id']}/cancel/")
        self.assertEqual(cancel_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_resp.data['payment_status'], 'refund_pending')
        refund_id = cancel_resp.data['refund_request']['id']

        # Other resident cannot decide refund (IDOR protection)
        self._auth_as(self.resident_two)
        idor_refund = self.client.post(
            f'/api/v1/registrations/refunds/{refund_id}/decide/',
            {'decision': 'approved'},
            format='json',
        )
        self.assertIn(idor_refund.status_code, (status.HTTP_403_FORBIDDEN, status.HTTP_404_NOT_FOUND))

        # Provider approves refund
        self._auth_as(self.provider_user)
        decide_ok = self.client.post(
            f'/api/v1/registrations/refunds/{refund_id}/decide/',
            {'decision': 'approved', 'resolution_note': 'Approved goodwill refund.'},
            format='json',
        )
        self.assertEqual(decide_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(decide_ok.data['status'], 'approved')

    def test_notification_deduplication_preferences_recommendations_and_health(self):
        # Health check works cleanly without auth
        health = self.client.get('/api/health/')
        self.assertEqual(health.status_code, status.HTTP_200_OK)
        health_payload = health.json()
        self.assertEqual(health_payload['status'], 'ok')
        self.assertEqual(health_payload['database'], 'connected')

        # Opt out resident_two from reminders; keep resident_user opted in
        self.resident_two.reminder_notifications = False
        self.resident_two.save(update_fields=['reminder_notifications'])

        ev = Event.objects.create(
            title='Tomorrow Calligraphy Session',
            description='Brush pen calligraphy basics.',
            category='Art & Creativity',
            provider=self.provider_profile,
            society=self.society,
            venue=self.venue,
            event_date=date.today() + timedelta(days=1),
            start_time=time(17, 0),
            end_time=time(19, 0),
            max_participants=12,
            price=600,
            approval_status='approved',
        )
        Registration.objects.create(event=ev, resident=self.resident_user, registration_status='confirmed')
        Registration.objects.create(event=ev, resident=self.resident_two, registration_status='confirmed')

        # Trigger reminders twice -> should create 1 notification total on first run, 0 on second
        self._auth_as(self.admin_user)
        rem1 = self.client.post('/api/v1/notifications/send-reminders/', {'hours_ahead': 48}, format='json')
        self.assertEqual(rem1.status_code, status.HTTP_200_OK)
        self.assertEqual(rem1.data['reminders_dispatched'], 1)
        rem2 = self.client.post('/api/v1/notifications/send-reminders/', {'hours_ahead': 48}, format='json')
        self.assertEqual(rem2.data['reminders_dispatched'], 0)
        self.assertFalse(
            Notification.objects.filter(user=self.resident_two, notification_type='reminder').exists()
        )

        # Similar workshops, feedback telemetry & resident/provider analytics
        self._auth_as(self.resident_user)
        sim = self.client.get(f'/api/v1/recommendations/similar/?event_id={ev.id}')
        self.assertEqual(sim.status_code, status.HTTP_200_OK)
        fb = self.client.post(
            '/api/v1/recommendations/feedback/',
            {'event_id': ev.id, 'action': 'clicked', 'score': 42.5},
            format='json',
        )
        self.assertEqual(fb.status_code, status.HTTP_201_CREATED)
        metrics = self.client.get('/api/v1/recommendations/metrics/')
        self.assertEqual(metrics.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(metrics.data['clicks'], 1)
        res_analytics = self.client.get('/api/v1/analytics/resident/')
        self.assertEqual(res_analytics.status_code, status.HTTP_200_OK)
        self.assertIn('total_learning_hours', res_analytics.data)

        self._auth_as(self.provider_user)
        prov_analytics = self.client.get('/api/v1/analytics/provider/')
        self.assertEqual(prov_analytics.status_code, status.HTTP_200_OK)
        self.assertIn('net_payout', prov_analytics.data)

        # Complete E2E Role Journey: Admin completes event -> Resident reviews it
        self._auth_as(self.admin_user)
        plan_resp = self.client.post(
            f'/api/v1/societies/{self.society.id}/upgrade-plan/',
            {'subscription_tier': 'enterprise'},
            format='json',
        )
        self.assertEqual(plan_resp.status_code, status.HTTP_200_OK)
        comp = self.client.post(
            f'/api/v1/events/{ev.id}/review-decision/',
            {'action': 'complete'},
            format='json',
        )
        self.assertEqual(comp.status_code, status.HTTP_200_OK)
        self._auth_as(self.resident_user)
        rev = self.client.post(
            '/api/v1/reviews/',
            {'event': ev.id, 'rating': 5, 'feedback': 'Wonderful E2E verified session.'},
            format='json',
        )
        self.assertEqual(rev.status_code, status.HTTP_201_CREATED)
