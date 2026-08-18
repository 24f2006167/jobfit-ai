# JobFit AI — Resume-to-Job Matcher with Explainability

[![CI/CD Pipeline](https://github.com/24f2006167/jobfit-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/24f2006167/jobfit-ai/actions)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js%2014-black)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.9+-3776AB.svg)](https://www.python.org/)

JobFit AI helps students and job seekers understand **why** their resume fits (or doesn't fit) a target job posting. It parses PDF resumes, scores the match using **Hybrid Retrieval** (BM25 keyword search + Dense Vector Search + Reciprocal Rank Fusion), and generates plain-English gap explanations and missing skill breakdowns using an LLM.

---

## 🏗️ Architecture

```
[Next.js Frontend]
        │
        ▼
[FastAPI Backend]  ──auth──  [Postgres: users, sessions, resumes, jobs, matches]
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
                                            Write Result ──► [Postgres: matches]
                                                      │
                                            [Frontend Polling / Real-time View]
```

---

## ✨ Key Features

- **JWT Authentication & Security:** Secure signup, login, password hashing (`bcrypt`), and short-lived JWT access tokens.
- **Resume Ingestion:** Upload PDF or text resumes, extract clean raw text, and parse structured skills metadata.
- **Job Posting Ingestion:** Input job descriptions and generate dense text embeddings.
- **Hybrid RRF Matching Engine:** Combines BM25 lexical term matching with vector cosine similarity via Reciprocal Rank Fusion (RRF).
- **AI Explainability & Gap Analysis:** Synthesizes plain-English explanations covering key strengths, missing skills, and actionable recommendations.
- **Interactive Score Gauge & Dashboard:** Premium UI featuring score visualization, skill gap badges, and historical match reports.
- **Corpus Search & Job Recommendations:** Discovers top matching roles across your ingested job corpus.
- **Fallback Engine:** Operates seamlessly even without an external LLM API key.

---

## 🛠️ Technology Stack

- **Frontend:** Next.js 14 (App Router), React, Tailwind CSS, Lucide Icons.
- **Backend API:** FastAPI, SQLAlchemy 2.0, Pydantic v2, PyPDF, Passlib/Bcrypt, PyJWT.
- **Retrieval & NLP:** BM25 (Rank-BM25), NumPy vector similarity, Reciprocal Rank Fusion (RRF), OpenAI-compatible API client.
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
1. Push your repository to GitHub.
2. Go to [Vercel](https://vercel.com) and import `24f2006167/jobfit-ai` with Root Directory set to `frontend`.
3. Set the Environment Variable:
   - `NEXT_PUBLIC_API_URL`: Your deployed FastAPI backend URL (e.g. `https://jobfit-api.onrender.com`).
4. Click **Deploy**.

### Deploying Backend (Render / Railway / Fly.io)
1. In Render or Railway, create a new Web Service pointing to `24f2006167/jobfit-ai` with Root Directory `backend`.
2. Build Command: `pip install -r requirements.txt`
3. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Set Environment Variables:
   - `SECRET_KEY`: A secure random 32+ character string
   - `DATABASE_URL`: Your PostgreSQL connection string or SQLite default
   - `LLM_API_KEY`: (Optional) Your LLM Provider API Key

---

## 🧪 Running Unit & Integration Tests

```bash
# Run backend test suite (Pytest)
pytest backend/tests
```

Included tests:
- `test_auth.py`: Signup, login, JWT authentication validation.
- `test_retrieval.py`: BM25, cosine vector similarity, and RRF match engine scoring.
- `test_matches.py`: Resume upload, job creation, and match polling lifecycle.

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
| `GET` | `/matches` | List user match history |

---

## 📄 License

MIT License. Built with ❤️ for JobFit AI.
