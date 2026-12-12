import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, JSON, Boolean
from sqlalchemy.orm import relationship
from app.database import Base

class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    source = Column(String, default="user_input")
    title = Column(String, nullable=False, index=True)
    company = Column(String, nullable=True)
    location = Column(String, default="Remote")
    country = Column(String, default="Global")  # "India", "Global", "Remote"
    experience_level = Column(String, default="Entry Level")  # "Entry Level", "Mid Level", "Senior Level"
    url = Column(String, nullable=True)
    description = Column(Text, nullable=False)
    embedding = Column(JSON, nullable=True)
    
    post_date = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None))
    end_date = Column(DateTime, nullable=True)
    is_active = Column(Boolean, default=True)
    created_by_user_id = Column(Integer, nullable=True, index=True)
    
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None))

    matches = relationship("Match", back_populates="job", cascade="all, delete-orphan")
