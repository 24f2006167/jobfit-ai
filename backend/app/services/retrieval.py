import hashlib
import math
import re
from collections import Counter
from typing import Any, Dict, List, Tuple

import numpy as np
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
    "ml": "machine_learning",
    "ai": "artificial_intelligence",
    "golang": "go",
}

STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "have", "will", "your",
    "you", "are", "was", "were", "has", "had", "our", "their", "about", "into",
    "over", "such", "more", "than", "also", "been", "being", "who", "what", "when",
    "where", "which", "work", "working", "experience", "team", "role", "looking",
}


def tokenize(text: str) -> List[str]:
    """Tokenize, normalize, and map technical synonyms."""
    raw_tokens = re.findall(r'[a-z0-9\+\#\.]+', text.lower())
    normalized: List[str] = []
    for tok in raw_tokens:
        clean = tok.strip(".")
        if len(clean) < 2 or clean in STOPWORDS:
            continue
        normalized.append(SYNONYMS.get(clean, clean))
    return normalized


def _extract_ngrams(tokens: List[str]) -> List[str]:
    """Build unigrams plus adjacent bigrams for phrase-level matching."""
    features = list(tokens)
    for i in range(len(tokens) - 1):
        features.append(f"{tokens[i]}_{tokens[i + 1]}")
    return features


def compute_bm25_score(resume_text: str, job_text: str) -> float:
    """Compute BM25 + lexical term-coverage similarity score in [0, 1]."""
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

    combined = (overlap_ratio * 0.72) + (min(max_bm25 / 4.5, 1.0) * 0.28)
    return float(min(max(combined, 0.0), 1.0))


def compute_simple_embedding(text: str, dim: int = 256) -> List[float]:
    """
    Deterministic signed feature-hashing vector (blake2b) over unigrams & bigrams
    with sublinear TF weighting (1 + log(tf)), normalized to unit L2 length.
    """
    vec = np.zeros(dim, dtype=np.float32)
    tokens = tokenize(text)
    if not tokens:
        return vec.tolist()

    counts = Counter(_extract_ngrams(tokens))
    for feat, tf in counts.items():
        digest = hashlib.blake2b(feat.encode("utf-8"), digest_size=8).digest()
        val = int.from_bytes(digest, "little")
        idx = val % dim
        sign = 1.0 if ((val >> 8) & 1) == 0 else -1.0
        weight = 1.0 + math.log1p(tf)
        # Weight bigrams slightly higher than generic unigrams
        if "_" in feat:
            weight *= 1.15
        vec[idx] += sign * weight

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
    return float(max(0.0, np.dot(v1, v2) / (norm1 * norm2)))


def compute_ats_score_and_breakdown(
    resume_text: str, job_text: str, match_score: float
) -> Tuple[float, str, Dict[str, float]]:
    """Compute ATS compatibility score, fit label, and 4-metric sub-score breakdown."""
    resume_tokens = set(tokenize(resume_text))
    job_tokens = set(tokenize(job_text))
    common = resume_tokens.intersection(job_tokens)
    keyword_density = round((len(common) / max(len(job_tokens), 1)) * 100.0, 1)

    text_no_phones = re.sub(
        r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', ' ', resume_text
    )
    numbers = re.findall(r'\b\d+%\b|\$\d+|\b\d+(?:\.\d+)?x\b', text_no_phones.lower())
    impact_metrics = min(len(numbers) * 14.0, 95.0)

    tech_keywords = [
        "python", "javascript", "typescript", "react", "next.js", "fastapi", "django",
        "docker", "kubernetes", "sql", "postgresql", "redis", "git", "aws", "node.js", "ci/cd",
    ]
    found_tech = [
        t for t in tech_keywords
        if re.search(r'(?<![a-z0-9])' + re.escape(t) + r'(?![a-z0-9])', resume_text.lower())
    ]
    tool_alignment = min(len(found_tech) * 12.5, 95.0)

    raw_ats = (
        (match_score * 0.42)
        + (min(keyword_density * 1.4, 95.0) * 0.28)
        + (impact_metrics * 0.15)
        + (tool_alignment * 0.15)
    )
    ats_score = round(min(max(raw_ats, 15.0), 96.0), 1)

    if match_score >= 75.0:
        strength_rating = "Strong Match"
    elif match_score >= 50.0:
        strength_rating = "Moderate Fit"
    else:
        strength_rating = "Needs Work"

    breakdown = {
        "skills_match": round(match_score, 1),
        "keyword_density": round(min(keyword_density * 1.4, 95.0), 1),
        "impact_metrics": round(impact_metrics, 1),
        "tool_alignment": round(tool_alignment, 1),
    }

    return ats_score, strength_rating, breakdown


