import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.database import get_db
from app.models.user import User
from app.models.job import Job
from app.models.resume import Resume
from app.schemas.job import JobCreate, JobResponse
from app.schemas.match import CorpusJobMatch
from app.core.security import get_current_user
from app.services.retrieval import compute_simple_embedding, hybrid_rrf_match_score, rank_jobs_for_resume
from app.services.job_scraper import fetch_all_real_live_jobs

router = APIRouter(prefix="/jobs", tags=["jobs"])

def seed_live_jobs_if_empty(db: Session):
    active_count = db.query(Job).filter(Job.is_active == True).count()
    if active_count == 0:
        live_data = fetch_all_real_live_jobs()
        for j in live_data:
            emb = compute_simple_embedding(f"{j['title']}\n{j['description']}")
            job_obj = Job(
                source=j["source"],
                title=j["title"],
                company=j["company"],
                location=j["location"],
                url=j["url"],
                description=j["description"],
                embedding=emb,
                post_date=j["post_date"],
                end_date=j["end_date"],
                is_active=True
            )
            db.add(job_obj)
        db.commit()

class CorpusSearchRequest(BaseModel):
    resume_id: int

@router.post("/fetch-live", response_model=List[JobResponse])
def fetch_live_jobs_endpoint(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Triggers real-time fetching of 100% live active job postings from public APIs."""
    live_data = fetch_all_real_live_jobs()
    created_jobs = []
    
    for j in live_data:
        existing = db.query(Job).filter(Job.title == j["title"], Job.company == j["company"]).first()
        if not existing:
            emb = compute_simple_embedding(f"{j['title']}\n{j['description']}")
            job_obj = Job(
                source=j["source"],
                title=j["title"],
                company=j["company"],
                location=j["location"],
                url=j["url"],
                description=j["description"],
                embedding=emb,
                post_date=j["post_date"],
                end_date=j["end_date"],
                is_active=True
            )
            db.add(job_obj)
            db.commit()
            db.refresh(job_obj)
            created_jobs.append(job_obj)
        else:
            existing.is_active = True
            existing.post_date = j["post_date"]
            existing.end_date = j["end_date"]
            existing.url = j["url"]
            existing.location = j["location"]
            existing.description = j["description"]
            db.commit()
            created_jobs.append(existing)
            
    now = datetime.datetime.utcnow()
    return db.query(Job).filter(Job.is_active == True, (Job.end_date == None) | (Job.end_date >= now)).order_by(Job.post_date.desc()).all()

@router.post("/corpus-search", response_model=List[CorpusJobMatch])
def search_job_corpus(
    req: CorpusSearchRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    seed_live_jobs_if_empty(db)
    resume_obj = db.query(Resume).filter(Resume.id == req.resume_id, Resume.user_id == current_user.id).first()
    if not resume_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")

    now = datetime.datetime.utcnow()
    active_jobs = db.query(Job).filter(Job.is_active == True, (Job.end_date == None) | (Job.end_date >= now)).all()
    ranked = rank_jobs_for_resume(resume_obj.raw_text, active_jobs)
    return ranked

@router.post("", response_model=JobResponse, status_code=status.HTTP_201_CREATED)
def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not job_data.title.strip() or not job_data.description.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Job title and description are required."
        )

    now = datetime.datetime.utcnow()
    embedding_vec = compute_simple_embedding(f"{job_data.title}\n{job_data.description}")

    job_obj = Job(
        source=job_data.source or "user_input",
        title=job_data.title.strip(),
        company=job_data.company.strip() if job_data.company else "Unknown Company",
        location=job_data.location or "Remote",
        url=job_data.url,
        description=job_data.description.strip(),
        embedding=embedding_vec,
        post_date=job_data.post_date or now,
        end_date=job_data.end_date or (now + datetime.timedelta(days=30)),
        is_active=True
    )
    db.add(job_obj)
    db.commit()
    db.refresh(job_obj)
    return job_obj

@router.get("", response_model=List[JobResponse])
def list_jobs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    seed_live_jobs_if_empty(db)
    now = datetime.datetime.utcnow()
    return db.query(Job).filter(Job.is_active == True, (Job.end_date == None) | (Job.end_date >= now)).order_by(Job.post_date.desc()).all()

@router.get("/find-best/{resume_id}", response_model=JobResponse)
def find_best_matching_job(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    seed_live_jobs_if_empty(db)

    resume_obj = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")

    now = datetime.datetime.utcnow()
    active_jobs = db.query(Job).filter(Job.is_active == True, (Job.end_date == None) | (Job.end_date >= now)).all()
    if not active_jobs:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active jobs available")

    best_job = None
    best_score = -1.0

    for job in active_jobs:
        score, _, _, _ = hybrid_rrf_match_score(resume_obj.raw_text, job.description)
        if score > best_score:
            best_score = score
            best_job = job

    if not best_job:
        best_job = active_jobs[0]

    return best_job

@router.get("/{job_id}", response_model=JobResponse)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    job_obj = db.query(Job).filter(Job.id == job_id).first()
    if not job_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job posting not found")
    return job_obj
