from pydantic import BaseModel
from typing import Optional
from datetime import datetime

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

    class Config:
        from_attributes = True
