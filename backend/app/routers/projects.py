import random
import re
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.resume import Resume
from app.models.job import Job
from app.core.security import get_current_user
from app.services.llm import extract_skills_from_text

router = APIRouter(prefix="/projects", tags=["projects"])

class BlueprintRequest(BaseModel):
    title: str
    description: str
    tech_stack: List[str]

class RegenerateRequest(BaseModel):
    resume_id: int
    job_id: int

PROJECT_POOL = [
    {
        "title": "Real-time Async Task Pipeline with Redis & Worker Pools",
        "description": "Engineered a high-throughput background queue processing system handling PDF parsing, vector embedding generation, and webhook status callbacks.",
        "tech_stack": ["Python", "FastAPI", "Redis", "Worker Pools", "Docker"]
    },
    {
        "title": "Full-Stack Analytics Dashboard with Next.js & PostgreSQL",
        "description": "Implemented a responsive analytics dashboard with server-side rendering, JWT auth, and interactive metrics charts.",
        "tech_stack": ["Next.js", "React", "TypeScript", "PostgreSQL", "Tailwind CSS"]
    },
    {
        "title": "Microservices Auth & Token Lifecycle Gateway",
        "description": "Engineered secure API gateway providing OAuth2 Bearer token authentication, rate limiting, and password hashing.",
        "tech_stack": ["Python", "FastAPI", "JWT", "Bcrypt", "Docker"]
    },
    {
        "title": "Semantic Vector Search Engine with pgvector",
        "description": "Created a hybrid BM25 + Vector similarity search service using Reciprocal Rank Fusion for fast semantic document retrieval.",
        "tech_stack": ["Python", "pgvector", "PostgreSQL", "Rank-BM25", "NumPy"]
    },
    {
        "title": "Distributed Rate Limiter & Security Firewall Middleware",
        "description": "Developed a sliding window rate limiter middleware using Redis memory store to protect paid API endpoints against abuse.",
        "tech_stack": ["Python", "FastAPI", "Redis", "Docker", "Pytest"]
    }
]

def sanitize_title(title: str) -> str:
    clean = re.sub(r'[\*\_\`]', '', title)
    clean = re.sub(r'\s+', ' ', clean).strip()
    return clean

