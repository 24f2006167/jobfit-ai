# JobFit AI — System Architecture (Evidence-Linked Map)

This document maps the implemented modules, runtime data flows, trust boundaries, and architectural constraints of **JobFit AI** directly to source files in this repository.

---

## 1. High-Level Topology

```mermaid
flowchart LR
  subgraph Client["Frontend (Next.js 16.5 App Router · React 18 · Framer Motion)"]
    UI["Pages: / · /dashboard · /ats-checker · /projects · /history · /matches/[id] · /docs"]
    ApiClient["lib/api.ts · Auth State + isSafeHttpUrl()"]
    UI --> ApiClient
  end

  subgraph Edge["HTTP Security Boundaries"]
    NextHdr["next.config.js · CSP, COOP, X-Frame-Options: DENY, /api/* Rewrite"]
    FastHdr["main.py · CORS Allowlist, Security Headers, Rate Limiter"]
    NextHdr --> FastHdr
  end

  ApiClient --> Edge

  subgraph API["Backend API (FastAPI · Pydantic v2 · SQLAlchemy 2.0)"]
    AuthR["routers/auth.py · Signup, Login, /me"]
    ResumeR["routers/resumes.py · PDF/TXT Upload + Text Ingest"]
    JobR["routers/jobs.py · Corpus Sync, Hybrid Search, CRUD"]
    MatchR["routers/matches.py · Async Match Trigger & Polling"]
    AtsR["routers/ats.py · Guest & Saved 4-Pillar ATS Audit"]
    ProjR["routers/projects.py · Blueprint & Skill-Gap Projects"]
    RateLim["core/rate_limit.py · Sliding-Window Limiter"]
    SecCore["core/security.py · bcrypt + HS256 JWT"]
  end

  FastHdr --> API
  AuthR --> RateLim
  AuthR --> SecCore
  AtsR --> RateLim

  subgraph Engines["Domain & Retrieval Engines"]
    Parser["services/parser.py · PyPDF Extraction"]
    Scraper["services/job_scraper.py · Greenhouse, Lever, RemoteOK, Jobicy, Remotive, Arbeitnow"]
    Retrieval["services/retrieval.py · BM25Okapi + 256-dim blake2b TF-IDF + RRF"]
    AtsEng["services/ats_engine.py · 4-Pillar Scoring + XYZ Rewriter"]
    LLM["services/llm.py · Optional OpenAI-Compatible Explainer + Deterministic Fallback"]
  end

  ResumeR --> Parser
  JobR --> Scraper
  JobR --> Retrieval
  MatchR --> WorkerMod
  AtsR --> AtsEng
  ProjR --> LLM

  subgraph Async["Async Execution & Persistence"]
    RedisQ["Redis + RQ Worker (when active workers > 0)"]
    BgFallback["FastAPI BackgroundTasks Fallback (0 workers)"]
    WorkerMod["worker.py · process_match_task"]
    DB["database.py · SQLite (dev) / PostgreSQL + pgvector (docker)"]
  end

  MatchR --> RedisQ
  MatchR --> BgFallback
  RedisQ --> WorkerMod
  BgFallback --> WorkerMod
  WorkerMod --> Retrieval
  WorkerMod --> AtsEng
  WorkerMod --> LLM
  API --> DB
  WorkerMod --> DB
```

---

## 2. Module Responsibilities & Evidence

