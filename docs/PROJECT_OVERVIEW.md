# Community EventHub — Complete Platform & Architecture Overview

## 1. What Community EventHub Is

**Community EventHub** is a full-stack community learning and event marketplace connecting **Residential Societies**, **Skill Providers (Instructors)**, and **Residents**. It turns residential clubhouses, rooftops, kitchens, makerspaces, and courtyards into curated learning spaces for creative, technical, wellness, culinary, and professional workshops—including one-time workshops, recurring weekly classes, multi-day intensives, structured courses, group sessions, and 1-on-1 coaching.

---

## 2. Technology Stack

### Frontend
- **Framework & Language**: React 18.3 + TypeScript + Vite 6
- **Styling & Typography**: Tailwind CSS v4 (`@tailwindcss/vite`), **Plus Jakarta Sans** (`400`, `500`, `600`, `700`) across the entire UI
- **Visual Theme**: White (`#FFFFFF`) and soft lavender (`#F8F6FC` / `#F1ECFF`) surfaces, primary purple (`#7047EB`), deep violet (`#45218F`), dark charcoal text (`#201A2C`), muted grey (`#777180`), and strategic dark plum contrast sections (`#201A2C`)
- **Animations & Smooth Scroll**: GSAP + ScrollTrigger (pinned storytelling, character reveals, clip-path image masks, horizontal scroll gallery, animated counters), Lenis smooth scrolling, Framer Motion (page transitions, modals, drawers, layout pills)
- **Data Visualization & Maps**: Recharts (area & bar charts) and Leaflet (interactive neighborhood & venue maps)
- **Icons & Routing**: Lucide React and React Router v7

### Backend & Database
- **Framework & Language**: Python + Django 5.1 + Django REST Framework
- **Authentication**: `djangorestframework-simplejwt` (JWT access/refresh tokens with rotation and DB blacklisting on logout)
- **Database**: PostgreSQL 16 (via `psycopg[binary]`, configured in `docker-compose.yml` and `.env.example`; supports `DJANGO_TEST_SQLITE=1` for local dev/testing without an external Postgres daemon)
- **API Docs & Filtering**: `drf-spectacular` (OpenAPI 3, Swagger UI at `/api/docs/`, ReDoc at `/api/redoc/`), `django-filter`, `django-cors-headers`, Pillow (image upload validation), WhiteNoise, Gunicorn

---

## 3. Frontend Pages, Routes & Features

### Public Storytelling & Discovery Routes
- **`/` — Cinematic Landing Page** (`src/pages/LandingPage.tsx`):
  - **Hero Section** (`HeroSection.tsx`): Oversized Plus Jakarta Sans character-animated headline (*"Your Community. Your People. Your Next Experience."*), layered studio photography, mouse parallax depth, Magnetic CTAs (`Explore Experiences`, `Become a Skill Provider`), and live next-session preview ticket.
  - **Skill Marquee Strip** (`SkillMarqueeStrip.tsx`): Infinite pause-on-hover horizontal ticker of seeded skills linking directly to filtered marketplace views.
  - **Scroll Chapter Rail** (`ScrollChapterRail.tsx`): Top scroll progress hairline + desktop right-edge chapter navigation (`Intro` → `06 Join`).
  - **01 Discover (`DiscoverStorySection.tsx`)**: GSAP ScrollTrigger pinned split-screen storytelling with scroll-scrubbed step indicator and masked clip-path image reveals.
  - **02 Network (`ConnectNetworkSection.tsx`)**: Dark contrast section (`#201A2C`) with interactive provider-to-society animated SVG bezier curves and traveling light pulses.
  - **03 Gallery (`ExperienceGallerySection.tsx`)**: Pinned horizontal scrolling gallery of approved salons linking to `/events/:id`.
  - **04 Velocity (`GrowMetricsSection.tsx`)**: Animated GSAP stat counters and live Recharts 6-month resident attendance area chart.
  - **05 Stories (`CommunityVoicesSection.tsx`)**: Resident, instructor, and society administrator testimonials.
  - **06 Join (`JoinCtaSection.tsx`)** & **Footer (`Footer.tsx`)**.
- **`/explore` — Learning Marketplace** (`src/pages/ExplorePage.tsx`):
  - Dynamic category cards and expandable sub-skill chips loaded from `/api/v1/events/categories/`.
  - Live search bar with autocomplete suggestions across skills, workshops, venues, and instructors.
  - Multi-dimensional filters: Neighborhood/Location, Date Range (`Any Date`, `This Week`, `This Month`), Price (`All`, `Free Only`, `Under ₹800`, `₹800+`), Skill Level (`Beginner`, `Intermediate`, `Advanced`), and Format (`Group Class`, `1-on-1 Individual`).
  - Featured Community Instructors strip, Popular Workshops ribbon, varied asymmetric editorial layout, and toggleable **Map & Calendar** spatial view (`SocietyMap.tsx` + `EventCalendar.tsx`).
