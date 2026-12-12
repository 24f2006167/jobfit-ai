# JobFit — Resume-to-Job Matcher & ATS Compliance Engine

[![CI/CD Pipeline](https://github.com/24f2006167/jobfit-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/24f2006167/jobfit-ai/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-black)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12+-3776AB.svg)](https://www.python.org/)

JobFit helps engineers and job seekers evaluate **why** their resume fits or misses a target role. It parses PDF and plain-text resumes, scores compatibility using **BM25Okapi + 256-dim Signed TF-IDF Vectors + Reciprocal Rank Fusion (RRF)**, audits **ATS Compliance (0–100)** across four weighted pillars, and connects directly to verified live job openings from official company ATS boards and public tech feeds.

---

## Architecture

```
[Next.js 14 App Router Frontend]
   ├── /dashboard     ──► POST /resumes, /resumes/text, /jobs/corpus-search, /matches
   ├── /ats-checker   ──► POST /ats/evaluate, /ats/upload-evaluate (Guest + Authenticated)
   ├── /projects      ──► POST /projects/blueprint, /projects/regenerate
   ├── /matches/[id]  ──► GET  /matches/{id} (Polls until COMPLETED / FAILED)
   ├── /history       ──► GET/DELETE /matches
   └── /docs          ──► Scoring Rubric, Retrieval Spec & REST API Reference
         │
         ▼
[FastAPI Backend (Pydantic v2 + SQLAlchemy 2.0 + HTTPX)]
   ├── Auth           ──► bcrypt password hashing + HS256 JWT tokens
   ├── Job Scraper    ──► Greenhouse & Lever official India boards + RemoteOK, Jobicy, Remotive, Arbeitnow
   ├── Retrieval      ──► BM25Okapi + 256-dim blake2b unigram/bigram TF-IDF vectors + corpus-wide RRF
   ├── ATS Engine     ──► Contact Audit, Section Structure, Quantified Metrics, Role Keywords & XYZ Rewrites
   └── Async Worker   ──► Redis RQ when active RQ worker > 0, else FastAPI BackgroundTasks fallback
```

---

## Key Features

- **Hybrid RRF Matching Engine:** Combines `BM25Okapi` sentence-level term scoring with 256-dimensional signed `blake2b` unigram/bigram TF-IDF cosine similarity fused via corpus-wide Reciprocal Rank Fusion (`1 / (60 + rank)`).
- **Verified Live Job Corpus (India & Global):**
  - Fetches active roles directly from official **Greenhouse** and **Lever** India boards (Stripe, MongoDB, Databricks, Twilio, GitLab, Cloudflare, Coinbase, Groww, Rubrik, Zscaler, Meesho, Paytm, CRED) plus **RemoteOK**, **Jobicy**, **Remotive**, and **Arbeitnow**.
  - Word-boundary location classification prevents false positives (e.g., *Indiana* vs *India*).
- **4-Pillar ATS Diagnostic (0–100):**
  - *Impact & Quantifiable Metrics* (excludes calendar years 1990–2035 and phone numbers).
  - *ATS Section Structure* (Experience, Education, Technical Skills, Projects, Summary).
  - *Role-Weighted Keyword Density* (supports `C++`, `CI/CD`, `Next.js`, `Node.js`, and role presets).
  - *Brevity, Formatting & Contact Verification* (Email, Phone, LinkedIn, GitHub/Portfolio).
- **Dynamic XYZ Bullet Enhancer:** Extracts weak or unquantified bullet lines from your actual resume and rewrites them using the *Accomplished [X], measured by [Y], by doing [Z]* pattern.
- **Tailored Project Blueprints:** Generates domain-specific system architecture nodes, repository directory layouts, build phases, and copyable CV bullets tailored to the requested stack.
- **Smart Worker Fallback:** Enqueues match tasks to Redis/RQ when active RQ workers are running (`Worker.all() > 0`), and automatically executes via FastAPI `BackgroundTasks` otherwise so matches never stall in `PENDING`.

---

## Technology Stack

- **Frontend:** Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, ESLint (`next/core-web-vitals`), Lucide Icons.
- **Backend API:** FastAPI, SQLAlchemy 2.0, Pydantic v2 (`ConfigDict`), PyPDF, Passlib/Bcrypt, Python-JOSE JWT, HTTPX.
- **Retrieval & NLP:** `rank-bm25`, NumPy cosine similarity, signed `blake2b` unigram/bigram TF-IDF feature hashing, Reciprocal Rank Fusion, optional OpenAI-compatible LLM explainer with deterministic offline fallback.
- **Database & Queue:** PostgreSQL (`pgvector`) or SQLite (`jobfit.db`), Redis + RQ.

---

## Quick Start (Local Development)

### 1. Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run FastAPI server
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Access locally:
- **Frontend App:** `http://localhost:3000`
- **In-App Docs:** `http://localhost:3000/docs`
- **FastAPI OpenAPI Docs:** `http://localhost:8000/docs`
- **Health Check:** `http://localhost:8000/health`

### Docker Compose

```bash
docker-compose up --build
```

---

## Testing & Verification

```bash
# Backend unit & integration tests (Pytest)
cd backend && ./venv/bin/pytest tests -v

# Frontend lint, typecheck & production build
cd frontend && npm run lint && npx tsc --noEmit && npm run build
```

Test suites:
- `test_auth.py`: Signup, login, JWT validation.
- `test_retrieval.py`: BM25 similarity and hybrid RRF scoring.
- `test_matches.py`: Resume upload, job creation, and match lifecycle.
- `test_ats.py`: ATS score evaluation, contact audit, and breakdown validation.
- `test_features_comprehensive.py`: Text resume ingestion, delete endpoints, country/seniority classification (including *Indiana* vs *India*), role-differentiated ATS scoring, dynamic bullet rewrites, tailored blueprints, and Redis 0-worker fallback.

---

## API Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/signup` | Register a new user account |
| `POST` | `/auth/login` | Authenticate and retrieve JWT token |
| `GET` | `/auth/me` | Retrieve authenticated user profile |
| `POST` | `/resumes` | Upload resume (`.pdf` or `.txt`) |
| `POST` | `/resumes/text` | Save pasted resume text directly |
| `GET` | `/resumes` | List user resumes |
| `DELETE` | `/resumes/{id}` | Delete a resume |
| `POST` | `/jobs` | Add custom job description |
| `GET` | `/jobs` | List active jobs (auto-seeds live corpus if empty) |
| `DELETE` | `/jobs/{id}` | Delete a job posting |
| `POST` | `/jobs/fetch-live` | Refresh postings from live ATS & remote APIs |
| `POST` | `/jobs/corpus-search` | Rank active jobs for a resume via corpus-wide RRF |
| `POST` | `/matches` | Enqueue resume-to-job match task |
| `GET` | `/matches` | List user match history |
| `GET` | `/matches/{id}` | Get match status, scores, skill gaps & explanation |
| `DELETE` | `/matches/{id}` | Delete a match history entry |
| `POST` | `/ats/evaluate` | Evaluate ATS compliance for text or saved resume |
| `POST` | `/ats/upload-evaluate` | Guest-friendly file upload ATS evaluation |
| `POST` | `/projects/blueprint` | Generate tailored architecture blueprint & CV bullets |
| `POST` | `/projects/regenerate` | Refresh project ideas for missing skills |
| `GET` | `/health` | DB, active job count, Redis, and RQ worker telemetry |

---

## License

MIT License.
