from contextlib import asynccontextmanager
import json
import logging
import os
from pathlib import Path
import sys
import time
from fastapi import APIRouter, FastAPI, HTTPException, Request, Response, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from db import get_conn, is_postgres
from config import get_all_config
from routers import apps, events, landing, needs, scoring, buyer

# --- Structured Logging Setup ---
class JSONLogFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        log_obj = {
            "timestamp": self.formatTime(record, "%Y-%m-%dT%H:%M:%S%z"),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        if record.exc_info:
            log_obj["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_obj)


handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(JSONLogFormatter())
root_logger = logging.getLogger()
root_logger.setLevel(logging.INFO)
if not root_logger.handlers:
    root_logger.addHandler(handler)
else:
    root_logger.handlers = [handler]

logger = logging.getLogger("tractionlab")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Lightweight check only: verify DB connectivity and check if tables exist.
    # Do NOT run init_db or seed automatically on every cold start.
    logger.info("Checking TractionLab database connectivity...")
    try:
        conn = get_conn()
        try:
            if is_postgres:
                with conn.cursor() as cur:
                    cur.execute(
                        "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'"
                    )
                    count_row = cur.fetchone()
                    tbl_count = count_row["count"] if isinstance(count_row, dict) else count_row[0]
            else:
                tbl_row = conn.execute(
                    "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='apps'"
                ).fetchone()
                tbl_count = tbl_row[0] if tbl_row else 0

            if tbl_count == 0:
                logger.warning(
                    "Database is empty! Run 'python backend/scripts/init_db.py' and "
                    "'python backend/scripts/seed.py' to initialize schema and data."
                )
            else:
                logger.info("Database connection verified (%s tables ready).", tbl_count)
        finally:
            conn.close()
    except Exception as exc:
        logger.error("Database connectivity check failed on startup: %s", exc)

    yield
    logger.info("TractionLab shutting down.")


app = FastAPI(
    title="TractionLab API",
    description="Backend, data, and tracking service for TractionLab pre-revenue demand tests.",
    version="2.0.0",
    lifespan=lifespan,
)

# CORS setup — exact origins (no wildcard with credentials)
cors_origins_env = os.getenv("CORS_ORIGINS", "http://localhost:3000")
allowed_origins = [o.strip() for o in cors_origins_env.split(",") if o.strip()]
if not allowed_origins:
    allowed_origins = ["http://localhost:3000"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Structured Request Logging Middleware
@app.middleware("http")
async def structured_logging_middleware(request: Request, call_next):
    start_time = time.time()
    try:
        response: Response = await call_next(request)
        duration_ms = round((time.time() - start_time) * 1000, 2)
        logger.info(
            json.dumps({
                "type": "http_request",
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code,
                "duration_ms": duration_ms,
                "client_ip": request.client.host if request.client else "unknown",
            })
        )
        return response
    except Exception as exc:
        duration_ms = round((time.time() - start_time) * 1000, 2)
        logger.error(
            json.dumps({
                "type": "http_request_error",
                "method": request.method,
                "path": request.url.path,
                "error": str(exc),
                "duration_ms": duration_ms,
            })
        )
        raise exc


# Standardized error response contract: {"error": "message"}
@app.exception_handler(HTTPException)
async def custom_http_exception_handler(request: Request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": str(exc.detail)},
    )


@app.exception_handler(404)
async def custom_404_handler(request: Request, exc):
    detail = getattr(exc, "detail", "Not Found")
    return JSONResponse(
        status_code=404,
        content={"error": str(detail)},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    error_msg = "; ".join(f"{err.get('loc', '')}: {err.get('msg', '')}" for err in exc.errors())
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"error": error_msg or "Validation error"},
    )


# --- API Router with /api prefix ---
api_router = APIRouter(prefix="/api")
api_router.include_router(apps.router)
api_router.include_router(landing.router)
api_router.include_router(events.router)
api_router.include_router(scoring.router)
api_router.include_router(needs.router)
api_router.include_router(buyer.router)


@api_router.get("/config")
def get_config_endpoint():
    """Returns all externalized scoring, financial, and operational assumptions."""
    return get_all_config()


@api_router.get("/health")
@app.get("/health")
def health_check():
    """Health check endpoint to verify API, DB, LLM configuration, and scoring module."""
    db_status = "ok"
    try:
        conn = get_conn()
        try:
            if is_postgres:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
            else:
                conn.execute("SELECT 1").fetchone()
        finally:
            conn.close()
    except Exception as exc:
        logger.error("Health check failure: %s", exc)
        db_status = "error"

    # Check LLM configuration
    provider = os.getenv("LLM_PROVIDER", "gemini").lower()
    has_api_key = bool(
        os.getenv("GEMINI_API_KEY") if provider == "gemini" else os.getenv("GROQ_API_KEY")
    )

    # Check Scoring Module
    try:
        from scoring.score import compute_score
        scoring_status = "real"
    except ImportError:
        scoring_status = "missing"

    overall_status = "healthy" if db_status == "ok" else "unhealthy"
    status_code = status.HTTP_200_OK if db_status == "ok" else status.HTTP_503_SERVICE_UNAVAILABLE

    return JSONResponse(
        status_code=status_code,
        content={
            "status": overall_status,
            "database": "connected" if db_status == "ok" else "disconnected",
            "db": db_status,
            "llm_configured": has_api_key,
            "scoring_module": scoring_status,
            "version": "2.0.0",
        },
    )


app.include_router(api_router)


# --- SPA Static Serving (Only for non-Vercel environments) ---
# On Vercel, static files are served via CDN and vercel.json rewrites.
is_vercel = bool(os.getenv("VERCEL"))
frontend_dist = Path(__file__).resolve().parent.parent / "frontend" / "dist"

if not is_vercel and frontend_dist.exists() and (frontend_dist / "index.html").exists():
    assets_dir = frontend_dist / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="spa-assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        # Do not catch /api routes
        if full_path.startswith("api/") or full_path == "api":
            raise HTTPException(status_code=404, detail="API route not found")
        file_path = frontend_dist / full_path
        if full_path and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(frontend_dist / "index.html")
else:
    @app.get("/")
    def root():
        return {
            "service": "TractionLab API",
            "status": "online",
            "api_prefix": "/api",
            "docs": "/docs",
            "health": "/health",
        }
