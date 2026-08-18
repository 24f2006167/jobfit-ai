SAMPLE_RESUME = """
John Doe
Email: john.doe@example.com | Phone: (555) 123-4567
LinkedIn: linkedin.com/in/johndoe | GitHub: github.com/johndoe

Summary:
Full-stack software engineer with 4+ years of experience building high-scale distributed systems.

Technical Skills:
Python, FastAPI, TypeScript, React, Next.js, PostgreSQL, Redis, Docker, AWS, Git, CI/CD

Professional Experience:
Senior Software Engineer - Acme Corp (2022 - Present)
- Architected and deployed 15+ microservices with FastAPI and PostgreSQL, reducing latency by 45%.
- Spearheaded database migration to Redis caching, scaling throughput to 5,000 req/s.
- Optimized Next.js web application performance, achieving a 99/100 Google Lighthouse score.

Education:
B.S. in Computer Science - University of California
"""

def test_ats_evaluation(client):
    # 1. Signup & Login
    client.post("/auth/signup", json={"email": "atsuser@example.com", "password": "securepassword"})
    login = client.post("/auth/login", json={"email": "atsuser@example.com", "password": "securepassword"}).json()
    token = login["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Evaluate ATS
    response = client.post(
        "/ats/evaluate",
        json={
            "raw_text": SAMPLE_RESUME,
            "target_role": "Senior Full Stack Engineer"
        },
        headers=headers
    )
    assert response.status_code == 200
    data = response.json()
    assert "overall_score" in data
    assert data["overall_score"] >= 70
    assert data["contact_audit"]["has_email"] is True
    assert data["contact_audit"]["has_phone"] is True
    assert data["contact_audit"]["has_linkedin"] is True
    assert data["contact_audit"]["has_github"] is True
    assert len(data["detected_skills"]) > 0
    assert len(data["strong_action_verbs_found"]) > 0
    assert len(data["scores_breakdown"]) == 4