| Layer | Module | Role & Implemented Responsibilities | Evidence |
|---|---|---|---|
| **Frontend UI** | App Router Pages & Components | Editorial **Cream / Maroon / Gold** workspace, live job explorer, ATS scanner, architecture blueprint generator, match history, and docs using `framer-motion` spring primitives (`MotionProvider`, `AnimatedNumber`). | [frontend/app/layout.tsx](frontend/app/layout.tsx), [frontend/components/MotionProvider.tsx](frontend/components/MotionProvider.tsx), [frontend/components/CorpusJobFeed.tsx](frontend/components/CorpusJobFeed.tsx) |
| **Frontend Edge & Client** | API Client & Next.js Config | Attaches Bearer tokens, blocks non-`http(s)` links with `isSafeHttpUrl()`, applies `Content-Security-Policy`, `Cross-Origin-Opener-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and `/api/:path*` proxy rewrites. | [frontend/lib/api.ts](frontend/lib/api.ts), [frontend/next.config.js](frontend/next.config.js) |
| **API Gateway & Middleware** | App Lifespan & Headers | Auto-creates SQLAlchemy tables (`create_all`), runs safe SQLite column migrations (`_ensure_sqlite_columns`), enforces explicit `CORS_ORIGINS`, emits HTTP security headers + production HSTS, and serves `/health` telemetry (DB + Redis + RQ worker count). | [backend/app/main.py](backend/app/main.py), [backend/app/config.py](backend/app/config.py) |
| **Authentication & Abuse Guard** | Security & Rate Limiting | Lowercases/strips email addresses, hashes passwords via `bcrypt` (72-byte safe), mints/verifies HS256 JWTs, rejects weak `SECRET_KEY` when `ENVIRONMENT="production"`, and rate-limits `/auth/*` and `/ats/*` endpoints per client IP. | [backend/app/core/security.py](backend/app/core/security.py), [backend/app/core/rate_limit.py](backend/app/core/rate_limit.py), [backend/app/routers/auth.py](backend/app/routers/auth.py) |
| **Ingestion & Storage** | Resumes, Jobs & Matches Routers | Sanitizes filenames via `os.path.basename`, enforces `5 MB` upload limits (`413`), verifies `%PDF-` magic bytes, limits text length (`150,000` chars), restricts `JobCreate.url` to `http`/`https`, and scopes reads/deletes strictly to owning `user_id` (`created_by_user_id` for custom jobs). | [backend/app/routers/resumes.py](backend/app/routers/resumes.py), [backend/app/routers/jobs.py](backend/app/routers/jobs.py), [backend/app/routers/matches.py](backend/app/routers/matches.py), [backend/app/schemas/job.py](backend/app/schemas/job.py) |
| **Hybrid Retrieval Engine** | Lexical + Vector Search | Normalizes domain synonyms (`k8s` → `kubernetes`, `postgres` → `postgresql`), computes `BM25Okapi` sentence overlap + 256-dim signed `blake2b` unigram/bigram sublinear TF-IDF cosine vectors, and ranks via corpus-wide Reciprocal Rank Fusion (`1 / (60 + rank)`). | [backend/app/services/retrieval.py](backend/app/services/retrieval.py) |
| **Live Feed Aggregator** | Verified Job Scraper | Concurrently fetches active roles from Greenhouse & Lever India boards plus RemoteOK, Jobicy, Remotive, and Arbeitnow; strips HTML safely and classifies India/Global & seniority via word-boundary regexes. | [backend/app/services/job_scraper.py](backend/app/services/job_scraper.py) |
| **ATS & Project Services** | Compliance & Blueprints | Scores 4 weighted ATS pillars (avoiding false-positive numbers like years `1990–2035`), rewrites weak resume bullets via the XYZ template, and generates tailored architecture blueprints. | [backend/app/services/ats_engine.py](backend/app/services/ats_engine.py), [backend/app/routers/projects.py](backend/app/routers/projects.py) |
| **Async Worker** | Dual-Mode Execution | Dispatches match jobs to Redis RQ when `len(Worker.all()) > 0`, otherwise falls back to FastAPI `BackgroundTasks`; catches failures safely without leaking internal tracebacks to DB error fields. | [backend/app/worker.py](backend/app/worker.py), [backend/app/routers/matches.py](backend/app/routers/matches.py) |

---

## 3. Core Request Flows

1. **Resume Ingestion → Live Corpus Ranking (`/dashboard`)**
   - User uploads `.pdf`/`.txt` (`POST /resumes`) or pastes text (`POST /resumes/text`).
   - Backend validates extension, payload size (`<= 5 MB`), `%PDF-` magic header, and text length (`<= 150k`), stores text & parsed structure under `user_id`.
   - `POST /jobs/corpus-search` seeds verified jobs if empty, scores `(BM25Okapi, 256-dim cosine)` across all active roles, fuses ranks with RRF, and returns scored openings with missing skills and official links.

2. **Deep Match Lifecycle (`/matches/[id]`)**
   - `POST /matches` verifies both `Resume.user_id == current_user.id` and valid `Job.id`, creates a `PENDING` `Match`, and routes execution to RQ or FastAPI `BackgroundTasks`.
   - `worker.process_match_task` moves status `PENDING → PROCESSING → COMPLETED` (or sanitized `FAILED`), computing hybrid fit score, 4-pillar ATS compatibility, skill gaps, and project recommendations.

---

## 4. Trust Boundaries & Constraints

- **Tenant Isolation:** Resumes, matches, and user-created jobs check authenticated `user_id` ownership (`404`/`403` on cross-tenant access). Verified corpus jobs (`source != "user_input"`) cannot be deleted by users (`403`).
- **Rate Limiting Scope:** `InMemoryRateLimiter` protects auth and public ATS routes per process; scaling horizontally across multiple API workers requires a Redis-backed limiter store.
- **Database Support:** SQLite (`jobfit.db`) supports single-node local runs with automatic column checks (`_ensure_sqlite_columns`), while [docker-compose.yml](docker-compose.yml) configures PostgreSQL (`ankane/pgvector`) + Redis + RQ worker.
