import os
import uuid
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.config import settings
from app.models.user import User
from app.models.resume import Resume
from app.schemas.resume import ResumeResponse, ResumeTextCreate
from app.core.security import get_current_user
from app.services.parser import extract_text_from_pdf, parse_resume_content

router = APIRouter(prefix="/resumes", tags=["resumes"])

@router.post("", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    raw_filename = os.path.basename(file.filename or "resume.txt").strip() or "resume.txt"
    filename = raw_filename[:255]
    filename_lower = filename.lower()
    if not filename_lower.endswith((".pdf", ".txt")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF (.pdf) and Text (.txt) files are allowed."
        )

    content = await file.read(settings.MAX_UPLOAD_BYTES + 1)
    if len(content) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Uploaded file exceeds the 5 MB size limit."
        )

    file_ext = os.path.splitext(filename)[1].lower()
    if file_ext == ".pdf" and not content.lstrip().startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF file header."
        )

    unique_filename = f"{uuid.uuid4().hex}{file_ext}"
    saved_path = os.path.join(settings.UPLOAD_DIR, unique_filename)

    with open(saved_path, "wb") as f:
        f.write(content)

    if file_ext == ".pdf":
        raw_text = extract_text_from_pdf(saved_path)
    else:
        raw_text = content.decode("utf-8", errors="ignore")

    if not raw_text.strip():
        if os.path.exists(saved_path):
            os.remove(saved_path)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not extract readable text from the uploaded file."
        )

    if len(raw_text) > settings.MAX_TEXT_LENGTH:
        if os.path.exists(saved_path):
            os.remove(saved_path)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Extracted resume text exceeds the maximum allowed length."
        )

    parsed_json = parse_resume_content(raw_text)

    resume_obj = Resume(
        user_id=current_user.id,
        filename=filename,
        file_path=saved_path,
        raw_text=raw_text,
        parsed_json=parsed_json
    )
    db.add(resume_obj)
    db.commit()
    db.refresh(resume_obj)
    return resume_obj

@router.post("/text", response_model=ResumeResponse, status_code=status.HTTP_201_CREATED)
def create_resume_from_text(
    payload: ResumeTextCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    raw_text = (payload.raw_text or "").strip()
    if not raw_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume text cannot be empty."
        )
    if len(raw_text) > settings.MAX_TEXT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume text exceeds the maximum allowed length."
        )

    filename = os.path.basename((payload.filename or "pasted-resume.txt").strip()).strip() or "pasted-resume.txt"
    filename = filename[:255]
    parsed_json = parse_resume_content(raw_text)

    resume_obj = Resume(
        user_id=current_user.id,
        filename=filename,
        file_path=None,
        raw_text=raw_text,
        parsed_json=parsed_json
    )
    db.add(resume_obj)
    db.commit()
    db.refresh(resume_obj)
    return resume_obj

@router.get("", response_model=List[ResumeResponse])
def list_resumes(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return db.query(Resume).filter(Resume.user_id == current_user.id).order_by(Resume.uploaded_at.desc()).all()

@router.get("/{resume_id}", response_model=ResumeResponse)
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume_obj = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    return resume_obj

@router.delete("/{resume_id}", status_code=status.HTTP_200_OK)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    resume_obj = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume_obj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found")
    if resume_obj.file_path and os.path.exists(resume_obj.file_path):
        try:
            os.remove(resume_obj.file_path)
        except OSError:
            pass
    db.delete(resume_obj)
    db.commit()
    return {"deleted": True, "id": resume_id}
