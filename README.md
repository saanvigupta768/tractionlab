# TractionLab Monorepo

TractionLab is a pre-launch demand validation and intelligence platform for vibe-coded and indie applications.

```text
tractionlab/
├── backend/          # FastAPI + SQLite demand testing & scoring backend
│   ├── generation/   # LLM generation package (intake, landing, ads, posts, personas)
│   ├── integrations/ # Service integrations (generators, scoring)
│   ├── routers/      # API endpoints (/api/apps, /api/events, /api/l, /api/needs, /api/scores)
│   ├── scoring/      # Saanvi's real scoring algorithms & Wilson score confidence bands
│   ├── services/     # Tracking & metrics computation
│   ├── tests/        # Pytest suite
│   ├── schema.sql    # SQLite database schema
│   ├── seed.py       # Canonical database seed script
│   └── main.py       # FastAPI application entrypoint
├── frontend/         # React + Vite + TypeScript dashboard & public pages
├── docs/             # Design reference and brief documentation
└── README.md
```

---

## Quick Start

### 1. Backend Setup
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python seed.py
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000). The frontend communicates with the backend via `/api`.

### 3. Running Tests
```bash
cd backend
pytest tests/ -v
```

---

## Deploying to Vercel (Monorepo with One Public URL)

TractionLab is fully configured to deploy to Vercel as a single project with a unified public origin:
- **Frontend**: Built via `cd frontend && npm ci && npm run build` and served from Vercel's global CDN (`outputDirectory: "frontend/dist"`).
- **Backend**: FastAPI serverless Python function running at `api/index.py` (`.python-version`: 3.12).
- **Routing**: `vercel.json` rewrites `/api/(.*)` to the FastAPI function first, while all other routes fallback to `/index.html` for client-side React SPA routing.
- **Function Execution Limit**: `maxDuration` is set to `60` seconds in `vercel.json` (Pro plan supports up to 300s). Independent LLM generation steps execute concurrently via Python `ThreadPoolExecutor` to stay well within serverless time budgets.

### 1. Database Setup (Vercel Neon Postgres)
Vercel's Python runtime uses an ephemeral, read-only filesystem where SQLite files cannot persist. For production, connect a Postgres database (such as Neon via the Vercel Marketplace):
1. In your Vercel Project Dashboard, navigate to the **Storage** tab and create a **Neon Serverless Postgres** database.
2. Vercel automatically populates `POSTGRES_URL` (or `DATABASE_URL`) in your environment variables.
3. TractionLab's database layer (`backend/db.py`) automatically detects `DATABASE_URL` / `POSTGRES_URL` and routes queries through `psycopg` using PostgreSQL dialect formatting (`schema_postgres.sql`).

### 2. Manual Database Initialization & Seeding
To avoid slow cold starts, the application does not run heavy migrations or seeds automatically on request start. Run the idempotent initialization and seed scripts manually from your local terminal against your production database:
```bash
# Set your production database URL
export DATABASE_URL="postgresql://user:password@ep-xyz.neon.tech/neondb?sslmode=require"

# 1. Initialize tables (idempotent, CREATE TABLE IF NOT EXISTS)
python backend/scripts/init_db.py

# 2. Seed initial canonical benchmark applications and buyer needs
python backend/scripts/seed.py
```

### 3. Production Environment Variables
Configure the following in the Vercel Project Dashboard (**Settings -> Environment Variables**):

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `DATABASE_URL` / `POSTGRES_URL` | Postgres connection string | `postgresql://user:password@neon.tech/neondb?sslmode=require` |
| `GEMINI_API_KEY` | Google Gemini API key | Optional (offline mock active if unset) |
| `GROQ_API_KEY` | Groq API key | Optional |
| `LLM_PROVIDER` | LLM vendor selection | `gemini` or `groq` |
| `DEFAULT_MODEL` | Default model name | `gemini-1.5-flash` or `llama-3.3-70b-versatile` |
| `PUBLIC_BASE_URL` | Public origin URL | Auto-falls back to `VERCEL_PROJECT_PRODUCTION_URL` or `VERCEL_URL` |
| `ENV` | Environment name | `production` |
| `CORS_ORIGINS` | Permitted cross-origin endpoints | `http://localhost:3000` |

### 4. Deploying via Vercel CLI
```bash
npm install -g vercel
vercel login
vercel link
vercel --prod
```

---

## Deployment (Render / Cloud Platforms)

The repository is configured for one-click deployment or containerized deployment using the included `backend/Procfile` and `backend/render.yaml`.

### Production Build & Run Command
To deploy as a single service serving both the React SPA and FastAPI backend:
```bash
# 1. Build frontend assets
cd frontend && npm install && npm run build && cd ..

# 2. Run backend with production SPA static hosting
cd backend
uvicorn main:app --host 0.0.0.0 --port $PORT
```

### Environment Variables
- `DB_PATH`: Path to SQLite database file (defaults to `tractionlab.db`). On free tiers such as Render, SQLite file storage is ephemeral across deploys or restarts. For persistent production state, mount a Render Persistent Disk at `/data` and set `DB_PATH=/data/tractionlab.db`.
- `CORS_ORIGINS`: Comma-separated list of allowed origins (e.g., `http://localhost:3000,https://tractionlab.onrender.com`).
- `PUBLIC_BASE_URL`: Base URL used for public landing page links (defaults to `http://localhost:3000`).
- `GEMINI_API_KEY` / `GROQ_API_KEY`: Optional LLM API keys. When unset, `generation` uses the deterministic offline mock generator.

---

## Contract Changes vs Brief

1. **API Route Prefixing (`/api`)**:
   - All backend API endpoints are routed under `/api/...` (e.g., `/api/apps`, `/api/events`, `/api/needs`, `/api/l/{app_id}`).
   - This prevents collisions between the FastAPI backend and client-side React routes (`/apps/:id`, `/l/:appId`, `/discover`, etc.).

2. **String IDs for Frontend Compatibility**:
   - SQLite tables use standard primary keys, but all JSON serialization formats IDs (`id`, `owner_id`, `app_id`, `need_id`, `variant_id`) as strings (`"1"`, `"2"`, etc.) to adhere to `frontend/src/types/index.ts`.

3. **Public Landing Endpoint (`/api/l/{app_id}`)**:
   - Returns JSON (`{ "app": AppProduct, "landing": LandingPageContent, "variant_id": str }`) allowing the modern React landing view (`frontend/src/pages/PublicLanding.tsx`) to render seamlessly.
   - Sets a 30-day `visitor_id` HTTP-only cookie and records an initial `view` event.
   - Dedupes repeated email signups on `POST /api/l/{app_id}/signup` returning `{ "success": true, "already_registered": boolean }`.

4. **Database Schema Enhancements**:
   - `apps`: added `category TEXT` and `created_at TEXT`.
   - `variants`: check constraint expanded to allow `kind IN ('landing', 'ad', 'post')` (to support community outreach posts).
   - `personas_ratings`: added `persona_role TEXT` for rich target audience breakdown.
   - `matches`: added `similarity REAL` and `budget_fit REAL`.
   - `buyers_needs`: added `created_at TEXT`.

5. **Scoring & Insufficient Data Handling**:
   - Preserves Saanvi's real scoring algorithms in `backend/scoring/`.
   - When unique visitors < 30, the endpoint sets `is_insufficient_data: true`, maps `confidence` to `"Low"`, and defaults demand scores to 0 while keeping Wilson confidence intervals and raw metrics intact.
