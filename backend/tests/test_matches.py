import io

def test_full_matching_flow(client):
    # 1. Signup & Login
    client.post("/auth/signup", json={"email": "jobseeker@example.com", "password": "pass"})
    login = client.post("/auth/login", json={"email": "jobseeker@example.com", "password": "pass"}).json()
    token = login["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Upload text resume
    file_content = b"Senior Software Developer specializing in Python, FastAPI, Docker, and PostgreSQL database optimizations."
    resume_res = client.post(
        "/resumes",
        headers=headers,
        files={"file": ("resume.txt", io.BytesIO(file_content), "text/plain")}
    )
    assert resume_res.status_code == 201
    resume_id = resume_res.json()["id"]

    # 3. Create Job
    job_res = client.post(
        "/jobs",
        headers=headers,
        json={
            "title": "Backend Python Developer",
            "company": "Tech Corp",
            "description": "Seeking Python Developer with experience in FastAPI, Docker, and PostgreSQL."
        }
    )
    assert job_res.status_code == 201
    job_id = job_res.json()["id"]

    # 4. Trigger match
    match_res = client.post(
        "/matches",
        headers=headers,
        json={"resume_id": resume_id, "job_id": job_id}
    )
    assert match_res.status_code == 202
    match_id = match_res.json()["id"]

    # 5. Fetch match result
    get_match = client.get(f"/matches/{match_id}", headers=headers)
    assert get_match.status_code == 200
    match_data = get_match.json()
    assert match_data["status"] in ["PENDING", "PROCESSING", "COMPLETED"]
