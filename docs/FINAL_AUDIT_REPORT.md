# Community EventHub — Final Product & Security Audit Report

## 1. Executive Summary

Community EventHub has been transformed into a full-stack community skill-learning marketplace built with **React 18 + TypeScript + Vite + Tailwind CSS v4** (`src/`) and **Django 5.1 + Django REST Framework + SimpleJWT + drf-spectacular** (`backend/`).

This audit reflects verified state across Phases 1–10 as of final build and test execution.

---

## 2. Implemented Capabilities Across Phases

### Phase 1 & 2 — Product Experience & Advanced Marketplace
- **Visual Identity & Typography**: Preserved White (`#FFFFFF`), Lavender (`#F8F6FC`, `#F1ECFF`), and Purple (`#7047EB`, `#45218F`) palette with **Plus Jakarta Sans** (`400–700`) across landing storytelling, marketplace discovery, event detail pages, authentication split-screens, and all three dashboards (`ResidentDashboard`, `ProviderDashboard`, `AdminDashboard`).
- **Event Waitlists & Atomic Promotion** (`backend/apps/registrations/models.py`, `backend/apps/registrations/views.py`):
  - `Event.allow_waitlist` and `Registration.waitlist_position` support ordered waitlisting when a workshop reaches `max_participants`.
  - Cancellation runs inside `@transaction.atomic` with `Event.objects.select_for_update()`: releasing a confirmed seat automatically promotes the #1 waitlisted resident, issues their `BookingReceipt`, re-sequences remaining waitlist positions, and dispatches confirmation notifications.
- **Cancellation Policy & Refund Workflow**:
  - `Event.cancellation_deadline_hours` (default `24h`) determines automatic policy eligibility upon cancellation.
  - Early paid cancellations automatically issue `payment_status='refunded'` and mark `BookingReceipt.status='refunded'`; late cancellations create a pending `RefundRequest` (`policy_eligible=False`) reviewable by the provider or society administrator via `/api/v1/registrations/refunds/{id}/decide/`.
- **Waitlist & Receipt UI**: `EventModal.tsx`, `EventDetailPage.tsx`, and `ResidentDashboard.tsx` expose Join Waitlist actions, waitlist queue badges, cancellation windows, `.ics` calendar export, and issued booking receipt details.

### Phase 3 — Business Foundation, Receipts & Subscriptions
- **Commission & Receipts Ledger** (`PlatformCommissionConfig`, `BookingReceipt`, `RefundRequest` in `backend/apps/registrations/models.py`):
  - Server-calculated gross amount, tier-based commission rate (`12%` Starter, `8%` Growth, `6%` Studio Pro), `platform_fee`, and `provider_net_amount`.
  - No raw card numbers, CVVs, or expiry data are collected or stored (`PCI-Free` gateway token/reference fields only).
- **Subscription Tiers**:
  - Providers manage plans via `POST /api/v1/providers/me/upgrade-plan/` (`starter`, `growth`, `pro`).
  - Society administrators manage campus tiers via `POST /api/v1/societies/{id}/upgrade-plan/` (`community`, `plus`, `enterprise`) and platform commission rules via `/api/v1/registrations/commission-config/`.

### Phase 4 — Transparent Multi-Signal Recommendations & Evaluation
- **Deterministic Explainable Scorer** (`backend/apps/recommendations/engine.py` — `RecommendationEngine`):
  - Explicitly documented and labeled (`Transparent Multi-Signal Scorer v2`), never misrepresented as ML/black-box inference.
  - Combines declared category interests, prior registrations, skill track continuity, progressive next-level skill matching (`beginner` -> `intermediate` -> `advanced`), society proximity, fill momentum, and schedule proximity, outputting human-readable `match_reasons`.
  - Added `GET /api/v1/recommendations/similar/?event_id=...`, progression `learning_paths`, `POST /api/v1/recommendations/feedback/`, and `GET /api/v1/recommendations/metrics/` (`RecommendationImpression` tracking CTR and conversions).

### Phase 5 — Security Review & Hardening
Verified in codebase & automated tests:
- **Authentication & Token Handling**: SimpleJWT access (`30m`) + rotating/blacklisted refresh tokens (`7d`, `BLACKLIST_AFTER_ROTATION=True`), scoped auth rate throttling (`15/min` on signup/login/verify/forgot/reset endpoints), strong password validators (`min_length=8`), email verification and single-use time-limited password reset tokens.
- **RBAC & Object-Level Authorization**:
  - Verified IDOR guards across `RegistrationViewSet` (`receipt`, `cancel`, `request_refund`, `attendance`), `RefundRequestViewSet` (`decide` limited to event provider or assigned society admin), `EventViewSet` (`review-decision` limited to assigned society admin), `SocietyViewSet` (`upgrade-plan` limited to owning admin), and `MyProviderProfileView` / `UpgradeProviderPlanView` (`provider` role only).
