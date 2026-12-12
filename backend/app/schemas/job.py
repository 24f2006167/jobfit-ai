from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional
from datetime import datetime
from urllib.parse import urlparse

class JobCreate(BaseModel):
    title: str
    company: Optional[str] = "Unknown Company"
    location: Optional[str] = "Remote"
    country: Optional[str] = "Global"
    experience_level: Optional[str] = "Entry Level"
    url: Optional[str] = None
    description: str
    source: Optional[str] = "user_input"
    post_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    is_active: Optional[bool] = True

    @field_validator("url")
    @classmethod
    def validate_safe_url(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        parsed = urlparse(cleaned)
        if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc:
            raise ValueError("Job URL must start with http:// or https://")
        return cleaned

class JobResponse(BaseModel):
    id: int
    title: str
    company: Optional[str] = None
    location: Optional[str] = "Remote"
    country: Optional[str] = "Global"
    experience_level: Optional[str] = "Entry Level"
    url: Optional[str] = None
    description: str
    source: Optional[str] = None
    post_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    is_active: bool = True
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
