from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import redis
from rq import Worker
from sqlalchemy import text
from sqlalchemy.orm import Session
import uvicorn

from app.config import settings
from app.database import Base, engine, get_db
from app.models.job import Job
from app.routers import ats, auth, jobs, matches, projects, resumes


def _ensure_sqlite_columns():
    """Safely add new columns to existing SQLite tables without dropping data."""
    if not settings.DATABASE_URL.startswith("sqlite"):
        return
    with engine.connect() as conn:
        cols = [row[1] for row in conn.execute(text("PRAGMA table_info(jobs)")).fetchall()]
        if cols and "created_by_user_id" not in cols:
            conn.execute(text("ALTER TABLE jobs ADD COLUMN created_by_user_id INTEGER"))
            conn.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_columns()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    description=(
        "Resume-to-Job Compatibility, Hybrid BM25 + 256-dim Signed TF-IDF Vector Search "
        "with Reciprocal Rank Fusion (RRF), 4-Pillar ATS Diagnostics, and Live Official Job Feeds."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["Cache-Control"] = "no-store"
    if settings.ENVIRONMENT.strip().lower() == "production":
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    return response

app.include_router(auth.router)
app.include_router(resumes.router)
app.include_router(jobs.router)
app.include_router(matches.router)
app.include_router(projects.router)
app.include_router(ats.router)


@app.get("/health", tags=["system"])
def health_check(db: Session = Depends(get_db)):
    """Verify database connectivity, active job corpus count, and Redis/RQ queue status."""
    db_ok = True
    active_jobs = 0
    try:
        db.execute(text("SELECT 1"))
        active_jobs = db.query(Job).filter(Job.is_active == True).count()
    except Exception:
        db_ok = False

    redis_status = "unavailable"
    rq_workers = 0
    try:
        r = redis.from_url(settings.REDIS_URL, socket_timeout=1)
        if r.ping():
            rq_workers = len(Worker.all(connection=r))
            redis_status = "connected"
    except Exception:
        pass

    return {
        "status": "ok" if db_ok else "degraded",
        "app": settings.PROJECT_NAME,
        "version": "2.0.0",
        "database": "connected" if db_ok else "error",
        "active_jobs": active_jobs,
        "redis": redis_status,
        "rq_workers": rq_workers,
    }


@app.get("/", tags=["system"])
def root():
    return {"message": f"Welcome to {settings.PROJECT_NAME} API", "docs": "/docs", "health": "/health"}


if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
