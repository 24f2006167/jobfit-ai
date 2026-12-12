from pydantic import BaseModel, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime
from app.schemas.resume import ResumeResponse
from app.schemas.job import JobResponse

class MatchRequest(BaseModel):
    resume_id: int
    job_id: int

class MatchResponse(BaseModel):
    id: int
    user_id: int
    resume_id: int
    job_id: int
    score: Optional[float] = None
    ats_score: Optional[float] = None
    strength_rating: Optional[str] = None
    missing_skills: Optional[List[str]] = []
    recommended_projects: Optional[List[Dict[str, Any]]] = []
    score_breakdown: Optional[Dict[str, Any]] = None
    explanation: Optional[str] = None
    status: str
    error_message: Optional[str] = None
    created_at: datetime
    resume: Optional[ResumeResponse] = None
    job: Optional[JobResponse] = None

    model_config = ConfigDict(from_attributes=True)

class CorpusJobMatch(BaseModel):
    job: JobResponse
    match_score: float
    ats_score: float
    strength_rating: str
    missing_skills: List[str]
