# ShopSphere — Universal Architecture & Execution Guide

ShopSphere is an AI-powered full-stack e-commerce platform built with a decoupled, microservice-ready architecture:
- **Backend**: **Django 5 ASGI** (Django Channels, Daphne, Django REST Framework, Celery, pgvector)
- **Frontend**: **React 18 + Vite** (TypeScript, Tailwind CSS, Redux Toolkit, Lucide Icons)
- **Cloud Infrastructure**: Live Managed Cloud Database (**Neon PostgreSQL**) & Live In-Memory Broker (**Upstash Redis**)
- **Media & AI Services**: Cloudinary (Assets), Pinecone (Vector Search), Groq (LLM Inference), Stripe (Payments)

---

## 🏛️ System Architecture

ShopSphere is designed with complete separation of concerns, allowing the Frontend and Backend to be developed, run, and deployed **completely independently** or orchestrated together via Docker.

```mermaid
flowchart TD
    Client["User Browser / Mobile Client"]

    subgraph Frontend["Frontend Layer (shopsphere-frontend)"]
        ReactApp["React 18 + Vite SPA"]
        TailwindRedux["Tailwind CSS + Redux Toolkit"]
    end

    subgraph Backend["Backend Layer (shopsphere-backend)"]
        Daphne["Daphne ASGI Server (Port 8000)"]
        DRF["Django REST Framework API"]
        Channels["Django Channels (WebSockets)"]
    end

    subgraph CloudInfra["Live Cloud Infrastructure"]
        NeonDB[("Neon PostgreSQL (Live DB + pgvector)")]
        UpstashRedis[("Upstash Redis (Live Cache & Channels over TLS)")]
    end

    subgraph ThirdParty["Cloud Services & APIs"]
        Cloudinary["Cloudinary (Media & Images)"]
        Pinecone["Pinecone (Vector Embeddings)"]
        Groq["Groq Cloud (AI Chatbot)"]
        Stripe["Stripe (Checkout & Payments)"]
    end

    Client -->|"HTTP / REST API"| ReactApp
    ReactApp -->|"REST Endpoints"| DRF
    ReactApp -->|"WebSocket (Chat / Events)"| Channels
    DRF --> Daphne
    Channels --> Daphne
    Daphne -->|"SQL Queries"| NeonDB
    Daphne -->|"PubSub / Channel Layer"| UpstashRedis
    Daphne -->|"Catalog Assets"| Cloudinary
    Daphne -->|"Semantic Search"| Pinecone
    Daphne -->|"LLM Queries"| Groq
    Daphne -->|"Payment Sessions"| Stripe
```

---

## 📌 Quick Access & URLs

When running locally or via Docker, services are accessible at:

