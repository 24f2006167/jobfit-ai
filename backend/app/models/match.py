import datetime
from sqlalchemy import Column, Integer, Float, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.database import Base

class Match(Base):
    __tablename__ = "matches"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    resume_id = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=False)
    
    score = Column(Float, nullable=True)  # Overall match score 0 - 100
    ats_score = Column(Float, nullable=True)  # ATS compatibility score 0 - 100
    strength_rating = Column(String, nullable=True)  # "Strong Match", "Moderate Fit", "Needs Work"
    
    missing_skills = Column(JSON, nullable=True)  # List of missing skills
    recommended_projects = Column(JSON, nullable=True)  # List of dicts [{title, description, tech_stack}]
    score_breakdown = Column(JSON, nullable=True)  # Dict {skills_match, keyword_density, impact_metrics, tool_alignment}
    
    explanation = Column(Text, nullable=True)
    status = Column(String, default="PENDING")  # PENDING, PROCESSING, COMPLETED, FAILED
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None))

    user = relationship("User", back_populates="matches")
    resume = relationship("Resume", back_populates="matches")
    job = relationship("Job", back_populates="matches")
