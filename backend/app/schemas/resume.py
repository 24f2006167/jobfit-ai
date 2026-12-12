from pydantic import BaseModel, ConfigDict
from typing import Optional, Dict, Any
from datetime import datetime

class ResumeTextCreate(BaseModel):
    filename: Optional[str] = "pasted-resume.txt"
    raw_text: str

class ResumeResponse(BaseModel):
    id: int
    user_id: int
    filename: str
    raw_text: str
    parsed_json: Optional[Dict[str, Any]] = None
    uploaded_at: datetime

    model_config = ConfigDict(from_attributes=True)
