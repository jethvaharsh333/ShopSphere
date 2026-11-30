# ShopSphere Backend

Django + DRF + Channels (ASGI) backend for ShopSphere.

## Requirements

- Python 3.12+ recommended
- PostgreSQL for production/parity; SQLite can be used for simple local dev if configured
- Redis for Channels/Celery features (optional depending on features used)

## Setup

```powershell
cd shopsphere-backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Fill `.env` with required values. At minimum for local dev:

```env
SECRET_KEY=dev-secret-key
DEBUG=True
DATABASE_URL=
ALLOWED_HOSTS=*
CORS_ALLOWED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080
CSRF_TRUSTED_ORIGINS=http://localhost:8080,http://127.0.0.1:8080
FRONTEND_URL=http://localhost:8080
EMAIL_USER=youraddress@gmail.com
EMAIL_PASS=your-gmail-app-password
DEFAULT_FROM_EMAIL=ShopSphere <youraddress@gmail.com>
```

> `DATABASE_URL=` empty falls back to local SQLite (if settings allow). For Postgres, set a full `postgresql://...` URL.
>
> `EMAIL_PASS` must be a Gmail App Password (not your normal Gmail password). For local UI testing without sending real mail, set `EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend`.

## Authentication flows

The frontend uses these public endpoints:

| Endpoint | Purpose |
| --- | --- |
| `POST /api/auth/register/` | Create an unverified account and send a verification link |
| `POST /api/auth/verify-email/` | Consume a single-use email verification token (5 min expiry) |
| `POST /api/auth/resend-verification/` | Resend a verification link (60 second cooldown) |
| `POST /api/auth/forgot-password/` | Send a password reset link when the account exists |
| `POST /api/auth/reset-password/` | Consume a single-use reset token (1 hour expiry) and invalidate old sessions |
| `POST /api/auth/login/` | Log in; unverified customers receive `code: "email_not_verified"` |

Tokens are stored as SHA-256 hashes in `authentication_authtoken`; raw tokens only travel in email links. Password resets blacklist outstanding refresh tokens and reject older access/WebSocket tokens through `sessions_invalidated_at`.

## Run locally (no Docker)

### DB not created / first run
```powershell
python manage.py migrate
python manage.py seed_db   # optional
daphne -b 0.0.0.0 -p 8000 core.asgi:application
```

### DB already created/migrated
```powershell
python manage.py migrate   # safe if no pending migrations
daphne -b 0.0.0.0 -p 8000 core.asgi:application
```

Dev server alternative:
```powershell
python manage.py runserver 0.0.0.0:8000
```

## Run with Docker (backend-only)

Build:
```powershell
docker build -t shopsphere-backend:local .
```

### DB not created / first run
Release step:
```powershell
docker run --rm --env-file .env shopsphere-backend:local sh -c "python manage.py migrate --noinput && python manage.py collectstatic --noinput"
```

Optional seed:
```powershell
docker run --rm --env-file .env shopsphere-backend:local python manage.py seed_db
```

Run:
```powershell
docker run --rm --name shopsphere-backend -p 8000:8000 --env-file .env shopsphere-backend:local
```

### DB already created/migrated
```powershell
docker run --rm --name shopsphere-backend -p 8000:8000 --env-file .env shopsphere-backend:local
```

If new migrations/static changes exist, run the release step first.

## Run as part of root Docker Compose

From repo root, `docker compose up --build` starts the backend. The `ecommerce-backend-migrate` service runs migrations + collectstatic automatically before backend starts.

## Useful commands

```powershell
python manage.py check
python manage.py showmigrations
python manage.py migrate --noinput
python manage.py collectstatic --noinput
python manage.py seed_db
python manage.py seed_db --local-media
python manage.py upload_seed_media
python manage.py download_seed_media
python manage.py reset_db --yes --mode catalog
python manage.py keep_warm
```

## Seed media

- Local seed images: `seed_media/products/`
- Mapping: `seed-media.json` (canonical in backend; commands also check legacy root `scripts/seed-media.json` if present)
- Upload to Cloudinary: set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, then run `python manage.py upload_seed_media`
- Seed DB: `python manage.py seed_db` (uses Cloudinary stable IDs when cloud name configured)

## Deployment notes

- Use runtime env vars/secrets from your platform; do not bake secrets into Docker build args.
- Run migrations as an explicit release step: `python manage.py migrate --noinput`.
- Docker CMD is server-only: `daphne -b 0.0.0.0 -p 8000 core.asgi:application`.
- For production, use managed Postgres/Redis, proper `ALLOWED_HOSTS`/CORS/CSRF, and HTTPS.