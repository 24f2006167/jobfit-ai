import io
from unittest.mock import patch


def _auth_headers(client, email="prouser@example.com", password="securepassword123"):
    client.post("/auth/signup", json={"email": email, "password": password})
    res = client.post("/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    token = res.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_resume_text_uppercase_and_delete(client):
    headers = _auth_headers(client, email="resumetest@example.com")

    # Uppercase .TXT file upload works
    up = client.post(
        "/resumes",
        headers=headers,
        files={"file": ("MY_RESUME.TXT", io.BytesIO(b"Python C++ CI/CD FastAPI PostgreSQL"), "text/plain")},
    )
    assert up.status_code == 201
    up_id = up.json()["id"]

    # Create resume from pasted text
    txt_res = client.post(
        "/resumes/text",
        headers=headers,
        json={"filename": "pasted-cv.txt", "raw_text": "React TypeScript Next.js Node.js Docker"},
    )
    assert txt_res.status_code == 201
    txt_id = txt_res.json()["id"]
    assert "react" in txt_res.json()["parsed_json"]["skills"]

    # Delete one resume
    del_res = client.delete(f"/resumes/{up_id}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["deleted"] is True

    # Confirm deleted resume returns 404 while the other remains
    assert client.get(f"/resumes/{up_id}", headers=headers).status_code == 404
    assert client.get(f"/resumes/{txt_id}", headers=headers).status_code == 200


def test_jobs_country_experience_and_corpus_search(client):
    headers = _auth_headers(client, email="jobtest@example.com")

    # Create India Senior job
    job_res = client.post(
        "/jobs",
        headers=headers,
        json={
            "title": "Senior Backend Architect",
            "company": "Acme India",
            "location": "Bengaluru, India",
            "description": "6+ years Python, FastAPI, PostgreSQL, Kubernetes, Redis.",
        },
    )
    assert job_res.status_code == 201
    created = job_res.json()
    assert created["country"] == "India"
    assert created["experience_level"] == "Senior Level"

    # Seeded corpus search with mocked live network scrapers returning realistic live payloads
    txt_res = client.post(
        "/resumes/text",
        headers=headers,
        json={"filename": "backend.txt", "raw_text": "Python FastAPI PostgreSQL Redis Docker SQL"},
    )
    resume_id = txt_res.json()["id"]

    import datetime
    now = datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)
    mock_remoteok = [
        {
            "source": "RemoteOK",
            "title": "Junior Python Backend Developer",
            "company": "RealTech Remote",
            "location": "Remote",
            "country": "Global",
            "experience_level": "Entry Level",
            "url": "https://remoteok.com/remote-jobs/example-1",
            "description": "Entry level Python developer with FastAPI and SQL experience.",
            "post_date": now,
            "end_date": now + datetime.timedelta(days=30),
            "is_active": True,
        }
    ]
    mock_remotive = [
        {
            "source": "Remotive",
            "title": "Senior Backend Engineer (India Remote)",
            "company": "CloudScale Systems",
            "location": "Bengaluru, India",
            "country": "India",
            "experience_level": "Senior Level",
            "url": "https://remotive.com/remote-jobs/example-2",
            "description": "Python, FastAPI, Redis, PostgreSQL distributed systems.",
            "post_date": now,
            "end_date": now + datetime.timedelta(days=30),
            "is_active": True,
        }
    ]

    with patch("app.services.job_scraper.fetch_real_india_jobs_from_greenhouse", return_value=[]), patch(
        "app.services.job_scraper.fetch_real_india_jobs_from_lever", return_value=[]
    ), patch("app.services.job_scraper.fetch_real_live_jobs_from_remoteok", return_value=mock_remoteok), patch(
        "app.services.job_scraper.fetch_real_live_jobs_from_jobicy", return_value=[]
    ), patch("app.services.job_scraper.fetch_real_live_jobs_from_remotive", return_value=mock_remotive), patch(
        "app.services.job_scraper.fetch_real_live_jobs_from_arbeitnow", return_value=[]
    ):
        corpus_res = client.post("/jobs/corpus-search", headers=headers, json={"resume_id": resume_id})

    from app.services.job_scraper import classify_country
    assert classify_country("Indiana, USA") == "Global"
    assert classify_country("Bengaluru, India") == "India"

    assert corpus_res.status_code == 200
    items = corpus_res.json()
    assert len(items) >= 2
    # Verify India & Entry/Mid/Senior classification persisted properly
    countries = {item["job"]["country"] for item in items}
    levels = {item["job"]["experience_level"] for item in items}
    assert "India" in countries
    assert len(levels) >= 2

    # Delete custom job
    del_job = client.delete(f"/jobs/{created['id']}", headers=headers)
    assert del_job.status_code == 200


def test_ats_dynamic_bullets_role_and_years_exclusion(client):
    resume_without_metrics = """
    Alex Rivera
    alex@example.com | (415) 555-9821
    linkedin.com/in/alexrivera | github.com/alexrivera

    Summary:
    Software engineer experienced from 2021 to 2025 in web and backend development.

    Technical Skills:
    Python, C++, Next.js, CI/CD, PostgreSQL, FastAPI, Docker

    Experience:
    Software Engineer (2022 - 2025)
    - Worked on payment API endpoints and database schema updates.
    - Responsible for frontend checkout components and bug triage.
    """
    # Years (2021, 2022, 2025) should NOT be counted as quantifiable metrics
    res_backend = client.post(
        "/ats/evaluate",
        json={"raw_text": resume_without_metrics, "target_role": "Backend Software Engineer"},
    )
    assert res_backend.status_code == 200
    data_backend = res_backend.json()
    assert data_backend["quantifiable_metrics_count"] == 0
    assert "c++" in data_backend["detected_skills"]
    assert "ci/cd" in data_backend["detected_skills"]
    assert "next.js" in data_backend["detected_skills"]
    # Dynamic bullet enhancer must rewrite actual lines from the user's resume
    originals = " ".join(item["original"] for item in data_backend["sample_improvements"]).lower()
    assert "payment api endpoints" in originals or "frontend checkout" in originals

    # Role differentiation: DevOps role expects Kubernetes/Terraform/AWS which are absent
    res_devops = client.post(
        "/ats/evaluate",
        json={"raw_text": resume_without_metrics, "target_role": "DevOps & Cloud Systems Engineer"},
    )
    assert res_devops.status_code == 200
    data_devops = res_devops.json()
    assert data_devops["scores_breakdown"]["skills_and_keywords"]["score"] < data_backend["scores_breakdown"]["skills_and_keywords"]["score"]

    # Case-insensitive upload-evaluate (.TXT)
    up_ats = client.post(
        "/ats/upload-evaluate",
        files={"file": ("RESUME.TXT", io.BytesIO(resume_without_metrics.encode("utf-8")), "text/plain")},
        data={"target_role": "Backend Software Engineer"},
    )
    assert up_ats.status_code == 200
    assert up_ats.json()["overall_score"] == data_backend["overall_score"]


def test_projects_tailored_blueprint_and_match_delete(client):
    headers = _auth_headers(client, email="projtest@example.com")

    bp = client.post(
        "/projects/blueprint",
        headers=headers,
        json={
            "title": "Multi-Stage Kubernetes Deployment Pipeline",
            "description": "Zero-downtime rolling updates with Terraform and Prometheus.",
            "tech_stack": ["Kubernetes", "Terraform", "Docker", "Prometheus"],
        },
    )
    assert bp.status_code == 200
    bp_data = bp.json()
    assert "Kubernetes" in bp_data["what_it_does"]
    assert any("cluster_reconciler" in line for line in bp_data["file_tree"])
    assert any("Kubernetes" in b for b in bp_data["resume_bullets"])

    # Match creation + deletion
    res = client.post(
        "/resumes/text",
        headers=headers,
        json={"filename": "cv.txt", "raw_text": "Python FastAPI Docker"},
    ).json()
    job = client.post(
        "/jobs",
        headers=headers,
        json={"title": "Python Engineer", "company": "TestCo", "description": "Python FastAPI Redis"},
    ).json()

    match_obj = client.post("/matches", headers=headers, json={"resume_id": res["id"], "job_id": job["id"]}).json()
    del_match = client.delete(f"/matches/{match_obj['id']}", headers=headers)
    assert del_match.status_code == 200
    assert client.get(f"/matches/{match_obj['id']}", headers=headers).status_code == 404


def test_match_falls_back_when_redis_has_zero_workers(client):
    headers = _auth_headers(client, email="workerfallback@example.com")
    res = client.post(
        "/resumes/text",
        headers=headers,
        json={"filename": "cv.txt", "raw_text": "Python FastAPI PostgreSQL Docker"},
    ).json()
    job = client.post(
        "/jobs",
        headers=headers,
        json={"title": "Python Engineer", "company": "TestCo", "description": "Python FastAPI PostgreSQL"},
    ).json()

    class FakeRedis:
        def ping(self):
            return True

    with patch("app.routers.matches.redis.from_url", return_value=FakeRedis()), patch(
        "app.routers.matches.Worker.all", return_value=[]
    ), patch("app.routers.matches.BackgroundTasks.add_task") as mock_add_task:
        resp = client.post("/matches", headers=headers, json={"resume_id": res["id"], "job_id": job["id"]})
        assert resp.status_code == 202
        assert mock_add_task.called
