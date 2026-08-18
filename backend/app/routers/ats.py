import io
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
import pypdf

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

@router.post("/upload-evaluate", response_model=ATSCheckResponse)
async def upload_and_evaluate_resume_ats(
    file: UploadFile = File(...),
    target_role: Optional[str] = Form(None)
):
    if not file.filename.endswith((".pdf", ".txt")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF (.pdf) and Text (.txt) files are supported."
        )

    content = await file.read()
    raw_text = ""

    if file.filename.endswith(".pdf"):
        try:
            pdf_file = io.BytesIO(content)
            reader = pypdf.PdfReader(pdf_file)
            extracted_pages = []
            for page in reader.pages:
                txt = page.extract_text()
                if txt:
                    extracted_pages.append(txt)
            raw_text = "\n".join(extracted_pages).strip()
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Could not parse PDF content: {str(e)}"
            )
    else:
        raw_text = content.decode("utf-8", errors="ignore").strip()

    if not raw_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract readable text from the uploaded resume."
        )

    analysis_result = analyze_ats_compliance(raw_text, target_role)
    return analysis_result
