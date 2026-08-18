import re
from typing import Dict, Any, List, Optional
import httpx
from app.config import settings

# Strong action verbs favored by ATS & tech recruiters
STRONG_ACTION_VERBS = [
    "accelerated", "achieved", "architected", "automated", "built", "centralized",
    "configured", "consolidated", "containerized", "created", "decreased", "delivered",
    "deployed", "designed", "developed", "engineered", "enhanced", "established",
    "executed", "expanded", "formulated", "generated", "implemented", "improved",
    "increased", "integrated", "launched", "lead", "led", "mentored", "migrated",
    "modernized", "optimized", "orchestrated", "overhauled", "pioneered", "reduced",
    "refactored", "resolved", "restructured", "scaled", "secured", "simplified",
    "spearheaded", "standardized", "streamlined", "transformed", "upgraded", "yielded"
]

WEAK_PASSIVE_PHRASES = [
    "worked on", "helped with", "responsible for", "assisted with", "participated in",
    "handled", "duties included", "familiar with", "involved in", "tried to", "tasked with"
]

COMMON_TECH_KEYWORDS = [
    "python", "javascript", "typescript", "react", "next.js", "node.js", "fastapi",
    "flask", "django", "express", "sql", "postgresql", "mysql", "mongodb", "redis",
    "docker", "kubernetes", "aws", "gcp", "azure", "git", "ci/cd", "rest api", "graphql",
    "tailwind", "html", "css", "pandas", "numpy", "scikit-learn", "tensorflow", "pytorch",
    "c++", "java", "go", "rust", "linux", "microservices", "unit testing", "agile", "devops",
    "nlp", "machine learning", "deep learning", "vector search", "llm", "rag", "kafka",
    "system design", "data structures", "algorithms"
]

