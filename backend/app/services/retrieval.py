import re
import numpy as np
from typing import List, Tuple, Dict, Any
from rank_bm25 import BM25Okapi

SYNONYMS = {
    "postgres": "postgresql",
    "js": "javascript",
    "ts": "typescript",
    "py": "python",
    "k8s": "kubernetes",
    "node": "nodejs",
    "reactjs": "react",
    "nextjs": "next",
}

def tokenize(text: str) -> List[str]:
    """Tokenize, normalize, and map tech synonyms."""
    raw_tokens = re.findall(r'\w+', text.lower())
    return [SYNONYMS.get(t, t) for t in raw_tokens]

def compute_bm25_score(resume_text: str, job_text: str) -> float:
    """Compute BM25 / term-overlap similarity score between resume text and job description."""
    resume_tokens = tokenize(resume_text)
    job_tokens = tokenize(job_text)

    if not resume_tokens or not job_tokens:
        return 0.0

    sentences = [tokenize(s) for s in re.split(r'[.\n]+', resume_text) if tokenize(s)]
    if not sentences:
        sentences = [resume_tokens]

    bm25 = BM25Okapi(sentences)
    scores = bm25.get_scores(job_tokens)
    max_bm25 = float(np.max(scores)) if len(scores) > 0 else 0.0

    resume_token_set = set(resume_tokens)
    unique_job_tokens = set(job_tokens)
    overlap = len(unique_job_tokens.intersection(resume_token_set))
    overlap_ratio = overlap / len(unique_job_tokens) if unique_job_tokens else 0.0

    combined = (overlap_ratio * 0.75) + (min(max_bm25 / 4.0, 1.0) * 0.25)
    return float(min(max(combined, 0.0), 1.0))

def compute_simple_embedding(text: str, dim: int = 128) -> List[float]:
    """Deterministic text embedding vector generator."""
    vec = np.zeros(dim, dtype=np.float32)
    tokens = tokenize(text)
    if not tokens:
        return vec.tolist()
    for token in tokens:
        val = sum(ord(c) for c in token)
        idx = val % dim
        vec[idx] += 1.0
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return vec.tolist()

def cosine_similarity(vec1: List[float], vec2: List[float]) -> float:
    """Calculate cosine similarity between two vector lists."""
    v1 = np.array(vec1, dtype=np.float32)
    v2 = np.array(vec2, dtype=np.float32)
    if len(v1) == 0 or len(v2) == 0 or len(v1) != len(v2):
        return 0.0
    norm1 = np.linalg.norm(v1)
    norm2 = np.linalg.norm(v2)
    if norm1 == 0 or norm2 == 0:
        return 0.0
    return float(np.dot(v1, v2) / (norm1 * norm2))

def compute_ats_score_and_breakdown(resume_text: str, job_text: str, match_score: float) -> Tuple[float, str, Dict[str, float]]:
    """
    Computes ATS Compatibility Score, Strength Rating, and detailed sub-score breakdown.
    """
    # 1. Keyword density sub-score
    resume_tokens = set(tokenize(resume_text))
    job_tokens = set(tokenize(job_text))
    common = resume_tokens.intersection(job_tokens)
    keyword_density = round((len(common) / max(len(job_tokens), 1)) * 100.0, 1)

    # 2. Metric & Impact density (checking for numbers %, $, quantitative achievements)
    numbers = re.findall(r'\b\d+%\b|\$\d+|\b\d+\b', resume_text)
    impact_metrics = min(len(numbers) * 12.0, 95.0)

    # 3. Technical Depth / Tool Alignment
    tech_keywords = ["python", "javascript", "typescript", "react", "fastapi", "docker", "sql", "git", "aws", "node"]
    found_tech = [t for t in tech_keywords if t in resume_text.lower()]
    tool_alignment = min(len(found_tech) * 15.0, 95.0)

    # 4. Overall ATS Score
    raw_ats = (match_score * 0.4) + (keyword_density * 0.3) + (impact_metrics * 0.15) + (tool_alignment * 0.15)
    ats_score = round(min(max(raw_ats, 15.0), 96.0), 1)

    # Rating label
    if match_score >= 75.0:
        strength_rating = "Strong Match"
    elif match_score >= 50.0:
        strength_rating = "Moderate Fit"
    else:
        strength_rating = "Needs Work"

    breakdown = {
        "skills_match": round(match_score, 1),
        "keyword_density": min(keyword_density * 1.5, 95.0),
        "impact_metrics": round(impact_metrics, 1),
        "tool_alignment": round(tool_alignment, 1)
    }

    return ats_score, strength_rating, breakdown

def hybrid_rrf_match_score(resume_text: str, job_text: str, k: int = 60) -> Tuple[float, float, float, float]:
    """
    Computes hybrid match score combining BM25 keyword retrieval and Vector Cosine Similarity
    via Reciprocal Rank Fusion (RRF).
    Returns (final_score_0_to_100, bm25_score, vector_score, rrf_score)
    """
    bm25_val = compute_bm25_score(resume_text, job_text)
    
    emb1 = compute_simple_embedding(resume_text)
    emb2 = compute_simple_embedding(job_text)
    vec_val = cosine_similarity(emb1, emb2)
    
    rank_bm25 = 1.0 if bm25_val > 0.4 else (2.0 if bm25_val > 0.2 else 5.0)
    rank_vec = 1.0 if vec_val > 0.6 else (2.0 if vec_val > 0.3 else 5.0)
    
    rrf_bm25 = 1.0 / (k + rank_bm25)
    rrf_vec = 1.0 / (k + rank_vec)
    rrf_total = rrf_bm25 + rrf_vec
    
    raw_combined = (bm25_val * 0.6) + (vec_val * 0.4)
    final_score = round(min(max(raw_combined * 100.0, 10.0), 98.0), 1)
    
    return final_score, bm25_val, vec_val, rrf_total

def rank_jobs_for_resume(resume_text: str, jobs: List[Any]) -> List[Dict[str, Any]]:
    """
    Ranks a list of Job objects against a resume text, returning an ordered list with match scores & strength ratings.
    """
    results = []
    for job in jobs:
        score, _, _, _ = hybrid_rrf_match_score(resume_text, job.description)
        ats, rating, _ = compute_ats_score_and_breakdown(resume_text, job.description, score)
        
        # Missing skills extraction
        from app.services.llm import extract_skills_from_text
        resume_skills = set(extract_skills_from_text(resume_text))
        job_skills = set(extract_skills_from_text(job.description))
        missing = sorted(list(job_skills - resume_skills))

        results.append({
            "job": job,
            "match_score": score,
            "ats_score": ats,
            "strength_rating": rating,
            "missing_skills": missing[:5]
        })

    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results
