from typing import Optional, List, Dict, Any
from pydantic import BaseModel

class ATSCheckRequest(BaseModel):
    resume_id: Optional[int] = None
    raw_text: Optional[str] = None
    target_role: Optional[str] = None

class ScoreCategory(BaseModel):
    score: int
    max: int
    label: str

class ContactAudit(BaseModel):
    has_email: bool
    has_phone: bool
    has_linkedin: bool
    has_github: bool
    has_portfolio: bool

class BulletImprovement(BaseModel):
    original: str
    improved: str
    reason: str

class ATSCheckResponse(BaseModel):
    overall_score: int
    pass_probability: str
    word_count: int
    line_count: int
    target_role: str
    scores_breakdown: Dict[str, ScoreCategory]
    contact_audit: ContactAudit
    detected_skills: List[str]
    strong_action_verbs_found: List[str]
    weak_phrases_found: List[str]
    quantifiable_metrics_count: int
    red_flags: List[str]
    recommendations: List[str]
    sample_improvements: List[BulletImprovement]
