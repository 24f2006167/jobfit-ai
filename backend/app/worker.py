import asyncio
import traceback
from sqlalchemy.orm import Session
from app.database import SessionLocal
from app.models.match import Match
from app.models.resume import Resume
from app.models.job import Job
from app.services.retrieval import hybrid_rrf_match_score, compute_ats_score_and_breakdown
from app.services.llm import analyze_match_with_llm

def process_match_task(match_id: int):
    """
    Background worker job for processing resume-to-job match.
    Runs hybrid retrieval scoring, ATS scoring, multi-metric strength calculation, and LLM project recommendations.
    """
    db: Session = SessionLocal()
    try:
        match_obj = db.query(Match).filter(Match.id == match_id).first()
        if not match_obj:
            print(f"Worker Error: Match id {match_id} not found.")
            return

        match_obj.status = "PROCESSING"
        db.commit()

        resume_obj = db.query(Resume).filter(Resume.id == match_obj.resume_id).first()
        job_obj = db.query(Job).filter(Job.id == match_obj.job_id).first()

        if not resume_obj or not job_obj:
            match_obj.status = "FAILED"
            match_obj.error_message = "Resume or Job record missing"
            db.commit()
            return

        # 1. Compute hybrid match score
        final_score, bm25_val, vec_val, rrf_val = hybrid_rrf_match_score(
            resume_obj.raw_text, job_obj.description
        )

        # 2. Compute ATS score, strength rating, and multi-metric breakdown
        ats_score, strength_rating, score_breakdown = compute_ats_score_and_breakdown(
            resume_obj.raw_text, job_obj.description, final_score
        )

        # 3. Run LLM explanation & project recommendation analysis
        try:
            loop = asyncio.get_event_loop()
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)

        missing_skills, recommended_projects, explanation = loop.run_until_complete(
            analyze_match_with_llm(resume_obj.raw_text, job_obj.description, final_score)
        )

        # 4. Update DB record
        match_obj.score = final_score
        match_obj.ats_score = ats_score
        match_obj.strength_rating = strength_rating
        match_obj.missing_skills = missing_skills
        match_obj.recommended_projects = recommended_projects
        match_obj.score_breakdown = score_breakdown
        match_obj.explanation = explanation
        match_obj.status = "COMPLETED"
        db.commit()
        print(f"Match task {match_id} COMPLETED with score {final_score}% and ATS {ats_score}%")

    except Exception as e:
        print(f"Worker Error processing match {match_id}: {e}")
        traceback.print_exc()
        if 'match_obj' in locals() and match_obj:
            match_obj.status = "FAILED"
            match_obj.error_message = str(e)
            db.commit()
    finally:
        db.close()
