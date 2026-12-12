import datetime
import io
import pytest

from app.config import settings
from app.core.security import create_access_token
from app.models.job import Job
from app.models.match import Match
from app.models.resume import Resume
from app.models.user import User


def _signup_and_login(client, email: str, password: str = "StrongPass123!"):
    signup_res = client.post("/auth/signup", json={"email": email, "password": password})
    assert signup_res.status_code == 201, signup_res.text
    login_res = client.post("/auth/login", json={"email": email, "password": password})
    assert login_res.status_code == 200, login_res.text
    token = login_res.json()["access_token"]
    return signup_res.json(), {"Authorization": f"Bearer {token}"}


def test_unauthenticated_endpoints_blocked(client):
    protected_requests = [
        ("GET", "/auth/me", None),
        ("GET", "/resumes", None),
        ("POST", "/resumes/text", {"raw_text": "Python engineer", "filename": "r.txt"}),
        ("GET", "/jobs", None),
        ("POST", "/jobs", {"title": "Dev", "description": "Python role"}),
        ("GET", "/matches", None),
        ("POST", "/matches", {"resume_id": 1, "job_id": 1}),
        ("POST", "/projects/blueprint", {"title": "P", "description": "D", "tech_stack": ["Python"]}),
        ("POST", "/projects/regenerate", {"resume_id": 1, "job_id": 1}),
    ]
    for method, path, payload in protected_requests:
        res = client.request(method, path, json=payload)
        assert res.status_code == 401, f"{method} {path} returned {res.status_code}"


