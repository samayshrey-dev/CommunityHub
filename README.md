<div align="center">

# Community EventHub

### *Where Communities Come Together to Learn, Create, and Connect.*

A full-stack community learning and workshop marketplace connecting **Residential Societies**, **Vetted Skill Providers**, and **Residents** — turning neighborhood clubhouses, terraces, and studios into curated learning spaces.

[![Live App](https://img.shields.io/badge/Live%20Demo-Railway-7047EB?style=for-the-badge&logo=railway&logoColor=white)](https://backend-production-740db9c6.up.railway.app)
[![Swagger Docs](https://img.shields.io/badge/API%20Docs-OpenAPI%203-45218F?style=for-the-badge&logo=swagger&logoColor=white)](https://backend-production-740db9c6.up.railway.app/api/docs/)
[![React](https://img.shields.io/badge/React%2018-TypeScript-201A2C?style=for-the-badge&logo=react&logoColor=A78BFA)](./src)
[![Django](https://img.shields.io/badge/Django%205.1-DRF%20%2B%20PostgreSQL-201A2C?style=for-the-badge&logo=django&logoColor=white)](./backend)

<br />

<img src="./public/images/hero-workshop.jpg" alt="Community EventHub Workshop Experience" width="100%" style="border-radius: 16px;" />

</div>

---

## Live Production Endpoints

| Resource | URL |
| :--- | :--- |
| **Web Application (React SPA)** | https://backend-production-740db9c6.up.railway.app |
| **Learning Marketplace** | https://backend-production-740db9c6.up.railway.app/explore |
| **Interactive API Docs (Swagger UI)** | https://backend-production-740db9c6.up.railway.app/api/docs/ |
| **ReDoc API Reference** | https://backend-production-740db9c6.up.railway.app/api/redoc/ |
| **Health Check (`SELECT 1;`)** | https://backend-production-740db9c6.up.railway.app/api/health/ |

---

## Highlights & Core Capabilities

- **Cinematic Storytelling Landing Experience**: Built with **GSAP + ScrollTrigger**, **Lenis** smooth scroll, **Framer Motion**, layered parallax workshop photography, pinned chapters, horizontal scrolling showcases, animated metrics, and magnetic CTAs styled in a crisp **White (`#FFFFFF`) + Lavender (`#F8F6FC` / `#F1ECFF`) + Purple (`#7047EB` / `#45218F`)** theme using **Plus Jakarta Sans**.
- **7 Skill Categories & 56 Database-Managed Sub-Skills**: Dynamic catalog spanning *Music & Performing Arts*, *Dance & Movement*, *Art & Creativity*, *Technology & Programming*, *Fitness & Wellness*, *Cooking & Lifestyle*, and *Academic & Professional Development*.
- **Interactive Marketplace Discovery**: Search with live autocomplete (`Ctrl+K` / `Cmd+K` spotlight palette), filter by location/neighborhood, date window, price tier, skill level (`beginner` to `advanced`), and format (`group` vs `1-on-1`), plus an interactive **Leaflet map + calendar** spatial view.
- **Atomic Booking, Waitlists & Auto-Promotion**: Concurrency-safe `select_for_update()` transactions prevent overbooking and duplicate registrations. Full sessions accept ordered waitlists (`waitlist_position`) and automatically promote `#1` waitlisted learners with instant passes & receipts when a seat cancels.
- **Commerce Ledger, Receipts & Subscription Tiers (PCI-Free)**: Server-computed booking receipts (`BookingReceipt`) with tier-based platform commissions (`Starter 12%`, `Growth 8%`, `Studio Pro 6%`), policy-aware cancellation refunds (`RefundRequest`), and society plans (`community`, `plus`, `enterprise`) — **zero raw card storage**.
- **Explainable Multi-Signal Recommendations**: Deterministic `RecommendationEngine` (`Transparent Multi-Signal Scorer v2`) matching interests, learning history, next-level skill tracks, and neighborhood proximity with explicit `match_reasons`, `learning_paths`, similar workshop suggestions, and CTR/conversion tracking (`RecommendationImpression`).
- **Deduplicated Notifications & Preferences**: Preference-guarded in-app alerts, optional Firebase Cloud Messaging push hooks, email triggers, and idempotent 48-hour event reminders (`send_event_reminders`).

---

## System Architecture

```mermaid
flowchart LR
    U["Browser (React 18 + Vite + Tailwind CSS v4)"] -->|"HTTPS / JSON + JWT"| G["Gunicorn + WhiteNoise"]
    G -->|"SPA Static Assets & Fallback"| SPA["Built React Bundle (/app/spa_dist)"]
    G -->|"/api/v1/* & /api/docs/*"| DRF["Django 5.1 + DRF + SimpleJWT"]
    DRF -->|"Atomic Transactions & ORM"| PG[("PostgreSQL 18")]
    DRF -->|"Optional Hooks"| EXT["SMTP / Firebase Cloud Messaging"]
```

---

## Role-Based User Workflows

### 1. Resident (`/dashboard/resident` — *Resident Sanctuary*)
1. Sign up as a `resident` & verify email (`/verify-email`).
2. Select preferred skill categories & skill level to personalize the **For You** feed and progression tracks.
3. Reserve a workshop seat (or join an auto-promoted waitlist), download **`.ics` calendar invites**, and open **QR Digital Passes** + **Booking Receipts**.
4. Cancel within `cancellation_deadline_hours` for an instant policy refund, attend sessions, toggle email/push/reminder preferences, and rate completed workshops (`/api/v1/reviews/`).

### 2. Skill Provider (`/dashboard/provider` — *Instructor Studio*)
1. Register as a `provider` and configure credentials, qualifications, languages, preferred neighborhoods, and weekly availability slots.
2. Submit single-day workshops, recurring weekly cohorts, multi-day bootcamps, or 1-on-1 coaching via the **4-Step Creation Wizard** with live card preview.
3. Track society approval progress (`Submitted → Society Review → Approved → Completed`), mark learner attendance (`Attended` / `Absent`), export CSV rosters, and dispatch 48h reminders.
4. Monitor **Gross Revenue, Platform Fees & Net Payout**, upgrade practitioner plans (`Starter` / `Growth` / `Pro`), and review refund requests.

### 3. Society Administrator (`/dashboard/admin` — *Operations Console*)
1. Review incoming provider proposals inside the **Approval Inbox** and **Approve & Publish**, **Request Revisions**, or **Reject** with notes.
2. Manage residential **Venues & Spaces**, utilization metrics, and dynamic **Skill Categories & Sub-Skills** without code changes.
3. Track GMV, platform commissions, category demand, and attendance vs. capacity charts; manage society subscription plans, commission policies, and refund decisions.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18.3, TypeScript, Vite 6, Tailwind CSS v4, Plus Jakarta Sans |
| **Motion & UI** | GSAP, ScrollTrigger, Lenis, Framer Motion, Lucide React |
| **Charts & Maps** | Recharts, Leaflet |
| **Backend** | Python 3.12+, Django 5.1, Django REST Framework, SimpleJWT, `django-filter`, `drf-spectacular` |
| **Database & Serving** | PostgreSQL 16/18 (`psycopg[binary]`), Gunicorn, WhiteNoise |

---

## Project Structure

```text
CommunityHUb/
├── src/                        # React + TypeScript frontend
│   ├── components/             # Landing sections, dashboards, UI modals, maps, calendars
│   ├── context/HubContext.tsx  # Centralized auth, catalog, workspace & telemetry state
│   ├── pages/                  # Landing, Explore, EventDetail, InstructorProfile, Auth & 3 Dashboards
│   ├── services/api.ts         # Fetch client with automatic JWT refresh & token handling
│   └── types/index.ts          # Domain TypeScript interfaces
├── backend/                    # Modular Django REST backend
│   ├── config/                 # Settings, URLs, permissions, health check, logging, validators
│   ├── apps/                   # accounts, societies, providers, venues, events,
│   │                           # registrations, notifications, reviews, analytics, recommendations
│   └── tests/test_api.py       # 8 API, RBAC, concurrency, waitlist, commerce & E2E suites
├── tests/frontend.test.ts      # Frontend component & utility automated tests
├── docs/                       # PROJECT_OVERVIEW.md, SETUP_AND_DEPLOYMENT.md, FINAL_AUDIT_REPORT.md
├── Dockerfile                  # Unified multi-stage production build (Vite SPA + Django)
└── docker-compose.yml          # Local PostgreSQL 16 + Django API stack
```

---

## Local Setup & Quick Start

### Option A: Docker Compose (PostgreSQL 16 + Django)
```bash
cp backend/.env.example backend/.env
docker compose up --build
```
In a second terminal for frontend hot-reload:
```bash
npm install
npm run dev
```
Open `http://localhost:5173` (API docs at `http://localhost:8000/api/docs/`).

### Option B: Local Manual Setup (SQLite Dev Mode or Local PostgreSQL)

**Backend:**
```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt

# Use DJANGO_TEST_SQLITE=1 for quick local SQLite, or configure PostgreSQL in backend/.env
DJANGO_TEST_SQLITE=1 python manage.py migrate
DJANGO_TEST_SQLITE=1 python manage.py seed_eventhub
DJANGO_TEST_SQLITE=1 python manage.py runserver 0.0.0.0:8000
```

**Frontend:**
```bash
npm install
npm run dev
```

---

## Seeded Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Society Administrator** | `admin@eventhub.local` | `EventHubAdmin123!` |
| **Skill Provider (Ceramicist)** | `anya@eventhub.local` | `EventHubProvider123!` |
| **Resident** | `resident@eventhub.local` | `EventHubResident123!` |

---

## Testing & Verification

```bash
# Backend API, RBAC, waitlist, commerce & E2E journeys (8 test suites)
cd backend && DJANGO_TEST_SQLITE=1 python manage.py test tests -v 2

# OpenAPI schema validation
cd backend && DJANGO_TEST_SQLITE=1 python manage.py spectacular --validate --fail-on-warn

# Frontend unit & SSR component tests (6 tests)
npm test

# Frontend TypeScript check & production bundle
npm run build
```

---

## Further Documentation

- [docs/PROJECT_OVERVIEW.md](./docs/PROJECT_OVERVIEW.md) — Detailed architecture, routes, and model map
- [docs/SETUP_AND_DEPLOYMENT.md](./docs/SETUP_AND_DEPLOYMENT.md) — Environment config, Postgres backups, health checks & production runbook
- [docs/FINAL_AUDIT_REPORT.md](./docs/FINAL_AUDIT_REPORT.md) — Security review, verified test runs & delivery audit