- **`/events/:id` — Workshop / Program Detail Page** (`src/pages/EventDetailPage.tsx`):
  - Full-width cover hero, Share link copy button, Save/Bookmark toggle, full description, Learning Objectives, Required/Provided Materials, multi-session `ClassSession` curriculum schedule, Instructor profile preview card, Society & Leaflet Venue Pin map, Reviews & Rating form (for registered attendees of completed events), sticky seat enrollment form, `.ics` calendar export, and Related Workshops.
- **`/instructors/:id` — Instructor Profile Page** (`src/pages/InstructorProfilePage.tsx`):
  - Profile photograph, verified badge, rating, experience years, bio, teaching levels, languages spoken, preferred teaching locations, offered skills, qualifications & certifications, portfolio gallery, weekly availability slots, upcoming classes, and learner reviews.

### Global Interactive Features
- **Quick-Find Command Palette (`Ctrl+K` / `Cmd+K`)** (`CommandPalette.tsx`): Keyboard-navigable spotlight search across all 56 skills, live workshops, instructors, and role portals.
- **Global Navigation & Notification Drawer** (`Navbar.tsx`): Role-aware workspace link, live unread notification counter, mark-read actions, and Login / Get Started controls.
- **Quick-Book Event Modal** (`EventModal.tsx`), **Custom Desktop Cursor** (`CustomCursor.tsx`), **Magnetic Buttons** (`MagneticButton.tsx`), and **Toast Notifications** (`ToastContainer.tsx`).

### Authentication Routes (`src/pages/auth/`)
- **`/login`** (`LoginPage.tsx`): Split-screen sign-in with password visibility toggle, seeded demo quick-fill buttons, and automatic role-based dashboard redirection.
- **`/signup`** (`SignupPage.tsx`): Account registration supporting 3 roles (`Resident`, `Skill Provider`, `Society Admin`), dynamic role-specific fields, and automatic `SkillProvider` creation for providers.
- **`/verify-email`** (`VerifyEmailPage.tsx`): Token-based email verification (supports URL `?token=...` or manual entry).
- **`/forgot-password`** (`ForgotPasswordPage.tsx`) & **`/reset-password`** (`ResetPasswordPage.tsx`): Time-limited password reset flow (30-minute token expiry, single-use invalidation).

### Protected Role-Based Dashboards (`src/components/auth/ProtectedRoute.tsx`)
1. **`/dashboard/resident` — Resident Sanctuary** (`ResidentDashboard.tsx`):
   - Snapshot stats (Upcoming Passes, Saved Salons, Completed, Interests).
   - Persistent **Learning Interests & Preferred Skill Level** manager synced to `PATCH /api/v1/accounts/me/`, automatically refreshing personalized AI recommendations.
   - **For You**: Transparent multi-signal workshop recommendations (`match_reasons`, CTR metric display) + progression `learning_paths` + chronological Upcoming & Waitlisted Pass Timeline.
   - **Upcoming Passes**: Pass cards (`CONFIRMED PASS` or `WAITLIST #X`), issued **Booking Receipt** numbers, **Show QR Pass** (`DigitalPassModal.tsx`), **`.ics` Calendar Export**, and policy-aware registration cancellation (auto-refunds within cancellation window).
   - **Nearby Map**: Embedded Leaflet map + interactive schedule calendar.
   - **Saved** & **History & Reviews**: Learning progression tracks, notification channel preferences (`email_notifications`, `push_notifications`, `reminder_notifications`), completed workshop history, and inline star rating & feedback submission.
2. **`/dashboard/provider` — Instructor & Creator Studio** (`ProviderDashboard.tsx`):
   - 6-metric studio KPI ribbon (Events Organised, Upcoming Classes, Total Bookings, Completed, Avg Rating, Est. Revenue) plus financial ledger (Gross Bookings, Platform Fee %, Net Payout, Attendance Rate %, Waitlisted Demand).
   - **4-Step Workshop/Class Creation Wizard** with live marketplace card preview: supports dynamic Category & Skill selection, Program Type (`one_time`, `recurring_weekly`, `multi_day`, `course`), Format (`group`, `individual`), Skill Level, Age Group, multi-session counts, Free (`₹0`) or paid pricing, Learning Objectives, and Required Materials.
   - **Submissions**: Visual 4-stage Approval Status Timeline (`Submitted` → `Society Review` → `Approved` → `Completed`) with admin feedback display.
   - **Participants**: Searchable roster table with 1-click `Attended` / `Absent` marking and **Export CSV**.
   - **Profile & Performance**: Recharts monthly bookings/revenue chart, **Practitioner Subscription Plan** selector (`Starter 12%`, `Growth 8%`, `Studio Pro 6%`), **Refund Requests Queue** (`Approve` / `Decline`), **Send 48h Reminders** trigger, full instructor credentials editor, weekly teaching availability slot manager, and learner reviews feed.
