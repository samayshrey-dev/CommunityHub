# Community EventHub — Full-Stack Setup, Database & Deployment Guide

## Architecture Overview

- **Frontend**: React 18 + Vite + TypeScript + Tailwind CSS v4 + GSAP + Lenis + Framer Motion + Recharts + Leaflet (`/src`)
- **Backend**: Python 3.12+ / Django 5.1 + Django REST Framework + SimpleJWT + drf-spectacular (`/backend`)
- **Database**: PostgreSQL 16 (configured via `USE_POSTGRES=True` and environment variables)

## 1. Environment Variables

Copy `backend/.env.example` to `backend/.env` and set strong secrets:

```bash
cp backend/.env.example backend/.env
```

Never commit `backend/.env` or database credentials to version control.

Frontend environment (`/.env.local`):

```bash
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

## 2. Running with Docker Compose (Recommended)

```bash
docker compose up --build
```

This automatically starts:
1. PostgreSQL 16 (`db` service on port `5432`)
2. Django REST API (`backend` service on port `8000`), runs migrations, seeds sample users/societies/events, and serves `/api/v1/` and `/api/docs/`.

## 3. Local Manual Setup (PostgreSQL + Python + Vite)

### PostgreSQL Setup
```sql
CREATE DATABASE community_eventhub;
CREATE USER eventhub_user WITH PASSWORD 'your_strong_password';
ALTER ROLE eventhub_user SET client_encoding TO 'utf8';
ALTER ROLE eventhub_user SET default_transaction_isolation TO 'read committed';
ALTER ROLE eventhub_user SET timezone TO 'Asia/Kolkata';
GRANT ALL PRIVILEGES ON DATABASE community_eventhub TO eventhub_user;
```

### Django Backend
```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_eventhub
python manage.py runserver 0.0.0.0:8000
```

### React Frontend
```bash
npm install
npm run dev
```

## 4. Seeded Test Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| Society Administrator | `admin@eventhub.local` | `EventHubAdmin123!` |
| Skill Provider (Ceramicist) | `anya@eventhub.local` | `EventHubProvider123!` |
| Resident | `resident@eventhub.local` | `EventHubResident123!` |

## 5. API Documentation (Swagger / OpenAPI)

- Swagger UI: `http://localhost:8000/api/docs/`
- ReDoc: `http://localhost:8000/api/redoc/`
- OpenAPI Schema JSON: `http://localhost:8000/api/schema/`

## 6. PostgreSQL Backup & Recovery

### Creating a Compressed Backup
```bash
pg_dump -h localhost -U eventhub_user -Fc community_eventhub > eventhub_backup_$(date +%Y%m%d_%H%M%S).dump
```

### Restoring from Backup
```bash
pg_restore -h localhost -U eventhub_user -d community_eventhub --clean --if-exists eventhub_backup_YYYYMMDD_HHMMSS.dump
```

## 7. Running Backend Automated Tests

```bash
cd backend
python manage.py test tests
```

## 8. Production Deployment Checklist

1. Set `DJANGO_DEBUG=False` and a 50+ character `DJANGO_SECRET_KEY`.
2. Configure `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` to your HTTPS frontend domain.
3. Run behind HTTPS reverse proxy (Nginx / Caddy / Cloud Load Balancer); `SECURE_SSL_REDIRECT`, `SECURE_HSTS_SECONDS`, and secure cookies activate automatically when `DJANGO_DEBUG=False`.
4. Serve via `gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3`.
5. Configure SMTP credentials for transactional verification/password-reset emails and `FCM_ENABLED=True` + `FCM_SERVER_KEY` for Firebase push notifications.

## 9. Health Checks, Reminders & Frontend Testing

- **Health Check Endpoints**:
  - `GET /api/health/` & `GET /api/v1/health/` execute a live database probe (`SELECT 1;`) and return `200 {"status": "ok", "database": "connected"}` or `503` if degraded.
- **Structured Logging**:
  - Controlled via `DJANGO_LOG_LEVEL` (`INFO` default) emitting `asctime level=... logger=... msg=...` across `eventhub` and `django.security` loggers.
- **Scheduled Event Reminders (Deduplicated)**:
  ```bash
  python manage.py send_event_reminders --hours 48
  ```
- **Frontend Automated Tests & Build**:
  ```bash
  npm test
  npm run build
  ```