def analyze_ats_compliance(raw_text: str, target_role: Optional[str] = None) -> Dict[str, Any]:
    """
    Comprehensive ATS (Applicant Tracking System) scoring algorithm.
    Evaluates format, impact metrics, keyword density, section headers, and parseability.
    """
    text_lower = raw_text.lower()
    words = re.findall(r'\b[a-zA-Z0-9_\+\#\.\-]+\b', raw_text)
    word_count = len(words)
    lines = [line.strip() for line in raw_text.splitlines() if line.strip()]

    # 1. Contact & Links Audit
    has_email = bool(re.search(r'[\w\.-]+@[\w\.-]+\.\w+', raw_text))
    has_phone = bool(re.search(r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', raw_text))
    has_linkedin = bool(re.search(r'linkedin\.com/in/[\w\-]+', text_lower) or "linkedin" in text_lower)
    has_github = bool(re.search(r'github\.com/[\w\-]+', text_lower) or "github" in text_lower)
    has_portfolio = bool("portfolio" in text_lower or "http" in text_lower)

    contact_score = 0
    if has_email: contact_score += 8
    if has_phone: contact_score += 6
    if has_linkedin: contact_score += 6
    if has_github or has_portfolio: contact_score += 5

    # 2. Section Structure Audit (Standard ATS Header recognition)
    section_checks = {
        "Experience / Work History": bool(re.search(r'\b(experience|work history|employment|professional experience|internships?)\b', text_lower)),
        "Education": bool(re.search(r'\b(education|academic background|degree|university|college|bachelor|master|b\.s|m\.s)\b', text_lower)),
        "Technical Skills": bool(re.search(r'\b(skills|technical skills|technologies|proficiencies|tech stack)\b', text_lower)),
        "Projects": bool(re.search(r'\b(projects|personal projects|open source|key projects|featured projects)\b', text_lower)),
        "Summary / Profile": bool(re.search(r'\b(summary|profile|about me|professional summary|objective)\b', text_lower))
    }
    
    sections_found_count = sum(1 for v in section_checks.values() if v)
    structure_score = min(25, int((sections_found_count / 4.0) * 25))

    # 3. Impact & Quantifiable Metrics (0-25)
    # Search for numbers, percentages, currency, multipliers (e.g., 40%, $50k, 10x, 500ms, 1,000 users)
    metric_matches = re.findall(r'(\d+[\.,]?\d*\s*(%|\$|k|m|ms|s|x|users|req/s|fps|times|hours|days|million|thousand))', text_lower)
    number_matches = re.findall(r'\b\d{2,}\b', raw_text)
    metric_count = len(metric_matches) + len(number_matches)

    # Search for strong action verbs
    found_action_verbs = []
    for verb in STRONG_ACTION_VERBS:
        if re.search(r'\b' + verb + r'\b', text_lower):
            found_action_verbs.append(verb)
    found_action_verbs = list(set(found_action_verbs))

    # Weak passive phrases
    found_weak_phrases = []
    for phrase in WEAK_PASSIVE_PHRASES:
        if phrase in text_lower:
            found_weak_phrases.append(phrase)

    # Score impact
    impact_score = 0
    if len(found_action_verbs) >= 8:
        impact_score += 12
    elif len(found_action_verbs) >= 4:
        impact_score += 8
    else:
        impact_score += max(2, len(found_action_verbs) * 2)

    if metric_count >= 6:
        impact_score += 13
    elif metric_count >= 3:
        impact_score += 8
    elif metric_count >= 1:
        impact_score += 4

    # 4. Hard Skills & Keyword Density (0-25)
    detected_skills = []
    for skill in COMMON_TECH_KEYWORDS:
        if re.search(r'\b' + re.escape(skill) + r'\b', text_lower):
            detected_skills.append(skill)
    detected_skills = list(set(detected_skills))

    skill_count = len(detected_skills)
    if skill_count >= 15:
        skills_score = 25
    elif skill_count >= 10:
        skills_score = 20
    elif skill_count >= 6:
        skills_score = 15
    else:
        skills_score = max(5, skill_count * 2)

    # 5. Brevity & Formatting (0-25)
    # Ideal single/two-page tech resume word count is ~450 to 950 words
    formatting_score = 25
    if word_count < 250:
        formatting_score -= 10
    elif word_count < 380:
        formatting_score -= 5
    elif word_count > 1200:
        formatting_score -= 5

    if found_weak_phrases:
        formatting_score = max(5, formatting_score - min(10, len(found_weak_phrases) * 3))

    # Total ATS Score (0 - 100)
    total_ats_score = min(100, max(10, contact_score + structure_score + impact_score + skills_score + formatting_score - 25))

    # Red flags & suggestions
    red_flags = []
    recommendations = []

    if not has_email or not has_phone:
        red_flags.append("Missing essential contact details (Email / Phone number)")
        recommendations.append("Ensure your direct Email and Phone are clearly visible at the top header.")

    if not has_linkedin:
        recommendations.append("Add your custom LinkedIn URL (e.g. linkedin.com/in/username) in the contact section.")

    if not has_github and not has_portfolio:
        recommendations.append("Add a GitHub profile or Live Portfolio link to prove technical execution.")

    if metric_count < 3:
        red_flags.append("Low measurable impact: fewer than 3 quantifiable metrics found (% or numbers)")
        recommendations.append("Apply Google's XYZ formula: 'Accomplished [X], as measured by [Y] (e.g. 35% latency reduction), by doing [Z]'.")

    if len(found_action_verbs) < 5:
        red_flags.append("Weak action verb density across bullet points")
        recommendations.append("Begin every bullet point with a decisive action verb (e.g., 'Architected', 'Spearheaded', 'Engineered').")

    if found_weak_phrases:
        red_flags.append(f"Passive/weak phrasing detected: {', '.join(found_weak_phrases[:3])}")
        recommendations.append("Replace passive phrases like 'worked on' or 'helped with' with active leadership verbs.")

    if word_count < 350:
        red_flags.append("Resume content is sparse (under 350 words)")
        recommendations.append("Expand project and work experience bullet points with technical scope and architecture details.")

    if not section_checks.get("Technical Skills"):
        red_flags.append("No dedicated 'Technical Skills' section detected")
        recommendations.append("Add an explicit 'Technical Skills' header broken down by Languages, Frameworks, and Tools.")

    # Generate sample enhanced bullet points
    sample_improvements = [
        {
            "original": "Worked on backend APIs using FastAPI and helped database queries.",
            "improved": "Architected 12+ RESTful microservices in FastAPI with PostgreSQL, cutting query latency by 42% under high load.",
            "reason": "Replaces passive 'worked on' with 'Architected' and adds a quantifiable metric (42% latency cut)."
        },
        {
            "original": "Responsible for frontend UI in React and bug fixes.",
            "improved": "Engineered responsive Next.js/React frontend workflows and optimized client state, achieving a 98/100 Lighthouse performance score.",
            "reason": "Specifies technical scope and measurable quality index."
        }
    ]

    return {
        "overall_score": total_ats_score,
        "pass_probability": "High" if total_ats_score >= 80 else ("Moderate" if total_ats_score >= 60 else "Low"),
        "word_count": word_count,
        "line_count": len(lines),
        "target_role": target_role or "General Software / AI Engineer",
        "scores_breakdown": {
            "impact_and_metrics": {
                "score": min(25, impact_score),
                "max": 25,
                "label": "Impact & Quantifiable Metrics"
            },
            "section_structure": {
                "score": structure_score,
                "max": 25,
                "label": "ATS Section Standard & Layout"
            },
            "skills_and_keywords": {
                "score": skills_score,
                "max": 25,
                "label": "Tech Keywords & Skill Density"
            },
            "formatting_and_brevity": {
                "score": formatting_score,
                "max": 25,
                "label": "Brevity & ATS Parseability"
            }
        },
        "contact_audit": {
            "has_email": has_email,
            "has_phone": has_phone,
            "has_linkedin": has_linkedin,
            "has_github": has_github,
            "has_portfolio": has_portfolio
        },
        "detected_skills": detected_skills[:20],
        "strong_action_verbs_found": found_action_verbs[:12],
        "weak_phrases_found": found_weak_phrases,
        "quantifiable_metrics_count": metric_count,
        "red_flags": red_flags,
        "recommendations": recommendations,
        "sample_improvements": sample_improvements
    }