3. **`/dashboard/admin` — Society Operations Console** (`AdminDashboard.tsx`):
   - 6-metric governance KPI ribbon (Total Events, Pending Approvals, Skill Providers, Registered Residents, Upcoming Salons, Venue Utilization) plus Commerce & Policy summary (Gross GMV, Platform Commission, Waitlist Demand, Society Subscription Tier `community|plus|enterprise`, Commission Policy toggle, Pending Refund Requests inbox, and **Dispatch 48h Reminders** button).
   - **Operations Overview**: Toggleable Recharts Weekly Attendance vs. Category Distribution charts, recent governance activity feed, weekly calendar, and venue availability matrix.
   - **Approval Inbox**: Split-screen pending request queue + detailed Request Inspector with admin feedback notes and one-click `Approve & Publish`, `Request Revisions`, or `Reject`.
   - **Events Directory**: Searchable/filterable table with `Mark Completed` action and **Export CSV**.
   - **Skill Categories**: Full CRUD manager to add/delete skill categories and add sub-skills without hardcoding.
   - **Venues & Spaces**: Create venues and monitor capacity, facilities, and utilization.

---

## 4. Seeded Skill Categories & Skills (7 Categories, 56 Skills)

Managed dynamically via PostgreSQL (`SkillCategory` & `Skill` models) and seeded by `python manage.py seed_eventhub`:

1. **Music & Performing Arts**: Singing and Vocal Training, Piano and Keyboard, Guitar Lessons, Drums and Percussion, Violin, Music Production, Classical Music, Western Music.
2. **Dance & Movement**: Bollywood Dance, Hip-Hop, Contemporary Dance, Classical Dance, Salsa, Zumba, Freestyle Dance.
3. **Art & Creativity**: Painting, Sketching, Watercolour Painting, Acrylic Painting, Digital Art, Photography, Pottery, Craft Making, Calligraphy.
4. **Technology & Programming**: Python Programming, Java Programming, C and C++ Programming, Web Development, React.js, App Development, Artificial Intelligence, Machine Learning, Robotics, Data Science, Cybersecurity.
5. **Fitness & Wellness**: Yoga, Meditation, Personal Fitness, Dance Fitness, Self Defence, Nutrition Workshops.
6. **Cooking & Lifestyle**: Baking, Cooking, Indian Cuisine, International Cuisine, Cake Decorating, Gardening, DIY Workshops.
7. **Academic & Professional Development**: Mathematics, Science, English Communication, Public Speaking, Creative Writing, Financial Literacy, Interview Preparation, Career Development.

---

## 5. Backend Architecture & Relational Models (`backend/apps/`)

Organized into 10 modular Django apps:
1. **`accounts`**: `User` (UUID PK, email auth, role `admin|provider|resident`, `preferred_categories`, `preferred_skill_level`, `apartment_unit`, `fcm_token`, `email_notifications`, `push_notifications`, `reminder_notifications`, image validation), `EmailVerificationToken`, `PasswordResetToken`.
2. **`societies`**: `Society` (name, address, neighborhood, city, lat/lng, `administrator` FK, `total_residents`, `verification_status`, `subscription_tier`, `subscription_status`).
3. **`providers`**: `SkillProvider` (instructor profile, qualifications, certifications, portfolio, languages, levels, rating, sessions hosted, `subscription_tier`, `subscription_status`, `commission_rate_pct`), `ProviderSkill`, `ProviderAvailability`.
4. **`venues`**: `Venue` (`society` FK, capacity, facilities JSON, availability status, utilization %, unique per society).
5. **`events`**: `SkillCategory`, `Skill`, `Event` (approval lifecycle, capacity check constraints, `allow_waitlist`, `cancellation_deadline_hours`, program types, skill levels, age groups), `LearningProgram`, `ClassSession`, `WorkshopMaterial`.
6. **`registrations`**: `Registration` (`UniqueConstraint(event, resident)`, `confirmed|waitlisted|cancelled`, `waitlist_position`, atomic `select_for_update()` booking/waitlist auto-promotion on cancellation, attendance tracking), `BookingReceipt` (PCI-free ledger with server-calculated commission split), `RefundRequest`, `PlatformCommissionConfig`.
7. **`notifications`**: `Notification` (DB-persisted alerts with `dedup_key` deduplication, preference enforcement, upcoming event reminder command/action, and Firebase Cloud Messaging push dispatch hook in `services.py`).
8. **`reviews`**: `Review` (1–5 rating, unique per `(event, resident)`, restricted to registered residents of completed workshops, recalculates `SkillProvider.rating`).
9. **`analytics`**: Aggregated ORM endpoints for public overview, society admin telemetry (GMV, commission, waitlist, fill rate), provider payouts/performance, and resident learning history.
10. **`recommendations`**: Transparent multi-signal deterministic `RecommendationEngine` (`match_reasons`, `similar_to_event`, `learning_paths`) plus `RecommendationImpression` tracking CTR and conversions (`/metrics/`).