@router.post("/regenerate", response_model=List[Dict[str, Any]])
def regenerate_projects(
    req: RegenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume_obj = db.query(Resume).filter(Resume.id == req.resume_id, Resume.user_id == current_user.id).first()
    job_obj = db.query(Job).filter(Job.id == req.job_id).first()

    if not resume_obj or not job_obj:
        raise HTTPException(status_code=404, detail="Resume or Job record missing")

    resume_skills = set(extract_skills_from_text(resume_obj.raw_text))
    job_skills = set(extract_skills_from_text(job_obj.description))
    missing = sorted(list(job_skills - resume_skills))

    sample_items = random.sample(PROJECT_POOL, min(len(PROJECT_POOL), 2))
    
    if missing:
        skill_name = missing[0].upper()
        custom_proj = {
            "title": f"Production-Ready {skill_name} Engine & Integration Microservice",
            "description": f"Designed and deployed a scalable service focusing on {skill_name} integration, async queue execution, and unit-tested REST API endpoints.",
            "tech_stack": [skill_name, "Python", "FastAPI", "PostgreSQL", "Docker"]
        }
        return [custom_proj, sample_items[0]]
        
    return sample_items

@router.post("/blueprint")
def generate_project_blueprint(
    req: BlueprintRequest,
    current_user: User = Depends(get_current_user)
):
    title = sanitize_title(req.title)
    tech_list = [sanitize_title(t) for t in req.tech_stack] if req.tech_stack else ["Python", "FastAPI", "React", "Docker"]
    tech_str = ", ".join(tech_list)

    # Visual Architecture Nodes Tree
    architecture_nodes = [
        {
            "step": 1,
            "name": "User Client & Web UI",
            "tech": "Next.js / React / Tailwind CSS",
            "desc": "Initiates authenticated requests, renders real-time job status, and handles user interactions."
        },
        {
            "step": 2,
            "name": "API Gateway & Security",
            "tech": "FastAPI Gateway + JWT Auth",
            "desc": "Validates bearer tokens, enforces sliding-window rate limits, and routes payload data."
        },
        {
            "step": 3,
            "name": "Async Task Queue & Memory Broker",
            "tech": "Redis Broker + RQ Worker",
            "desc": "Offloads heavy background computations asynchronously to prevent main HTTP thread blocking."
        },
        {
            "step": 4,
            "name": "Core Intelligence & Hybrid RRF Engine",
            "tech": "BM25 Search + pgvector Embeddings",
            "desc": "Executes hybrid term frequency scoring and semantic vector similarity search."
        },
        {
            "step": 5,
            "name": "Relational Storage & Audit Vault",
            "tech": "PostgreSQL Database",
            "desc": "Persists structured user profiles, match score breakdowns, and execution logs."
        }
    ]

    # File & Folder Directory Structure Tree
    file_tree = [
        "📁 project-root/",
        "├── 📁 app/",
        "│   ├── 📄 main.py               # FastAPI entry point & middleware router",
        "│   ├── 📁 core/",
        "│   │   ├── 📄 security.py       # JWT token verification & password hashing",
        "│   │   └── 📄 config.py         # App environment variables & settings",
        "│   ├── 📁 models/",
        "│   │   └── 📄 schemas.py        # SQLAlchemy relational ORM models",
        "│   ├── 📁 services/",
        "│   │   ├── 📄 retrieval.py      # BM25 + Vector Search + RRF Engine",
        "│   │   └── 📄 llm_explainer.py  # AI gap explanation generator",
        "│   └── 📁 routers/",
        "│       └── 📄 match_api.py      # REST endpoint routes",
        "├── 📁 workers/",
        "│   └── 📄 task_worker.py        # Redis background async worker process",
        "├── 📄 Dockerfile                # Multi-stage production container build",
        "├── 📄 docker-compose.yml        # Orchestrates API, Redis, and PostgreSQL",
        "└── 📄 requirements.txt"
    ]

    what_it_does = (
        f"This project ({title}) implements an enterprise-grade software architecture "
        f"tailored to demonstrate production mastery of {tech_str}.\n\n"
        f"Core Architectural Goals:\n"
        f"• Scalable Data Pipeline: High-throughput async ingestion and parsing built for resilience under high concurrency.\n"
        f"• State Isolation & JWT Security: Multi-tenant role isolation and secure bearer token verification.\n"
        f"• Non-Blocking Background Queue: Offloads heavy data processing asynchronously via Redis background workers.\n"
        f"• Automated Test Coverage: Comprehensive Pytest suite covering unit, integration, and API contract specs."
    )

    implementation_phases = [
        {
            "phase": "Phase 1: Architecture Blueprint & Database Schema",
            "details": "Initialize repository structure, set up SQLAlchemy 2.0 ORM models, define Pydantic schemas, and configure PostgreSQL connection pools."
        },
        {
            "phase": "Phase 2: Core Processing Logic & Async Worker Queue",
            "details": "Implement non-blocking background queue workers with Redis and RQ. Build core retrieval scoring algorithms and exception handling."
        },
        {
            "phase": "Phase 3: Frontend Interface & State Management Hooks",
            "details": "Develop responsive UI components in Next.js, implement JWT token authentication state hooks, and build real-time status polling."
        },
        {
            "phase": "Phase 4: Multi-Container Orchestration & CI/CD Pipeline",
            "details": "Write Dockerfile and docker-compose.yml for API, Redis, and DB containers. Set up automated GitHub Actions CI workflow for unit testing."
        }
    ]

    pro_features = [
        {
            "feature": "⚡ Distributed Redis Rate Limiter Middleware",
            "benefit": "Protects public API endpoints against DDoS attacks and brute-force traffic by enforcing sliding window limits."
        },
        {
            "feature": "📊 Real-time Health Metrics & Prometheus Exporter",
            "benefit": "Exposes /health and /metrics telemetry endpoints for observability in Grafana dashboards."
        },
        {
            "feature": "🛡️ Automated Dead-Letter Queue (DLQ) Fallback",
            "benefit": "Captures failed background jobs, logs stack trace diagnostics, and allows 1-click manual job retries."
        }
    ]

    resume_bullets = [
        f"• Designed and deployed {title} using {tech_str}, processing 1,000+ async requests/min with sub-100ms API latency.",
        f"• Implemented non-blocking background task queue architecture with Redis, reducing API response times by 45%.",
        f"• Architected normalized PostgreSQL database schemas and integrated Docker multi-container deployment via GitHub Actions CI/CD.",
        f"• Built comprehensive unit and integration test suite achieving 90%+ code coverage using Pytest."
    ]

    return {
        "title": title,
        "description": sanitize_title(req.description),
        "tech_stack": tech_list,
        "what_it_does": what_it_does,
        "architecture_nodes": architecture_nodes,
        "file_tree": file_tree,
        "implementation_phases": implementation_phases,
        "pro_features": pro_features,
        "resume_bullets": resume_bullets
    }
