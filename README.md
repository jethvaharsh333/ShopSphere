# ShopSphere

ShopSphere is a full-stack e-commerce project with:
- **Backend**: Django + DRF + Channels (ASGI/Daphne) in `shopsphere-backend/`
- **Frontend**: React + Vite + TypeScript in `shopsphere-frontend/`
- **Infra**: Docker Compose, Nginx, optional monitoring/devops profiles in root

## Repo layout

```text
.
├── docker-compose.yml          # Root stack (frontend, backend, nginx, profiles)
├── .env.example                # Root/compose env template
├── shopsphere-backend/         # Django backend service
│   ├── Dockerfile
│   ├── .env.example
│   ├── manage.py
│   └── seed_media/products/    # Local seed images for catalog
└── shopsphere-frontend/        # React frontend
```

## Environment setup

- **Root compose**: copy `.env.example` to `.env` and fill required values.
- **Backend-only/local backend**: copy `shopsphere-backend/.env.example` to `shopsphere-backend/.env`.
- **Frontend local dev**: copy `shopsphere-frontend/.env.example` to `shopsphere-frontend/.env`.

> Do not commit real `.env` secrets. For deployment, inject env vars via your platform secrets/config.

## How to run

### 1) Run full stack with root Docker Compose (recommended for full app)

From repo root:

```powershell
docker compose up --build
```

#### DB not created / first run
- No manual migration needed. `ecommerce-backend-migrate` runs automatically:
  - `python manage.py migrate --noinput`
  - `python manage.py collectstatic --noinput`

#### DB already created/migrated
- Same command is safe. `migrate --noinput` applies only pending migrations.

#### Optional seed data
```powershell
docker compose exec ecommerce-backend python manage.py seed_db
```

#### Useful commands
```powershell
docker compose ps
docker compose logs -f ecommerce-backend
docker compose down
```

---

### 2) Run backend Dockerfile directly (backend-only)

From `shopsphere-backend`:

```powershell
cd shopsphere-backend
docker build -t shopsphere-backend:local .
```

Provide runtime env vars (e.g. `--env-file .env`) with at least `SECRET_KEY`, `DEBUG`, `DATABASE_URL`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, `CSRF_TRUSTED_ORIGINS`, `FRONTEND_URL`, `EMAIL_USER`, `EMAIL_PASS`, and `DEFAULT_FROM_EMAIL`.

#### DB not created / first run
Run release step first:

```powershell
docker run --rm --env-file .env shopsphere-backend:local sh -c "python manage.py migrate --noinput && python manage.py collectstatic --noinput"
```

Optional seed:
```powershell
docker run --rm --env-file .env shopsphere-backend:local python manage.py seed_db
```

Start backend:
```powershell
docker run --rm --name shopsphere-backend -p 8000:8000 --env-file .env shopsphere-backend:local
```

#### DB already created/migrated
If there may be new migrations/static changes, run release step again; otherwise start directly:

```powershell
docker run --rm --name shopsphere-backend -p 8000:8000 --env-file .env shopsphere-backend:local
```

---

### 3) Run backend locally (no Docker)

From `shopsphere-backend`:

```powershell
cd shopsphere-backend
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env  # if needed
```

#### DB not created / first run
```powershell
python manage.py migrate
python manage.py seed_db   # optional
daphne -b 0.0.0.0 -p 8000 core.asgi:application
```

For simple dev (no ASGI/WebSocket parity needed):
```powershell
python manage.py runserver 0.0.0.0:8000
```

#### DB already created/migrated
```powershell
python manage.py migrate   # safe no-op if nothing pending
daphne -b 0.0.0.0 -p 8000 core.asgi:application
```

## Backend management commands

Run from `shopsphere-backend`:

```powershell
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py seed_db
python manage.py seed_db --local-media
python manage.py upload_seed_media
python manage.py download_seed_media
python manage.py reset_db --yes --mode catalog
python manage.py keep_warm
```

## Authentication

Customer accounts require email verification before login. The flow is:

1. Sign up at `/register` → account is created unverified.
2. Open the emailed `/verify-email?token=...` link within 5 minutes.
3. Log in at `/login` after verification.
4. Use `/forgot-password` → `/reset-password?token=...` for password resets (1 hour expiry).

Unverified users can request another link from the login page or `/check-email`; resends are rate-limited to one per minute. Password resets invalidate existing refresh/access/WebSocket sessions.

Email is sent with Gmail SMTP (`smtp.gmail.com:587`, TLS). Set `EMAIL_USER`, `EMAIL_PASS` (Gmail App Password), and `DEFAULT_FROM_EMAIL` in the backend environment. See `shopsphere-backend/README.md` for the complete env block.

## Admin access

If you want to access the admin dashboard, use:

- **Email**: `admin@gmail.com`
- **Password**: `Admin@123`

> Create this user first if it doesn't exist: `python manage.py createsuperuser` (or create via Django shell/admin). Change these credentials in production.

## Notes

- **Migrations**: explicit is preferred. Run `migrate --noinput` as a release/one-off step on deploy.
- **Seed images**: stored in `shopsphere-backend/seed_media/products/`. For backend-only deploy, upload to Cloudinary and seed with stable Cloudinary IDs.
- **Static/media**: compose uses Nginx + volumes; backend-only deploy should use platform static/media strategy (WhiteNoise/CDN/object storage as appropriate).
- **Secrets**: never bake secrets into Docker image build args. Inject at runtime.