---

## 6. REST API v1 Endpoints (`http://localhost:8000/api/v1/`)

- **Health & Docs**: `GET /api/health/`, `GET /api/v1/health/`, `/api/schema/`, `/api/docs/` (Swagger UI), `/api/redoc/`
- **Accounts**: `POST /accounts/signup/`, `POST /accounts/login/`, `POST /accounts/logout/`, `POST /accounts/token/refresh/`, `POST /accounts/verify-email/`, `POST /accounts/resend-verification/`, `POST /accounts/forgot-password/`, `POST /accounts/reset-password/`, `GET|PATCH /accounts/me/`
- **Societies & Venues**: `GET|POST /societies/`, `GET|PATCH|DELETE /societies/<id>/`, `POST /societies/<id>/upgrade-plan/`, `GET|POST /venues/`, `GET|PATCH|DELETE /venues/<id>/`
- **Providers**: `GET /providers/`, `GET /providers/<id>/`, `GET /providers/<id>/reviews/`, `GET|PATCH /providers/me/`, `POST /providers/me/upgrade-plan/`, `GET|POST|DELETE /providers/my-skills/`, `GET|POST|DELETE /providers/availability/`
- **Categories, Skills & Events**: `GET|POST|PATCH|DELETE /events/categories/`, `GET|POST|PATCH|DELETE /events/skills/`, `GET|POST /events/`, `GET|PATCH|DELETE /events/<id>/`, `POST /events/<id>/review-decision/`
- **Registrations, Receipts, Refunds & Commission**: `GET|POST /registrations/`, `POST /registrations/<id>/cancel/`, `PATCH /registrations/<id>/attendance/`, `GET /registrations/<id>/receipt/`, `POST /registrations/<id>/request-refund/`, `GET /registrations/refunds/`, `POST /registrations/refunds/<id>/decide/`, `GET|PATCH /registrations/commission-config/`
- **Notifications, Reviews, Analytics & Recommendations**: `GET /notifications/`, `POST /notifications/<id>/read/`, `POST /notifications/mark-all-read/`, `POST /notifications/send-reminders/`, `GET|POST|DELETE /reviews/`, `GET /analytics/overview/`, `GET /analytics/admin/`, `GET /analytics/provider/`, `GET /analytics/resident/`, `GET /recommendations/`, `GET /recommendations/similar/`, `POST /recommendations/feedback/`, `GET /recommendations/metrics/`

---

## 7. Security & Testing

- **Security**: Django PBKDF2 password hashing, SimpleJWT rotation & refresh blacklisting on logout, auth rate throttling (`15/min`), object-level RBAC enforcement on all mutations, atomic DB transactions (`select_for_update`) preventing booking race conditions/overbooking, zero raw card data storage, uploaded image validation (JPG/JPEG/PNG/WebP, max 5 MB via Pillow), environment-based secrets, and HTTPS production settings when `DEBUG=False`.
- **Automated Tests**:
  - **Backend (`backend/tests/test_api.py` — 8/8 passing)**: Signup/verify/login/reset/logout token blacklist, RBAC event creation & approval notifications, duplicate & strict-capacity constraints, atomic waitlist enrollment + auto-promotion + receipt split, provider subscription tier commission drop + refund decisions + IDOR protection, notification deduplication & opt-out preferences, similar recommendations/feedback metrics/resident & provider analytics, `/api/health/` DB check, and `seed_eventhub` + admin category RBAC.
  - **Frontend (`tests/frontend.test.ts` — 6/6 passing via `npm test`)**: Date/time formatting, image banner resolution fallback, `MagneticButton`, `Footer`, and `AuthLayout` SSR component rendering.
- **Seeded Test Credentials**:
  - Society Admin: `admin@eventhub.local` / `EventHubAdmin123!`
  - Skill Provider: `anya@eventhub.local` / `EventHubProvider123!`
  - Resident: `resident@eventhub.local` / `EventHubResident123!`
