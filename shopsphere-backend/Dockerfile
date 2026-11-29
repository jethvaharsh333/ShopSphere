FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

# System dependencies needed to build/install Python packages (e.g. psycopg).
# TODO(phase B): use multi-stage build to keep build tools out of runtime image.
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies first for better layer caching.
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r requirements.txt

# Create non-root user and writable app dirs.
RUN useradd --create-home --uid 1000 appuser \
    && mkdir -p /app/staticfiles /app/media /app/static \
    && chown -R appuser:appuser /app

# Copy application code.
COPY --chown=appuser:appuser . .

# Build-time collectstatic with dummy env only; no real secrets baked into image.
# For compose/volume deployments, run collectstatic again in release/init step.
RUN SECRET_KEY=build-only-collectstatic \
    DEBUG=False \
    DATABASE_URL=sqlite:////tmp/build.db \
    python manage.py collectstatic --noinput

USER appuser

EXPOSE 8000

# Run migrations/seed as a separate release/one-off step.
CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "core.asgi:application"]