def test_jwt_tampering_and_expiry_rejected(client):
    user_info, headers = _signup_and_login(client, "jwtcheck@example.com")

    # Forged / tampered token
    tampered = headers["Authorization"] + "tampered"
    res_tampered = client.get("/auth/me", headers={"Authorization": tampered})
    assert res_tampered.status_code == 401

    # Expired token
    expired_token = create_access_token(
        data={"sub": user_info["email"], "id": user_info["id"]},
        expires_delta=datetime.timedelta(minutes=-5),
    )
    res_expired = client.get("/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert res_expired.status_code == 401


def test_auth_normalization_password_bounds_and_bcrypt_hash(client, db_session):
    res = client.post("/auth/signup", json={"email": "  Alice@Example.COM ", "password": "ValidPassword1!"})
    assert res.status_code == 201
    assert res.json()["email"] == "alice@example.com"

    # Case-insensitive duplicate signup must be blocked
    dup = client.post("/auth/signup", json={"email": "alice@example.com", "password": "ValidPassword1!"})
    assert dup.status_code == 400

    # Mixed-case login succeeds
    login = client.post("/auth/login", json={"email": "ALICE@EXAMPLE.COM", "password": "ValidPassword1!"})
    assert login.status_code == 200

    # Password stored with bcrypt hash, never plaintext
    db_user = db_session.query(User).filter(User.email == "alice@example.com").first()
    assert db_user is not None
    assert db_user.password_hash != "ValidPassword1!"
    assert db_user.password_hash.startswith("$2")

    # Password bounds enforced
    too_short = client.post("/auth/signup", json={"email": "short@example.com", "password": "abc"})
    assert too_short.status_code == 422
    too_long = client.post("/auth/signup", json={"email": "long@example.com", "password": "x" * 129})
    assert too_long.status_code == 422


def test_cross_tenant_idor_resumes_matches_and_ats(client, db_session):
    _, headers_a = _signup_and_login(client, "tenant_a@example.com")
    _, headers_b = _signup_and_login(client, "tenant_b@example.com")

    # Tenant A creates a resume, custom job, and match directly/via API
    r_a = client.post(
        "/resumes/text",
        headers=headers_a,
        json={"raw_text": "Python FastAPI Docker PostgreSQL engineer", "filename": "a_resume.txt"},
    )
    assert r_a.status_code == 201
    resume_a_id = r_a.json()["id"]

    j_a = client.post(
        "/jobs",
        headers=headers_a,
        json={
            "title": "Backend Engineer",
            "company": "Acme",
            "description": "Python FastAPI Docker",
            "url": "https://example.com/jobs/123",
        },
    )
    assert j_a.status_code == 201
    job_a_id = j_a.json()["id"]

    m_a = client.post("/matches", headers=headers_a, json={"resume_id": resume_a_id, "job_id": job_a_id})
    assert m_a.status_code == 202
    match_a_id = m_a.json()["id"]

    # Tenant B cannot read or delete Tenant A's resume
    assert client.get(f"/resumes/{resume_a_id}", headers=headers_b).status_code == 404
    assert client.delete(f"/resumes/{resume_a_id}", headers=headers_b).status_code == 404

    # Tenant B cannot read, create against, or delete Tenant A's matches/resources
    assert client.get(f"/matches/{match_a_id}", headers=headers_b).status_code == 404
    assert client.delete(f"/matches/{match_a_id}", headers=headers_b).status_code == 404
    assert client.post("/matches", headers=headers_b, json={"resume_id": resume_a_id, "job_id": job_a_id}).status_code == 404
    assert client.post("/ats/evaluate", headers=headers_b, json={"resume_id": resume_a_id}).status_code == 404
    assert client.post("/projects/regenerate", headers=headers_b, json={"resume_id": resume_a_id, "job_id": job_a_id}).status_code == 404
    assert client.get(f"/jobs/find-best/{resume_a_id}", headers=headers_b).status_code == 404

    # Ensure Tenant A's data is still intact
    assert db_session.query(Resume).filter(Resume.id == resume_a_id).first() is not None
    assert db_session.query(Match).filter(Match.id == match_a_id).first() is not None


def test_job_delete_ownership_and_corpus_protection(client, db_session):
    _, headers_a = _signup_and_login(client, "owner_a@example.com")
    _, headers_b = _signup_and_login(client, "other_b@example.com")

    # Insert a verified corpus job directly (non user_input)
    corpus_job = Job(
        source="greenhouse",
        title="Staff Platform Engineer",
        company="Stripe",
        location="Bengaluru, India",
        country="India",
        experience_level="Senior",
        url="https://boards.greenhouse.io/stripe/jobs/1",
        description="Distributed systems, Go, Kubernetes",
        is_active=True,
    )
    db_session.add(corpus_job)
    db_session.commit()
    db_session.refresh(corpus_job)

    # User A creates a custom job (even attempting to spoof source="greenhouse")
    created = client.post(
        "/jobs",
        headers=headers_a,
        json={
            "title": "Custom Role",
            "company": "MyCo",
            "description": "Python FastAPI",
            "source": "greenhouse",
            "url": "https://myco.example/careers/1",
        },
    )
    assert created.status_code == 201
    custom_job = created.json()
    assert custom_job["source"] == "user_input"

    # Neither user can delete a corpus job
    assert client.delete(f"/jobs/{corpus_job.id}", headers=headers_a).status_code == 403
    assert client.delete(f"/jobs/{corpus_job.id}", headers=headers_b).status_code == 403

    # User B cannot delete User A's custom job
    assert client.delete(f"/jobs/{custom_job['id']}", headers=headers_b).status_code == 403

    # User A CAN delete User A's own custom job
    assert client.delete(f"/jobs/{custom_job['id']}", headers=headers_a).status_code == 200


@pytest.mark.parametrize(
    "bad_url",
    [
        "javascript:alert(1)",
        "JAVASCRIPT:alert(document.cookie)",
        "data:text/html,<script>alert(1)</script>",
        "file:///etc/passwd",
        "vbscript:msgbox(1)",
    ],
)
def test_job_rejects_dangerous_url_schemes(client, bad_url):
    _, headers = _signup_and_login(client, f"xss_{abs(hash(bad_url))}@example.com")
    res = client.post(
        "/jobs",
        headers=headers,
        json={
            "title": "Security Test Role",
            "company": "TestCo",
            "description": "Python FastAPI",
            "url": bad_url,
        },
    )
    assert res.status_code == 422


def test_upload_sanitization_magic_bytes_and_size_limits(client):
    _, headers = _signup_and_login(client, "uploader@example.com")

    # Path traversal filename must be stripped to basename
    traversal_res = client.post(
        "/resumes",
        headers=headers,
        files={"file": ("../../etc/passwd.txt", io.BytesIO(b"Python FastAPI developer resume"), "text/plain")},
    )
    assert traversal_res.status_code == 201
    assert traversal_res.json()["filename"] == "passwd.txt"
    assert ".." not in traversal_res.json()["filename"]
    assert "/" not in traversal_res.json()["filename"]

    traversal_text = client.post(
        "/resumes/text",
        headers=headers,
        json={"raw_text": "Python FastAPI developer", "filename": "../../../evil/resume.txt"},
    )
    assert traversal_text.status_code == 201
    assert traversal_text.json()["filename"] == "resume.txt"

    # Disallowed extension rejected
    bad_ext = client.post(
        "/resumes",
        headers=headers,
        files={"file": ("payload.html", io.BytesIO(b"<script>alert(1)</script>"), "text/html")},
    )
    assert bad_ext.status_code == 400

    # Fake PDF without %PDF- magic bytes rejected on /resumes and /ats/upload-evaluate
    fake_pdf = client.post(
        "/resumes",
        headers=headers,
        files={"file": ("fake.pdf", io.BytesIO(b"MZ_NOT_A_REAL_PDF_CONTENT"), "application/pdf")},
    )
    assert fake_pdf.status_code == 400

    fake_ats_pdf = client.post(
        "/ats/upload-evaluate",
        files={"file": ("fake.pdf", io.BytesIO(b"<svg onload=alert(1)>"), "application/pdf")},
    )
    assert fake_ats_pdf.status_code == 400

    # Oversized upload (> MAX_UPLOAD_BYTES) rejected with 413
    oversized_bytes = b"A" * (settings.MAX_UPLOAD_BYTES + 64)
    too_big_resume = client.post(
        "/resumes",
        headers=headers,
        files={"file": ("huge.txt", io.BytesIO(oversized_bytes), "text/plain")},
    )
    assert too_big_resume.status_code == 413

    too_big_ats = client.post(
        "/ats/upload-evaluate",
        files={"file": ("huge.txt", io.BytesIO(oversized_bytes), "text/plain")},
    )
    assert too_big_ats.status_code == 413

    # Oversized text payloads rejected with 413
    huge_text = "x" * (settings.MAX_TEXT_LENGTH + 10)
    assert client.post("/resumes/text", headers=headers, json={"raw_text": huge_text}).status_code == 413
    assert client.post("/ats/evaluate", json={"raw_text": huge_text}).status_code == 413
    assert client.post("/jobs", headers=headers, json={"title": "Huge", "description": huge_text}).status_code == 413


def test_security_headers_and_cors_policy(client):
    health = client.get("/health", headers={"Origin": "https://evil.example"})
    assert health.status_code == 200
    assert health.headers.get("x-content-type-options") == "nosniff"
    assert health.headers.get("x-frame-options") == "DENY"
    assert health.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert health.headers.get("cache-control") == "no-store"
    assert health.headers.get("access-control-allow-origin") != "https://evil.example"
    assert health.headers.get("access-control-allow-origin") != "*"

    allowed = client.get("/health", headers={"Origin": "http://localhost:3001"})
    assert allowed.status_code == 200
    assert allowed.headers.get("access-control-allow-origin") == "http://localhost:3001"


def test_production_rejects_weak_secret_key():
    from app.config import Settings

    with pytest.raises(ValueError):
        Settings(ENVIRONMENT="production", SECRET_KEY="dev-only-insecure-secret-change-before-production")

    with pytest.raises(ValueError):
        Settings(ENVIRONMENT="production", SECRET_KEY="short")

    valid = Settings(ENVIRONMENT="production", SECRET_KEY="a" * 32)
    assert valid.ENVIRONMENT == "production"


def test_auth_rate_limiting_enforced(client, monkeypatch):
    from app.core.rate_limit import rate_limiter

    rate_limiter.reset()
    monkeypatch.setattr(settings, "AUTH_RATE_LIMIT_PER_MIN", 2)
    monkeypatch.setattr(settings, "RATE_LIMIT_ENABLED", True)

    try:
        # First 2 requests are allowed by limiter (401 invalid creds)
        r1 = client.post("/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
        r2 = client.post("/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
        assert r1.status_code == 401
        assert r2.status_code == 401

        # 3rd request within window must trigger 429
        r3 = client.post("/auth/login", json={"email": "nobody@example.com", "password": "wrong"})
        assert r3.status_code == 429
        assert int(r3.headers.get("retry-after", "0")) >= 1
    finally:
        rate_limiter.reset()


def test_worker_hides_internal_exception_details(db_session, monkeypatch):
    from app import worker

    # Create dummy match referencing missing/crashing analysis
    match_obj = Match(user_id=1, resume_id=1, job_id=1, status="PENDING")
    db_session.add(match_obj)
    db_session.commit()
    db_session.refresh(match_obj)

    class _DummySession:
        def __init__(self, real_session):
            self._s = real_session

        def query(self, *args, **kwargs):
            return self._s.query(*args, **kwargs)

        def commit(self):
            return self._s.commit()

        def close(self):
            pass

    monkeypatch.setattr(worker, "SessionLocal", lambda: _DummySession(db_session))
    monkeypatch.setattr(
        worker,
        "hybrid_rrf_match_score",
        lambda *args, **kwargs: (_ for _ in ()).throw(RuntimeError("sensitive-db-dsn-secret")),
    )

    # Seed matching resume & job so worker enters try block and calls hybrid_rrf_match_score
    resume = Resume(user_id=1, filename="r.txt", raw_text="Python FastAPI developer", parsed_json={})
    job = Job(source="user_input", title="Dev", company="Co", description="Python", is_active=True)
    db_session.add_all([resume, job])
    db_session.commit()
    match_obj.resume_id = resume.id
    match_obj.job_id = job.id
    db_session.commit()

    worker.process_match_task(match_obj.id)
    db_session.refresh(match_obj)
    assert match_obj.status == "FAILED"
    assert "sensitive-db-dsn-secret" not in (match_obj.error_message or "")
    assert "internal processing error" in (match_obj.error_message or "").lower()