| Service | Port | Local URL | Network / Mobile URL |
| :--- | :--- | :--- | :--- |
| **Frontend Web App** | `8080` | [http://localhost:8080](http://localhost:8080) | `http://<YOUR_LAN_IP>:8080` |
| **Backend REST API** | `8000` | [http://localhost:8000/api/](http://localhost:8000/api/) | `http://<YOUR_LAN_IP>:8000/api/` |
| **Swagger API Docs** | `8000` | [http://localhost:8000/api/docs/](http://localhost:8000/api/docs/) | `http://<YOUR_LAN_IP>:8000/api/docs/` |
| **API Health Check** | `8000` | [http://localhost:8000/api/health/](http://localhost:8000/api/health/) | `http://<YOUR_LAN_IP>:8000/api/health/` |
| **Nginx Reverse Proxy** | `80` / `443` | [http://localhost](http://localhost) | `http://<YOUR_LAN_IP>` |

---

## 🔐 Environment Configuration Structure

Each service maintains its own isolated `.env` configuration for independent deployment:

```
ShopSphere/
├── shopsphere-backend/
│   ├── .env.example          <-- Backend template
│   └── .env                  <-- Live Backend config (Git-ignored)
├── shopsphere-frontend/
│   ├── .env.example          <-- Frontend template
│   └── .env                  <-- Live Frontend config (Git-ignored)
└── .env.example              <-- Root template (for Docker Compose orchestration)
```

### 1. Backend Environment (`shopsphere-backend/.env`)
Copy `shopsphere-backend/.env.example` to `shopsphere-backend/.env`:
```env
DEBUG=True
SECRET_KEY=django-insecure-universal-dev-secret-key-change-in-prod
ALLOWED_HOSTS=*
CORS_ALLOWED_ORIGINS=http://localhost,http://localhost:80,http://localhost:8080,http://localhost:3000,http://localhost:5173
CSRF_TRUSTED_ORIGINS=http://localhost,http://localhost:80,http://localhost:8080,http://localhost:3000,http://localhost:5173
FRONTEND_URL=http://localhost:8080

# Live Cloud PostgreSQL (Neon)
DATABASE_URL=postgresql://<user>:<password>@<neon-host>/neondb?sslmode=require&channel_binding=require

# Live Cloud Redis (Upstash - Requires TLS 'rediss://')
REDIS_URL=rediss://default:<password>@<upstash-host>.upstash.io:6379

# Third-Party Integrations
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
CLOUDINARY_CLOUD_NAME=dqfyoanmo
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
PINECONE_API_KEY=...
GROQ_API_KEY=...
```

### 2. Frontend Environment (`shopsphere-frontend/.env`)
Copy `shopsphere-frontend/.env.example` to `shopsphere-frontend/.env`:
```env
# For local development:
VITE_API_URL=http://localhost:8000/api
VITE_WS_URL=ws://localhost:8000

# For production deployment (e.g. Vercel), set to your deployed backend domain:
# VITE_API_URL=https://api.yourdomain.com/api
# VITE_WS_URL=wss://api.yourdomain.com
```

---

## 💻 Execution Method 1: Native Local Run (Standalone / Hot Reload)

Ideal for active development with instant hot-reloading on both frontend and backend. Because PostgreSQL and Redis run in the cloud, **you do not need to install or run PostgreSQL or Redis locally**.

### Step 1: Start Backend (Django ASGI)

Open a terminal:
```powershell
# Windows
cd shopsphere-backend
.\.venv\Scripts\Activate.ps1
daphne -b 0.0.0.0 -p 8000 core.asgi:application
```
```bash
# macOS / Linux
cd shopsphere-backend
source .venv/bin/activate
daphne -b 0.0.0.0 -p 8000 core.asgi:application
```
> The backend connects directly to your live **Neon DB** and **Upstash Redis**. Daphne starts serving at **`http://localhost:8000/api/`**.

### Step 2: Start Frontend (React + Vite)

Open a second terminal:
```bash
cd shopsphere-frontend
npm install
npm run dev
```
> Vite reads `shopsphere-frontend/.env` and starts the development server at **`http://localhost:8080/`**.

---

## 🐳 Execution Method 2: Docker Compose Orchestration

Docker Compose orchestrates the frontend, backend, and Nginx reverse proxy. Since the database (Neon) and cache (Upstash) are hosted in the cloud, Docker only spins up lightweight application containers:

```bash
# Start all application containers in detached mode
docker compose up --build -d

# Check status of running containers
docker compose ps

# View live backend logs
docker compose logs -f ecommerce-backend

# Stop all containers
docker compose down
```

---

## 🚀 Independent Cloud Deployment Guide

Because Frontend and Backend are decoupled with separate `.env` files, you can deploy them on different platforms suited to their specific runtimes:

### 1. Deploying Frontend (Vercel / Netlify / Cloudflare Pages)
1. Link your repository or subfolder `shopsphere-frontend` to **Vercel** or **Netlify**.
2. Set the **Root Directory** to `shopsphere-frontend`.
3. Set the **Build Command** to `npm run build` and **Output Directory** to `dist`.
4. Configure Environment Variables in the platform dashboard:
   - `VITE_API_URL` = `https://<your-backend-api-url>/api`
   - `VITE_WS_URL` = `wss://<your-backend-api-url>`
5. Deploy.

### 2. Deploying Backend (Render / Railway / Fly.io / AWS ECS)
1. Link the repository to your PaaS provider with root directory set to `shopsphere-backend`.
2. Use Docker deployment using [shopsphere-backend/Dockerfile](file:///c:/Users/jethv/OneDrive/Documents/ShopSphere/shopsphere-backend/Dockerfile) or standard Python runtime:
   - **Start Command**: `daphne -b 0.0.0.0 -p 8000 core.asgi:application`
3. Supply all environment variables from `shopsphere-backend/.env.example` in the platform dashboard:
   - `DATABASE_URL` (Neon PostgreSQL)
   - `REDIS_URL` (Upstash Redis `rediss://...`)
   - `SECRET_KEY`, `ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`
   - Stripe, Cloudinary, Pinecone, and Groq credentials.
4. Deploy.

---

## 📱 Testing on Any Device on Local Network (LAN / Mobile)

Both the frontend and backend bind to `0.0.0.0`. To test from a smartphone or tablet on the same Wi-Fi:

1. **Find your computer's local IP address:**
   - **Windows:** Run `ipconfig` (look for `IPv4 Address`, e.g. `192.168.1.50`).
   - **macOS:** Check Wi-Fi settings or run `ipconfig getifaddr en0`.
   - **Linux:** Run `hostname -I`.

2. **Update `shopsphere-frontend/.env` with your IP:**
   ```env
   VITE_API_URL=http://192.168.1.50:8000/api
   VITE_WS_URL=ws://192.168.1.50:8000
   ```

3. **Open phone browser and navigate to:**
   `http://192.168.1.50:8080`

---

## 🛠️ Troubleshooting & Notes

- **Upstash Redis SSL Requirement**: Upstash requires TLS. Ensure the URL starts with `rediss://` (with double 's'). The backend `settings.py` includes defensive normalization that automatically upgrades `upstash.io` URLs to `rediss://`.
- **PowerShell Script Policy (Windows)**: If activating virtual environments produces a policy error, run:
  ```powershell
  Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  ```
- **Port Conflicts**: If port 8000 or 8080 is in use, find and kill the process or configure an alternate port in `shopsphere-backend/.env` / `shopsphere-frontend/.env`.
- **CORS Configuration**: If making requests from a new domain or IP, ensure it is added to `CORS_ALLOWED_ORIGINS` in `shopsphere-backend/.env`.
