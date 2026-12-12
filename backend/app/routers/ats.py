import io
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.orm import Session
import pypdf

from app.database import get_db
from app.config import settings
from app.models.user import User
from app.models.resume import Resume
from app.core.security import get_optional_current_user
from app.core.rate_limit import rate_limit
from app.schemas.ats import ATSCheckRequest, ATSCheckResponse
from app.services.ats_engine import analyze_ats_compliance

router = APIRouter(prefix="/ats", tags=["ats"])

@router.post(
    "/evaluate",
    response_model=ATSCheckResponse,
    dependencies=[Depends(rate_limit("ats_evaluate", lambda: settings.PUBLIC_ATS_RATE_LIMIT_PER_MIN))],
)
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
    if len(raw_text) > settings.MAX_TEXT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume text exceeds the maximum allowed length."
        )

    analysis_result = analyze_ats_compliance(raw_text, request.target_role)
    return analysis_result

@router.post(
    "/upload-evaluate",
    response_model=ATSCheckResponse,
    dependencies=[Depends(rate_limit("ats_upload", lambda: settings.PUBLIC_ATS_RATE_LIMIT_PER_MIN))],
)
async def upload_and_evaluate_resume_ats(
    file: UploadFile = File(...),
    target_role: Optional[str] = Form(None)
):
    filename = (file.filename or "").lower()
    if not filename.endswith((".pdf", ".txt")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF (.pdf) and Text (.txt) files are supported."
        )

    content = await file.read(settings.MAX_UPLOAD_BYTES + 1)
    if len(content) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Uploaded file exceeds the 5 MB size limit."
        )

    raw_text = ""

    if filename.endswith(".pdf"):
        if not content.lstrip().startswith(b"%PDF-"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid PDF file header."
            )
        try:
            pdf_file = io.BytesIO(content)
            reader = pypdf.PdfReader(pdf_file)
            extracted_pages = []
            for page in reader.pages:
                txt = page.extract_text()
                if txt:
                    extracted_pages.append(txt)
            raw_text = "\n".join(extracted_pages).strip()
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Could not parse PDF content."
            )
    else:
        raw_text = content.decode("utf-8", errors="ignore").strip()

    if not raw_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract readable text from the uploaded resume."
        )
    if len(raw_text) > settings.MAX_TEXT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Extracted resume text exceeds the maximum allowed length."
        )

    analysis_result = analyze_ats_compliance(raw_text, target_role)
    return analysis_result
