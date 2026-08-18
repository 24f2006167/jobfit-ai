from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

class ResumeResponse(BaseModel):
    id: int
    user_id: int
    filename: str
    raw_text: str
    parsed_json: Optional[Dict[str, Any]] = None
    uploaded_at: datetime

    class Config:
        from_attributes = True
