import json
import re
import httpx
from typing import Tuple, List, Dict, Any
from app.config import settings

def extract_skills_from_text(text: str) -> List[str]:
    """Extract common tech & domain skills using boundary-safe regex patterns."""
    common_keywords = [
        "python", "javascript", "typescript", "react", "next.js", "node.js", "express",
        "fastapi", "flask", "django", "sql", "postgresql", "mysql", "mongodb", "redis",
        "docker", "kubernetes", "terraform", "aws", "gcp", "azure", "ci/cd", "git",
        "rest api", "graphql", "microservices", "unit testing", "system design", "html", "css",
        "tailwind", "celery", "rq", "pandas", "numpy", "scikit-learn", "pytorch", "tensorflow",
        "nlp", "machine learning", "deep learning", "rag", "langchain", "kafka", "spark",
        "agile", "scrum", "c++", "java", "golang", "go", "rust", "linux", "bash", "prometheus", "grafana"
    ]
    text_lower = text.lower()
    found = []
    for kw in common_keywords:
        pattern = r'(?<![a-z0-9])' + re.escape(kw) + r'(?![a-z0-9])'
        if re.search(pattern, text_lower):
            found.append(kw)
    return found

PROJECT_TEMPLATES = [
    {
        "title": "Real-time Async Task Pipeline with Redis & Worker Pools",
        "description": "Build a background queue processing system handling high-throughput PDF parsing, vector embedding generation, and status callbacks.",
        "tech_stack": ["Python", "FastAPI", "Redis", "RQ", "Docker"]
    },
    {
        "title": "Full-Stack Analytics Dashboard with Next.js & PostgreSQL",
        "description": "Implement a responsive analytics dashboard with server-side rendering, JWT auth, and interactive charts.",
        "tech_stack": ["Next.js", "React", "TypeScript", "PostgreSQL", "Tailwind CSS"]
    },
    {
        "title": "Microservices Auth & Token Lifecycle Gateway",
        "description": "Engineered secure API gateway providing OAuth2 Bearer token authentication, rate limiting, and password hashing.",
        "tech_stack": ["Python", "FastAPI", "JWT", "Redis", "Docker"]
    },
    {
        "title": "Semantic Vector Search Engine with pgvector",
        "description": "Create a hybrid BM25 + Vector similarity search service using Reciprocal Rank Fusion for fast semantic document retrieval.",
        "tech_stack": ["Python", "PostgreSQL", "NumPy", "FastAPI", "Docker"]
    },
    {
        "title": "Kubernetes Observability & Zero-Downtime CI/CD Platform",
        "description": "Automate containerized microservice deployments with Helm, Terraform, GitHub Actions, and Prometheus alerting.",
        "tech_stack": ["Kubernetes", "Docker", "Terraform", "CI/CD", "AWS"]
    }
]

def generate_fallback_analysis(resume_text: str, job_text: str, match_score: float) -> Tuple[List[str], List[Dict[str, Any]], str]:
    """Generate deterministic explanation, project recommendations, and missing skills when LLM key is absent or API fails."""
    resume_skills = set(extract_skills_from_text(resume_text))
    job_skills = set(extract_skills_from_text(job_text))

    missing = sorted(list(job_skills - resume_skills))
    matched = sorted(list(job_skills.intersection(resume_skills)))

    if not missing and job_skills:
        missing = ["System Tuning", "CI/CD Pipeline Automation"]
    elif not missing:
        missing = ["Domain Specific Knowledge", "Production Monitoring"]

    matched_str = ", ".join(matched[:5]) if matched else "core programming background"
    missing_str = ", ".join(missing[:5])

    # Score templates by overlap with missing skills
    missing_lower = {m.lower() for m in missing}
    scored_templates = sorted(
        PROJECT_TEMPLATES,
        key=lambda t: sum(1 for tech in t["tech_stack"] if tech.lower() in missing_lower),
        reverse=True,
    )
    recommended_projects = scored_templates[:2]

    explanation = (
        f"Based on our hybrid retrieval analysis, your resume matches {match_score}% of the target job requirements.\n\n"
        f"**Key Strengths:** You demonstrate solid coverage in core area(s): {matched_str}.\n\n"
        f"**Gaps & ATS Optimization:** The job posting explicitly highlights requirements not prominently found in your resume: {missing_str}.\n\n"
        f"**Actionable Recommendation:** Incorporate measurable achievements emphasizing {missing[0] if missing else 'missing domain skills'} "
        f"and build one of the recommended projects below to demonstrate hands-on production expertise."
    )

    return missing, recommended_projects, explanation

async def analyze_match_with_llm(resume_text: str, job_text: str, score: float) -> Tuple[List[str], List[Dict[str, Any]], str]:
    """Call LLM (OpenAI-compatible) or fallback to generate explanation, recommended projects, and missing skills."""
    if not settings.LLM_API_KEY:
        return generate_fallback_analysis(resume_text, job_text, score)

    prompt = f"""
You are an expert technical recruiter analyzing a resume match against a job description.
Resume Text:
{resume_text[:3000]}

Job Description:
{job_text[:3000]}

Current Match Score: {score}%

Please analyze the resume against the job description and respond strictly with valid JSON with these exact keys:
1. "missing_skills": array of strings (top 3 to 7 skills or tools present in the job description but missing or weak in the resume).
2. "recommended_projects": array of 2 objects, each having:
   - "title": string (actionable project title)
   - "description": string (1-2 sentence description of what to build)
   - "tech_stack": array of strings (key technologies used)
3. "explanation": string (a clear 3-paragraph plain-English explanation covering strengths, critical ATS skill gaps, and 2 actionable recommendations).

Return ONLY raw valid JSON. No markdown backticks.
"""

    headers = {
        "Authorization": f"Bearer {settings.LLM_API_KEY}",
        "Content-Type": "application/json"
    }
    payload = {
        "model": settings.LLM_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.3
    }

    url = f"{settings.LLM_BASE_URL.rstrip('/')}/chat/completions"

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code == 200:
                data = resp.json()
                content = data["choices"][0]["message"]["content"].strip()
                
                content = re.sub(r'^```json\s*', '', content, flags=re.MULTILINE)
                content = re.sub(r'^```\s*', '', content, flags=re.MULTILINE)
                content = re.sub(r'```$', '', content, flags=re.MULTILINE).strip()

                parsed = json.loads(content)
                missing_skills = parsed.get("missing_skills", [])
                recommended_projects = parsed.get("recommended_projects", PROJECT_TEMPLATES[:2])
                explanation = parsed.get("explanation", "")
                if missing_skills and explanation:
                    return missing_skills, recommended_projects, explanation
    except Exception as e:
        print(f"LLM API request exception: {e}")

    return generate_fallback_analysis(resume_text, job_text, score)
