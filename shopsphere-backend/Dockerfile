# Stage 1: Build dependencies
FROM python:3.12.13-slim AS builder

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y build-essential libpq-dev && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
# RUN pip install --upgrade pip && pip install -r requirements.txt
RUN pip wheel --no-cache-dir --no-deps --wheel-dir /app/wheels -r requirements.txt


# Stage 2: Runtime
FROM python:3.12.13-slim

WORKDIR /app

RUN apt-get update && apt-get install -y libpq5 && rm -rf /var/lib/apt/lists/*

ARG DATABASE_URL
ARG EMAIL_USER
ARG EMAIL_PASS
ARG HF_TOKEN
ARG PINECONE_API_KEY
ARG SECRET_KEY
ARG DEBUG
ARG STRIPE_PUBLISHABLE_KEY
ARG STRIPE_SECRET_KEY
ARG STRIPE_WEBHOOK_SECRET
ARG GROQ_API_KEY
ARG CLOUDINARY_CLOUD_NAME
ARG CLOUDINARY_API_KEY
ARG CLOUDINARY_API_SECRET
ARG REDIS_URL
ARG FRONTEND_URL

ENV DATABASE_URL=$DATABASE_URL \
    EMAIL_USER=$EMAIL_USER \
    EMAIL_PASS=$EMAIL_PASS \
    HF_TOKEN=$HF_TOKEN \
    PINECONE_API_KEY=$PINECONE_API_KEY \
    SECRET_KEY=$SECRET_KEY \
    DEBUG=$DEBUG \
    STRIPE_PUBLISHABLE_KEY=$STRIPE_PUBLISHABLE_KEY \
    STRIPE_SECRET_KEY=$STRIPE_SECRET_KEY \
    STRIPE_WEBHOOK_SECRET=$STRIPE_WEBHOOK_SECRET \
    GROQ_API_KEY=$GROQ_API_KEY \
    CLOUDINARY_CLOUD_NAME=$CLOUDINARY_CLOUD_NAME \
    CLOUDINARY_API_KEY=$CLOUDINARY_API_KEY \
    CLOUDINARY_API_SECRET=$CLOUDINARY_API_SECRET \
    REDIS_URL=$REDIS_URL \
    FRONTEND_URL=$FRONTEND_URL

# Install from wheels copied from builder
COPY --from=builder /app/wheels /wheels
RUN pip install --no-cache /wheels/*

# Copy installed packages from builder
# COPY --from=builder /usr/local/lib/python3.12 /usr/local/lib/python3.12
# COPY --from=builder /usr/local/bin /usr/local/bin

# Copy project files
COPY . .
RUN mkdir -p /app/staticfiles /app/media
RUN python manage.py collectstatic --noinput

# Expose port
EXPOSE 8000

# Run Daphne ASGI server
CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "core.asgi:application"]