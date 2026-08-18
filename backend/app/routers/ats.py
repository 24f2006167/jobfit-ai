from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.models.resume import Resume
from app.core.security import get_optional_current_user
from app.schemas.ats import ATSCheckRequest, ATSCheckResponse
from app.services.ats_engine import analyze_ats_compliance

router = APIRouter(prefix="/ats", tags=["ats"])

@router.post("/evaluate", response_model=ATSCheckResponse)
def evaluate_resume_ats(
    request: ATSCheckRequest,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    raw_text = request.raw_text
    
    if request.resume_id:
        if not current_user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Please log in to access saved resumes."
            )
        resume_obj = db.query(Resume).filter(
            Resume.id == request.resume_id,
            Resume.user_id == current_user.id
        ).first()
        if not resume_obj:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
        raw_text = resume_obj.raw_text

    if not raw_text or not raw_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid resume or paste your resume text to evaluate."
        )

    analysis_result = analyze_ats_compliance(raw_text, request.target_role)
    return analysis_result
