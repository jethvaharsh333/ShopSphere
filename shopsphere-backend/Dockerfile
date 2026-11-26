FROM python:3.12-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# Copy project files
COPY . .

# Ensure static & media directories exist and run collectstatic
RUN mkdir -p /app/staticfiles /app/media /app/static
RUN python manage.py collectstatic --noinput

EXPOSE 8000

# Apply migrations, seed catalog if empty, then start Daphne ASGI server
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py shell -c \"from apps.catalog.models import Product; import seed_catalog; seed_catalog.run() if not Product.objects.exists() else None\" && exec daphne -b 0.0.0.0 -p 8000 core.asgi:application"]