- **Concurrency & Constraints**: `UniqueConstraint(fields=['event', 'resident'])` prevents duplicate registrations; `@transaction.atomic` + `select_for_update()` prevents overbooking races.
- **Secrets & Media**: All frontend assets in `public/images/` verified present; scan across `src/` found zero hardcoded secrets or keys. Image uploads constrained via `validate_uploaded_image`.

### Phase 6 — Notifications & Preferences
- Extended `User` (`backend/apps/accounts/models.py`) with `email_notifications`, `push_notifications`, and `reminder_notifications` editable via `PATCH /api/v1/accounts/me/` and surfaced in `ResidentDashboard.tsx`.
- Extended `Notification` with `dedup_key` + composite index `(user, dedup_key)`.
- Added `dispatch_upcoming_event_reminders()` (`notifications/services.py`), `POST /api/v1/notifications/send-reminders/`, and Django management command `python manage.py send_event_reminders`. Respects user opt-outs and prevents duplicate alerts. Firebase Cloud Messaging hook (`dispatch_fcm_push`) remains configurable via `FCM_ENABLED` & `FCM_SERVER_KEY`.

### Phase 7 — Role Analytics
- **Admin** (`GET /api/v1/analytics/admin/`): `approved_events_count`, `pending_approvals_count`, `total_residents_registered`, `fill_rate_pct`, `waitlist_demand_count`, `average_venue_utilization`, `gross_gmv`, `platform_commission_total`, `approval_stats`, `category_breakdown`, `weekly_series`.
- **Provider** (`GET /api/v1/analytics/provider/`): `gross_revenue`, `platform_fees`, `net_payout`, `commission_rate_pct`, `attendance_rate_pct`, `waitlisted_demand`, `workshop_performance`, `monthly_series`.
- **Resident** (`GET /api/v1/analytics/resident/`): `confirmed_total`, `upcoming_confirmed`, `waitlisted_count`, `attended_count`, `total_learning_hours`, `attendance_rate_pct`, `reviews_submitted`, `category_breakdown`.

### Phase 8 & 9 — Testing & Production Readiness
- **Health Check & Logging**: Added `/api/health/` & `/api/v1/health/` (executes `SELECT 1;`) and structured logging formatter (`DJANGO_LOG_LEVEL`) in `backend/config/settings.py`.
- **Migrations**: Generated and applied migrations cleanly across `accounts`, `events`, `notifications`, `providers`, `recommendations`, `registrations`, and `societies`.

---

## 3. Verification Results (Latest Runs After Final Edits)

| Check | Command | Result |
| :--- | :--- | :--- |
| **Django Schema & Migrations** | `makemigrations --noinput && migrate && spectacular --validate --fail-on-warn` (WSL, SQLite test mode) | **Passed (exit 0)** — 0 schema warnings, 0 errors |
| **Backend API & E2E Tests** | `DJANGO_TEST_SQLITE=1 python manage.py test tests -v 2` | **8 / 8 Passed** (`10.934s`, 0 failures, 0 skipped) |
| **Frontend Production Build** | `npm run build` (`tsc -b && vite build`) | **Passed (exit 0)** — `2,411` modules transformed |
| **Frontend Automated Tests** | `npm test` (`node scripts/run-frontend-tests.mjs`) | **6 / 6 Passed** (`0` failures, `0` skipped) |
| **Live API & Proxy Probes** | `http://127.0.0.1:8000/api/health/`, `/api/v1/events/categories/`, `/api/v1/events/`, `/api/v1/recommendations/similar/?event_id=1`, `http://localhost:5173/` | **`200 OK`** (`database: "connected"`, `7` categories, `9` active events, `3` similar suggestions) |

---

## 4. Known Operational Environment Notes
- **Local Database Engine**: On this development host, Docker Desktop daemon and a local native PostgreSQL server were not running, so live verification and automated tests ran via WSL Python (`~/.eventhub_venv`) with `DJANGO_TEST_SQLITE=1`. Production PostgreSQL 16 configuration (`USE_POSTGRES=True`, `docker-compose.yml`, backup/restore runbook) is configured in `backend/config/settings.py` and documented in `docs/SETUP_AND_DEPLOYMENT.md`, and should be smoke-tested against the target PostgreSQL instance on deployment.
- **External Email / Push Providers**: Email delivery defaults to Django `console.EmailBackend` and FCM push delivery is disabled (`FCM_ENABLED=False`) until production SMTP and Firebase server keys are supplied via environment variables.
