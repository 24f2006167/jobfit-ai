from typing import List
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from sqlalchemy.orm import Session
import redis
from rq import Queue, Worker

from app.database import get_db
from app.config import settings
from app.models.user import User
from app.models.resume import Resume
from app.models.job import Job
from app.models.match import Match
from app.schemas.match import MatchRequest, MatchResponse
from app.core.security import get_current_user
from app.worker import process_match_task

router = APIRouter(prefix="/matches", tags=["matches"])

@router.post("", response_model=MatchResponse, status_code=status.HTTP_202_ACCEPTED)
def create_match(
    match_data: MatchRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume_obj = db.query(Resume).filter(Resume.id == match_data.resume_id, Resume.user_id == current_user.id).first()
    if not resume_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found or unauthorized")

    job_obj = db.query(Job).filter(Job.id == match_data.job_id).first()
    if not job_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    # Create pending match record
    match_obj = Match(
        user_id=current_user.id,
        resume_id=resume_obj.id,
        job_id=job_obj.id,
        status="PENDING"
    )
    db.add(match_obj)
    db.commit()
    db.refresh(match_obj)

    # Try Redis RQ background queue only if an active RQ worker is listening; otherwise run via FastAPI BackgroundTasks
    enqueued_rq = False
    try:
        r = redis.from_url(settings.REDIS_URL, socket_timeout=1)
        if r.ping() and len(Worker.all(connection=r)) > 0:
            q = Queue(connection=r)
            q.enqueue(process_match_task, match_obj.id)
            enqueued_rq = True
    except Exception as e:
        print(f"Redis queue unavailable ({e}), falling back to background thread execution.")

    if not enqueued_rq:
        background_tasks.add_task(process_match_task, match_obj.id)

    return match_obj

@router.get("", response_model=List[MatchResponse])
def list_matches(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Match).filter(Match.user_id == current_user.id).order_by(Match.created_at.desc()).all()

@router.get("/{match_id}", response_model=MatchResponse)
def get_match(
    match_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    match_obj = db.query(Match).filter(Match.id == match_id, Match.user_id == current_user.id).first()
    if not match_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match record not found")
    return match_obj

@router.delete("/{match_id}", status_code=status.HTTP_200_OK)
def delete_match(
    match_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    match_obj = db.query(Match).filter(Match.id == match_id, Match.user_id == current_user.id).first()
    if not match_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Match record not found")
    db.delete(match_obj)
    db.commit()
    return {"deleted": True, "id": match_id}
