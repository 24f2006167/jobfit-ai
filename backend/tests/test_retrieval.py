from app.services.retrieval import compute_bm25_score, compute_simple_embedding, cosine_similarity, hybrid_rrf_match_score

def test_bm25_similarity():
    resume = "Experienced Senior Python Software Engineer with FastAPI, PostgreSQL, Redis, and Docker background."
    job_high = "Looking for Senior Python Backend Engineer with FastAPI, PostgreSQL, and Redis."
    job_low = "Marketing Coordinator for Social Media campaigns and Graphic Design."

    score_high = compute_bm25_score(resume, job_high)
    score_low = compute_bm25_score(resume, job_low)

    assert score_high > score_low

def test_hybrid_rrf_scoring():
    resume = "Full-stack developer skilled in Next.js, React, TypeScript, Python, FastAPI, and Postgres."
    job = "We need a Full Stack Developer with React, TypeScript, Python, and PostgreSQL expertise."

    score, bm25, vec, rrf = hybrid_rrf_match_score(resume, job)
    assert 0 <= score <= 100
    assert score > 50.0  # High relevance match score
