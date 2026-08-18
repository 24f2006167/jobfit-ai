# JobFit AI — Resume-to-Job Matcher & ATS Diagnostic Engine

[![CI/CD Pipeline](https://github.com/24f2006167/jobfit-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/24f2006167/jobfit-ai/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-black)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.9+-3776AB.svg)](https://www.python.org/)

JobFit AI helps students and job seekers understand **why** their resume fits (or doesn't fit) a target job posting. It parses PDF resumes, scores the match using **Hybrid Retrieval** (BM25 keyword search + Dense Vector Search + Reciprocal Rank Fusion), generates plain-English gap explanations, and runs full **ATS Resume Compliance & Scoring (0–100)** to maximize interview callbacks.

---

## 🏗️ Architecture

```
[Next.js Frontend]
        │
        ├──► /dashboard ──► POST /match ──► Hybrid Retrieval (BM25 + Vector Search + RRF) ──► Gap Analysis
        │
        ├──► /ats-checker ──► POST /ats/evaluate ──► 4-Pillar ATS Compliance Engine (Metrics, Sections, Keywords, Format)
        │
        ▼
[FastAPI Backend]  ──auth──  [Postgres / SQLite: users, sessions, resumes, jobs, matches]
        │
        ├── POST /resumes ──► [File Storage: PDF] ──► Parse text
        │
        ├── POST /jobs ──► Vector Embeddings ──► [Postgres / pgvector]
        │
        └── POST /match ──► Enqueue Match Job ──► [Worker: RQ / Redis]
                                                      │
                                            BM25 + Vector Search + RRF
                                                      │
                                            LLM Call (Explanation + Missing Skills)
                                                      │
                                            Write Result ──► [Database: matches]
```

---

## ✨ Key Features

- **🎯 Hybrid RRF Matching Engine:** Combines BM25 lexical term matching with dense vector cosine similarity via Reciprocal Rank Fusion (RRF).
- **📊 ATS Score Checker & Scanner (0–100):** Audits resumes against Taleo, Greenhouse, and Lever recruiting standards:
  - *Impact & Quantifiable Metrics* (Action verbs + measurable %/$ impact).
  - *ATS Section Integrity* (Header verification for Contact, Experience, Skills, Education).
  - *Keyword & Skill Density* (Hard skills extraction & coverage).
  - *Brevity & Formatting* (Word count, density, passive phrase detection).
- **💡 Google XYZ Bullet Enhancer:** Automatically improves weak bullet points using the standard formula (*Accomplished [X], as measured by [Y], by doing [Z]*).
- **🧠 AI Explainability & Gap Analysis:** Plain-English breakdown of strengths, missing skills, and actionable recommendations.
- **🔐 JWT Authentication & Security:** Secure signup, login, password hashing (`bcrypt`), and token authentication.
- **⚡ Interactive Dashboard & Visual Gauge:** Real-time match scoring, skill gap badges, and historical match reports.
- **💼 Corpus Search & Recommendations:** Discovers top matching roles across your ingested job corpus.
- **🛡️ Fallback Engine:** Operates seamlessly offline or without an external LLM API key.

---

## 🛠️ Technology Stack

- **Frontend:** Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons.
- **Backend API:** FastAPI, SQLAlchemy 2.0, Pydantic v2, PyPDF, Passlib/Bcrypt, PyJWT.
- **Retrieval & NLP:** BM25 (Rank-BM25), NumPy vector similarity, Reciprocal Rank Fusion (RRF), OpenAI-compatible client.
- **Database & Queue:** PostgreSQL (`pgvector`) / SQLite, Redis, RQ (Redis Queue).
- **DevOps & CI/CD:** Docker, Docker Compose, GitHub Actions CI/CD.

---

## 🚀 Quick Start (Local Development)

### Option 1: Docker Compose (Recommended)

```bash
# Clone the repository
git clone https://github.com/24f2006167/jobfit-ai.git
cd jobfit-ai

# Start all services (PostgreSQL + pgvector, Redis, API, Worker, Frontend)
docker-compose up --build
```

Access the application at:
- **Frontend App:** `http://localhost:3000`
- **FastAPI API Docs:** `http://localhost:8000/docs`

---

### Option 2: Local Manual Setup

#### 1. Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# Run FastAPI server
uvicorn app.main:app --reload --port 8000
```

#### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

---

## 🌐 Deployment Guide

### Deploying Frontend (Vercel)
1. Import `24f2006167/jobfit-ai` on [Vercel](https://vercel.com) with Root Directory set to `frontend`.
2. Set Environment Variable:
   - `NEXT_PUBLIC_API_URL`: Your deployed FastAPI backend URL (e.g. `https://jobfit-ai-qmot.onrender.com`).
3. Click **Deploy**.

### Deploying Backend (Render / Railway)
1. Create a new Web Service on [Render](https://dashboard.render.com) pointing to `24f2006167/jobfit-ai` with Root Directory `backend`.
2. Build Command: `pip install -r requirements.txt`
3. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Set Environment Variables:
   - `SECRET_KEY`: A secure random 32+ character string
   - `DATABASE_URL`: `sqlite:///./jobfit.db` (or PostgreSQL connection string)

---

## 🧪 Running Unit & Integration Tests

```bash
# Run full test suite (Pytest)
pytest backend/tests
```

Included tests:
- `test_auth.py`: Signup, login, JWT authentication validation.
- `test_retrieval.py`: BM25, cosine vector similarity, and RRF match scoring.
- `test_matches.py`: Resume upload, job creation, and match polling lifecycle.
- `test_ats.py`: Comprehensive ATS score evaluation, contact audit, and metrics verification.

---

## 📋 API Endpoints Summary

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/auth/signup` | Create a new user account |
| `POST` | `/auth/login` | Authenticate and retrieve JWT token |
| `GET` | `/auth/me` | Retrieve authenticated user profile |
| `POST` | `/resumes` | Upload resume (PDF or TXT) |
| `GET` | `/resumes` | List user uploaded resumes |
| `POST` | `/jobs` | Add new job description |
| `GET` | `/jobs` | List saved job descriptions |
| `POST` | `/jobs/corpus-search` | Find top matching jobs from corpus |
| `POST` | `/match` | Enqueue a resume-to-job match job |
| `GET` | `/matches/{id}` | Get match status, score, missing skills & explanation |
| `POST` | `/ats/evaluate` | Comprehensive ATS score, contact audit, red flags & suggestions |
| `GET` | `/matches` | List user match history |

---

## 📄 License

MIT License. Built with ❤️ for JobFit AI.
