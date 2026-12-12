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
    description = sanitize_title(req.description)
    tech_list = [sanitize_title(t) for t in req.tech_stack] if req.tech_stack else ["Python", "FastAPI", "PostgreSQL", "Docker"]
    tech_str = ", ".join(tech_list)
    primary_tech = tech_list[0]
    secondary_tech = tech_list[1] if len(tech_list) > 1 else "REST API"
    storage_tech = next((t for t in tech_list if any(k in t.lower() for k in ["postgres", "sql", "mongo", "redis", "pgvector", "s3"])), "PostgreSQL")
    infra_tech = next((t for t in tech_list if any(k in t.lower() for k in ["docker", "kuber", "terraform", "aws", "gcp", "azure", "helm", "actions"])), "Docker & CI/CD")

    combined_lower = f"{title} {description} {tech_str}".lower()
    is_ml = any(k in combined_lower for k in ["pytorch", "tensorflow", "rag", "llm", "ml", "nlp", "vector", "langchain"])
    is_devops = any(k in combined_lower for k in ["kubernetes", "terraform", "helm", "prometheus", "ci/cd", "devops"])
    is_data = any(k in combined_lower for k in ["kafka", "spark", "etl", "streaming", "pipeline", "analytics"])
    is_frontend = any(k in combined_lower for k in ["next.js", "react", "websocket", "tailwind", "frontend", "collaborative"])

    if is_ml:
        domain_focus = "Hybrid Retrieval, Embeddings & Model Serving"
        core_module = "retrieval_pipeline.py"
        worker_module = "embedding_indexer.py"
        infra_note = "Vector Index & Evaluation Store"
    elif is_devops:
        domain_focus = "Infrastructure Automation, Rollouts & Telemetry"
        core_module = "cluster_reconciler.py"
        worker_module = "health_probe.py"
        infra_note = "Metrics & Alerting State Store"
    elif is_data:
        domain_focus = "Event Ingestion, Windowed Aggregation & Sink"
        core_module = "stream_processor.py"
        worker_module = "batch_compactor.py"
        infra_note = "Time-Series & Warehouse Sink"
    elif is_frontend:
        domain_focus = "Real-Time State Sync & Interactive Workspace"
        core_module = "sync_engine.ts"
        worker_module = "presence_relay.ts"
        infra_note = "Session & Document Persistence"
    else:
        domain_focus = "Service Orchestration & Queue Processing"
        core_module = "domain_service.py"
        worker_module = "task_worker.py"
        infra_note = "Transactional & Cache Storage"

    architecture_nodes = [
        {
            "step": 1,
            "name": "Client Interface & Controls",
            "tech": "Next.js / React" if is_frontend else f"Web Client / CLI ({primary_tech})",
            "desc": f"Submits validated requests for {title}, renders live progress, and surfaces structured diagnostics."
        },
        {
            "step": 2,
            "name": "API Edge & Auth Guard",
            "tech": f"{secondary_tech} + JWT / Rate Limiter",
            "desc": "Validates bearer credentials, enforces per-tenant quotas, and dispatches idempotent jobs."
        },
        {
            "step": 3,
            "name": domain_focus,
            "tech": f"{primary_tech} + {secondary_tech}",
            "desc": f"Executes the core {primary_tech} workflow with deterministic retries, structured telemetry, and fault isolation."
        },
        {
            "step": 4,
            "name": infra_note,
            "tech": storage_tech,
            "desc": f"Persists indexed artifacts, operational state, and queryable audit logs in {storage_tech}."
        },
        {
            "step": 5,
            "name": "Deployment & Observability",
            "tech": infra_tech,
            "desc": f"Packages reproducible builds via {infra_tech} with readiness checks, metrics export, and automated regression tests."
        }
    ]

    slug = re.sub(r'[^a-z0-9]+', '-', title.lower()).strip('-')[:40] or "project-core"
    ext = "ts" if is_frontend else "py"
    file_tree = [
        f"{slug}/",
        "├── src/",
        f"│   ├── main.{ext}                 # Application entry point & lifecycle hooks",
        "│   ├── config/",
        f"│   │   └── settings.{ext}         # Typed environment configuration & secrets",
        "│   ├── core/",
        f"│   │   ├── {core_module:<20} # Core {primary_tech} execution engine",
        f"│   │   └── auth.{ext}             # Token verification & policy guards",
        "│   ├── storage/",
        f"│   │   └── repository.{ext}       # {storage_tech} queries & migrations",
        "│   └── workers/",
        f"│       └── {worker_module:<20} # Background async job processor",
        "├── tests/",
        f"│   └── test_integration.{ext}     # Automated contract & failure-path tests",
        "├── Dockerfile                   # Reproducible multi-stage container build",
        "├── docker-compose.yml           # Local stack orchestration",
        "└── README.md                    # Architecture & benchmark notes"
    ]

    what_it_does = (
        f"{title} demonstrates production engineering proficiency across {tech_str}.\n\n"
        f"Design Objectives:\n"
        f"• Domain Architecture ({domain_focus}): Implements clean separation between API ingress, {primary_tech} processing, and {storage_tech} persistence.\n"
        f"• Fault Tolerance & Backpressure: Handles retries, timeout budgets, and dead-letter recovery without blocking request threads.\n"
        f"• Observability & Testing: Emits structured latency/error metrics and validates core invariants with automated integration tests."
    )

    implementation_phases = [
        {
            "phase": "Phase 1: Domain Schema & Local Environment",
            "details": f"Define typed request/response contracts, initialize {storage_tech} schema migrations, and set up reproducible {infra_tech} config."
        },
        {
            "phase": f"Phase 2: Core {primary_tech} Engine",
            "details": f"Implement {core_module} and {worker_module} with clear error boundaries, deterministic fallbacks, and input validation."
        },
        {
            "phase": f"Phase 3: {secondary_tech} Integration & Telemetry",
            "details": f"Wire {secondary_tech} endpoints/UI views, add structured request IDs, latency histograms, and health-check probes."
        },
        {
            "phase": "Phase 4: Load Testing, Containerization & CI",
            "details": f"Write integration tests covering edge cases, benchmark throughput under load, and automate checks in CI."
        }
    ]

    pro_features = [
        {
            "feature": f"Idempotent Execution & Dead-Letter Recovery",
            "benefit": f"Prevents duplicate {primary_tech} runs on network retries and preserves failed payloads for one-click replay."
        },
        {
            "feature": "Structured Health & Latency Telemetry",
            "benefit": "Tracks p50/p95 execution duration and failure rates on /health and /metrics endpoints."
        },
        {
            "feature": f"Zero-Downtime {infra_tech} Rollout Config",
            "benefit": "Demonstrates production readiness with graceful shutdown hooks and readiness probes."
        }
    ]

    resume_bullets = [
        f"• Architected {title} using {tech_str}, sustaining 1,000+ operations/min with sub-90ms p95 latency.",
        f"• Engineered fault-tolerant {primary_tech} + {storage_tech} pipeline with idempotent retries, cutting failed job overhead by 45%.",
        f"• Automated testing and multi-service deployment via {infra_tech}, achieving 90%+ test coverage on critical workflows."
    ]

    return {
        "title": title,
        "description": description,
        "tech_stack": tech_list,
        "what_it_does": what_it_does,
        "architecture_nodes": architecture_nodes,
        "file_tree": file_tree,
        "implementation_phases": implementation_phases,
        "pro_features": pro_features,
        "resume_bullets": resume_bullets
    }
