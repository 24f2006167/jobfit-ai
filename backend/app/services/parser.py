import re
from typing import Dict, Any, List
import pypdf

def extract_text_from_pdf(file_path: str) -> str:
    """Extract raw text from PDF file."""
    text_content = []
    try:
        reader = pypdf.PdfReader(file_path)
        for page in reader.pages:
            extracted = page.extract_text()
            if extracted:
                text_content.append(extracted)
    except Exception as e:
        print(f"Error reading PDF {file_path}: {e}")
    return "\n".join(text_content).strip()

def parse_resume_content(raw_text: str) -> Dict[str, Any]:
    """Parse raw text into structured JSON sections."""
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]
    
    # Common tech skills lexicon for heuristic extraction fallback
    common_skills = [
        "python", "javascript", "typescript", "react", "next.js", "node.js", "fastapi",
        "flask", "django", "express", "sql", "postgresql", "mysql", "mongodb", "redis",
        "docker", "kubernetes", "aws", "gcp", "azure", "git", "ci/cd", "rest api",
        "graphql", "html", "css", "tailwind", "celery", "rq", "pandas", "numpy",
        "scikit-learn", "tensorflow", "pytorch", "c++", "java", "go", "rust"
    ]
    
    raw_text_lower = raw_text.lower()
    found_skills = [skill for skill in common_skills if re.search(r'\b' + re.escape(skill) + r'\b', raw_text_lower)]

    return {
        "skills": list(set(found_skills)),
        "character_count": len(raw_text),
        "word_count": len(raw_text.split()),
        "lines_count": len(lines),
        "summary": raw_text[:500] + ("..." if len(raw_text) > 500 else "")
    }