def hybrid_rrf_match_score(
    resume_text: str, job_text: str, k: int = 60
) -> Tuple[float, float, float, float]:
    """
    Compute hybrid match score combining BM25 lexical matching and 256-dim signed
    unigram/bigram TF-IDF cosine similarity via Reciprocal Rank Fusion (RRF).
    Returns (final_score_0_to_100, bm25_score, vector_score, rrf_score).
    """
    bm25_val = compute_bm25_score(resume_text, job_text)

    emb1 = compute_simple_embedding(resume_text)
    emb2 = compute_simple_embedding(job_text)
    vec_val = cosine_similarity(emb1, emb2)

    rank_bm25 = 1.0 if bm25_val > 0.35 else (2.0 if bm25_val > 0.18 else 5.0)
    rank_vec = 1.0 if vec_val > 0.45 else (2.0 if vec_val > 0.22 else 5.0)

    rrf_total = (1.0 / (k + rank_bm25)) + (1.0 / (k + rank_vec))

    raw_combined = (bm25_val * 0.58) + (vec_val * 0.42)
    final_score = round(min(max(raw_combined * 100.0, 10.0), 98.0), 1)

    return final_score, bm25_val, vec_val, rrf_total


def rank_jobs_for_resume(resume_text: str, jobs: List[Any], k: int = 60) -> List[Dict[str, Any]]:
    """
    Rank all Job objects against a resume using true corpus-wide Reciprocal Rank Fusion
    over BM25 scores and 256-dim vector cosine similarity.
    """
    from app.services.llm import extract_skills_from_text

    if not jobs:
        return []

    resume_emb = compute_simple_embedding(resume_text)
    resume_skills = set(extract_skills_from_text(resume_text))

    scored_rows = []
    for idx, job in enumerate(jobs):
        bm25_val = compute_bm25_score(resume_text, job.description)
        job_emb = compute_simple_embedding(f"{job.title}\n{job.description}")
        vec_val = cosine_similarity(resume_emb, job_emb)
        raw_combined = round(min(max(((bm25_val * 0.58) + (vec_val * 0.42)) * 100.0, 10.0), 98.0), 1)
        scored_rows.append({
            "idx": idx,
            "job": job,
            "bm25": bm25_val,
            "vec": vec_val,
            "match_score": raw_combined,
        })

    # Compute true corpus ranks for BM25 and Vector similarity
    bm25_order = sorted(range(len(scored_rows)), key=lambda i: scored_rows[i]["bm25"], reverse=True)
    vec_order = sorted(range(len(scored_rows)), key=lambda i: scored_rows[i]["vec"], reverse=True)
    bm25_ranks = {row_idx: rank + 1 for rank, row_idx in enumerate(bm25_order)}
    vec_ranks = {row_idx: rank + 1 for rank, row_idx in enumerate(vec_order)}

    results = []
    for i, row in enumerate(scored_rows):
        rrf_score = (1.0 / (k + bm25_ranks[i])) + (1.0 / (k + vec_ranks[i]))
        job = row["job"]
        score = row["match_score"]
        ats, rating, _ = compute_ats_score_and_breakdown(resume_text, job.description, score)

        job_skills = set(extract_skills_from_text(job.description))
        missing = sorted(list(job_skills - resume_skills))

        results.append({
            "job": job,
            "match_score": score,
            "ats_score": ats,
            "strength_rating": rating,
            "missing_skills": missing[:5],
            "_rrf": rrf_score,
        })

    # Sort primarily by fused RRF rank, breaking ties by continuous hybrid score
    results.sort(key=lambda x: (round(x["_rrf"], 6), x["match_score"]), reverse=True)
    for item in results:
        item.pop("_rrf", None)
    return results
