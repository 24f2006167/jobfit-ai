# JobFit AI — Resume-to-Job Matcher & ATS Compliance Engine

[![CI/CD Pipeline](https://github.com/24f2006167/jobfit-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/24f2006167/jobfit-ai/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2016.5-black)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12+-3776AB.svg)](https://www.python.org/)

JobFit evaluates **why** a resume fits or misses a target role. It parses PDF and plain-text resumes, ranks compatibility against verified live company openings using **BM25Okapi + 256-dim Signed TF-IDF Vectors + Reciprocal Rank Fusion (RRF)**, audits **ATS Compliance (0–100)** across four weighted pillars, and generates tailored portfolio project blueprints.

> Detailed module boundaries, data flows, and trust boundaries are documented in **[ARCHITECTURE.md](ARCHITECTURE.md)**.

---

## Key Capabilities

- **Hybrid RRF Matching Engine:** Combines sentence-level `BM25Okapi` scoring with 256-dimensional signed `blake2b` unigram/bigram sublinear TF-IDF cosine similarity fused via corpus-wide Reciprocal Rank Fusion (`1 / (60 + rank)`).
- **Verified Live Job Corpus (India & Global):**
  - Fetches active tech roles directly from official **Greenhouse** and **Lever** India career boards plus **RemoteOK**, **Jobicy**, **Remotive**, and **Arbeitnow**.
  - Word-boundary location and seniority regexes filter out false matches (e.g., *Indiana* vs *India*).
- **4-Pillar ATS Diagnostic (0–100):**
  - *Impact & Quantifiable Metrics* (automatically excludes calendar years `1990–2035` and phone numbers).
  - *ATS Section Structure* (Experience, Education, Technical Skills, Projects, Summary).
  - *Role-Weighted Keyword Density* (supports `C++`, `CI/CD`, `Next.js`, `Node.js`, and role presets).
  - *Brevity, Formatting & Contact Verification* (Email, Phone, LinkedIn, GitHub/Portfolio).
- **Dynamic XYZ Bullet Enhancer & Project Studio:** Rewrites unquantified bullets from uploaded resumes using the *Accomplished [X], measured by [Y], by doing [Z]* structure and builds system-architecture project blueprints around missing skills.
- **Security Hardening:** Strict multi-tenant IDOR & custom-job ownership enforcement, `http(s)` URL validation, `%PDF-` magic-byte & `5 MB` upload limits, basename filename sanitization, sliding-window rate limiting on auth/ATS routes, CSP & security headers, and `0` production `npm audit` advisories.
- **Dual-Mode Async Execution:** Dispatches match jobs to Redis RQ when active workers exist (`Worker.all() > 0`), and falls back seamlessly to FastAPI `BackgroundTasks` for zero-dependency local runs.

---

## Technology Stack

- **Frontend:** Next.js `16.5` (App Router · Turbopack), React 18, TypeScript, Tailwind CSS, Framer Motion, ESLint 9 (`eslint-config-next/core-web-vitals`), Lucide Icons.
- **Backend API:** FastAPI, SQLAlchemy 2.0, Pydantic v2, PyPDF, Bcrypt, Python-JOSE JWT, HTTPX.
- **Retrieval & NLP:** `rank-bm25`, NumPy cosine similarity, signed `blake2b` unigram/bigram TF-IDF vectors, Reciprocal Rank Fusion, optional OpenAI-compatible LLM explainer with deterministic offline fallback.
- **Database & Queue:** SQLite (`jobfit.db`) for zero-config local dev, or PostgreSQL (`pgvector`) + Redis/RQ via Docker Compose.

---

## Quick Start

### 1. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
# Edit backend/.env and generate a strong SECRET_KEY for production:
# openssl rand -hex 32

uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Or run the full Postgres + `pgvector` + Redis + RQ Worker + API + Frontend stack:

```bash
docker-compose up --build
```

---

## Testing & Verification

```bash
# Backend functional & cybersecurity test suite (25 tests)
cd backend && ./venv/bin/pytest tests -v

# Frontend lint, TypeScript check, production build & dependency audit
cd frontend && npm run lint && npx tsc --noEmit && npm run build && npm audit --omit=dev
```

Included suites under `backend/tests/`:
- `test_auth.py` — Signup, login, and JWT authentication.
- `test_retrieval.py` — BM25 similarity and hybrid RRF scoring.
- `test_matches.py` — End-to-end resume upload, job creation, and match lifecycle.
- `test_ats.py` — ATS score evaluation and contact breakdown diagnostics.
- `test_features_comprehensive.py` — Country/seniority regex classification, role-weighted ATS rules, XYZ bullet rewrites, blueprints, and Redis 0-worker fallback.
- `test_security.py` — Unauthenticated blocks (`401`), JWT expiry/tampering, IDOR & job ownership isolation (`403`/`404`), XSS URL rejection (`422`), magic-byte/upload-size/traversal checks (`400`/`413`), rate limiting (`429`), CORS/security headers, and fail-fast production secret validation.

---

## License

MIT License.
