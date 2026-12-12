import datetime
import html
import re
from concurrent.futures import ThreadPoolExecutor
from typing import Any, Dict, List

import httpx

TECH_TITLE_RE = re.compile(
    r'\b(engineer|developer|software|sde|backend|frontend|full.?stack|data|ml|ai|machine learning|devops|sre|cloud|security|platform|architect|qa|test|analytics|intern|programmer)\b',
    re.I,
)
INDIA_LOC_RE = re.compile(
    r'\b(india|bengaluru|bangalore|hyderabad|mumbai|pune|gurgaon|gurugram|noida|chennai|kolkata|delhi|ind)\b',
    re.I,
)

HTTP_HEADERS = {"User-Agent": "JobFit-Career-Indexer/2.0 (httpx)"}


def _utc_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)


def clean_html(raw_html: str) -> str:
    """Decode HTML entities, strip tags, and normalize whitespace."""
    if not raw_html:
        return ""
    unescaped = html.unescape(raw_html)
    text = re.sub(r'<[^>]+>', ' ', unescaped)
    text = html.unescape(text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text


def parse_iso_date(date_str: Any) -> datetime.datetime:
    """Parse ISO or unix date safely into naive UTC datetime."""
    if not date_str:
        return _utc_now()
    try:
        if isinstance(date_str, (int, float)):
            return datetime.datetime.fromtimestamp(date_str, tz=datetime.timezone.utc).replace(tzinfo=None)
        clean_str = str(date_str).split('+')[0].replace('Z', '').strip()
        return datetime.datetime.fromisoformat(clean_str)
    except Exception:
        return _utc_now()


def classify_experience_level(text: str) -> str:
    """Classify role experience level into Entry Level, Mid Level, or Senior Level."""
    txt = text.lower()
    if re.search(r'\b(senior|sr\.?|staff|principal|lead|director|manager|architect|5\+|6\+|7\+)\b', txt):
        return "Senior Level"
    if re.search(r'\b(junior|jr\.?|entry|fresher|intern|new grad|graduate|associate|0-2|1-2|l3|sde\s*1|sde-1)\b', txt):
        return "Entry Level"
    return "Mid Level"


def classify_country(text: str) -> str:
    """Classify location/text into India or Global using word-boundary matching."""
    if INDIA_LOC_RE.search(text or ""):
        return "India"
    return "Global"


def _is_valid_real_url(url: str) -> bool:
    return bool(url and url.startswith(("http://", "https://")) and "google.com/search" not in url)


def _fetch_greenhouse_job_detail(client: httpx.Client, board: str, job_id: int) -> str:
    try:
        resp = client.get(f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs/{job_id}")
        if resp.status_code == 200:
            return clean_html(resp.json().get("content", ""))
    except Exception:
        pass
    return ""


def fetch_real_india_jobs_from_greenhouse(board: str, company_name: str, limit: int = 4) -> List[Dict[str, Any]]:
    """Fetch real active India tech job postings directly from official Greenhouse company boards."""
    jobs: List[Dict[str, Any]] = []
    try:
        with httpx.Client(headers=HTTP_HEADERS, timeout=5.0, follow_redirects=True) as client:
            resp = client.get(f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs")
            if resp.status_code != 200:
                return []
            data = resp.json()
            candidates = []
            for item in data.get("jobs", []):
                loc = clean_html((item.get("location") or {}).get("name", ""))
                title = clean_html(item.get("title", ""))
                apply_url = (item.get("absolute_url") or "").strip()
                if not title or not _is_valid_real_url(apply_url):
                    continue
                if INDIA_LOC_RE.search(loc) and TECH_TITLE_RE.search(title):
                    candidates.append(item)
                if len(candidates) >= limit:
                    break

            for item in candidates:
                title = clean_html(item.get("title", ""))
                loc = clean_html((item.get("location") or {}).get("name", "")) or "India"
                desc = _fetch_greenhouse_job_detail(client, board, item["id"]) or f"{company_name} is hiring for {title} in {loc}."
                post_date = parse_iso_date(item.get("updated_at"))
                jobs.append({
                    "source": f"{company_name} Careers",
                    "title": title,
                    "company": company_name,
                    "location": loc,
                    "country": "India",
                    "experience_level": classify_experience_level(f"{title} {desc[:500]}"),
                    "url": item["absolute_url"].strip(),
                    "description": desc[:3000],
                    "post_date": post_date,
                    "end_date": post_date + datetime.timedelta(days=30),
                    "is_active": True,
                })
    except Exception as e:
        print(f"Error fetching Greenhouse board {board}: {e}")
    return jobs


def fetch_real_india_jobs_from_lever(board: str, company_name: str, limit: int = 4) -> List[Dict[str, Any]]:
    """Fetch real active India tech job postings directly from official Lever company boards."""
    jobs: List[Dict[str, Any]] = []
    try:
        with httpx.Client(headers=HTTP_HEADERS, timeout=5.0, follow_redirects=True) as client:
            resp = client.get(f"https://api.lever.co/v0/postings/{board}?mode=json")
            if resp.status_code != 200:
                return []
            for item in resp.json():
                loc = clean_html((item.get("categories") or {}).get("location", ""))
                title = clean_html(item.get("text", ""))
                apply_url = (item.get("hostedUrl") or item.get("applyUrl") or "").strip()
                if not title or not _is_valid_real_url(apply_url):
                    continue
                if INDIA_LOC_RE.search(loc) and TECH_TITLE_RE.search(title):
                    desc = clean_html(item.get("descriptionPlain") or item.get("description") or "")
                    if len(desc) < 40:
                        desc = f"{company_name} is hiring {title} ({loc})."
                    post_date = parse_iso_date(
                        (item.get("createdAt") or 0) / 1000.0 if item.get("createdAt") else None
                    )
                    jobs.append({
                        "source": f"{company_name} Careers",
                        "title": title,
                        "company": company_name,
                        "location": loc or "India",
                        "country": "India",
                        "experience_level": classify_experience_level(f"{title} {desc[:500]}"),
                        "url": apply_url,
                        "description": desc[:3000],
                        "post_date": post_date,
                        "end_date": post_date + datetime.timedelta(days=30),
                        "is_active": True,
                    })
                    if len(jobs) >= limit:
                        break
    except Exception as e:
        print(f"Error fetching Lever board {board}: {e}")
    return jobs


def fetch_real_live_jobs_from_remoteok() -> List[Dict[str, Any]]:
    """Fetch real live active job postings from RemoteOK API."""
    jobs: List[Dict[str, Any]] = []
    try:
        with httpx.Client(headers=HTTP_HEADERS, timeout=5.0, follow_redirects=True) as client:
            resp = client.get("https://remoteok.com/api")
            if resp.status_code != 200:
                return []
            data = resp.json()
            items = data[1:] if isinstance(data, list) and len(data) > 1 else []
            for item in items[:20]:
                title = clean_html(item.get("position", ""))
                company = clean_html(item.get("company", ""))
                cleaned_desc = clean_html(item.get("description", ""))
                apply_url = (item.get("apply_url") or item.get("url") or "").strip()
                if not title or not company or len(cleaned_desc) < 50 or not _is_valid_real_url(apply_url):
                    continue
                location = clean_html(item.get("location") or "") or "Remote / Worldwide"
                post_date = parse_iso_date(item.get("date"))
                jobs.append({
                    "source": "RemoteOK",
                    "title": title,
                    "company": company,
                    "location": location,
                    "country": classify_country(f"{location} {title}"),
                    "experience_level": classify_experience_level(f"{title} {cleaned_desc[:500]}"),
                    "url": apply_url,
                    "description": cleaned_desc[:3000],
                    "post_date": post_date,
                    "end_date": post_date + datetime.timedelta(days=30),
                    "is_active": True,
                })
    except Exception as e:
        print(f"Error fetching from RemoteOK: {e}")
    return jobs


def fetch_real_live_jobs_from_jobicy() -> List[Dict[str, Any]]:
    """Fetch real live active job postings from Jobicy API."""
    jobs: List[Dict[str, Any]] = []
    try:
        with httpx.Client(headers=HTTP_HEADERS, timeout=5.0, follow_redirects=True) as client:
            resp = client.get("https://jobicy.com/api/v2/remote-jobs?count=20")
            if resp.status_code != 200:
                return []
            for item in resp.json().get("jobs", [])[:20]:
                title = clean_html(item.get("jobTitle", ""))
                company = clean_html(item.get("companyName", ""))
                cleaned_desc = clean_html(item.get("jobDescription", ""))
                apply_url = (item.get("url") or "").strip()
                if not title or not company or len(cleaned_desc) < 50 or not _is_valid_real_url(apply_url):
                    continue
                location = clean_html(item.get("jobGeo") or "") or "Remote"
                post_date = parse_iso_date(item.get("pubDate"))
                jobs.append({
                    "source": "Jobicy",
                    "title": title,
                    "company": company,
                    "location": location,
                    "country": classify_country(f"{location} {title}"),
                    "experience_level": classify_experience_level(f"{title} {item.get('jobLevel', '')} {cleaned_desc[:500]}"),
                    "url": apply_url,
                    "description": cleaned_desc[:3000],
                    "post_date": post_date,
                    "end_date": post_date + datetime.timedelta(days=30),
                    "is_active": True,
                })
    except Exception as e:
        print(f"Error fetching from Jobicy: {e}")
    return jobs


def fetch_real_live_jobs_from_remotive() -> List[Dict[str, Any]]:
    """Fetch real live active software/tech job postings from Remotive API."""
    jobs: List[Dict[str, Any]] = []
    try:
        with httpx.Client(headers=HTTP_HEADERS, timeout=5.0, follow_redirects=True) as client:
            resp = client.get("https://remotive.com/api/remote-jobs?category=software-dev&limit=20")
            if resp.status_code != 200:
                return []
            for item in resp.json().get("jobs", [])[:20]:
                title = clean_html(item.get("title", ""))
                company = clean_html(item.get("company_name", ""))
                cleaned_desc = clean_html(item.get("description", ""))
                apply_url = (item.get("url") or "").strip()
                if not title or not company or len(cleaned_desc) < 50 or not _is_valid_real_url(apply_url):
                    continue
                location = clean_html(item.get("candidate_required_location") or "") or "Remote / Worldwide"
                post_date = parse_iso_date(item.get("publication_date"))
                jobs.append({
                    "source": "Remotive",
                    "title": title,
                    "company": company,
                    "location": location,
                    "country": classify_country(f"{location} {title}"),
                    "experience_level": classify_experience_level(f"{title} {cleaned_desc[:500]}"),
                    "url": apply_url,
                    "description": cleaned_desc[:3000],
                    "post_date": post_date,
                    "end_date": post_date + datetime.timedelta(days=30),
                    "is_active": True,
                })
    except Exception as e:
        print(f"Error fetching from Remotive: {e}")
    return jobs


def fetch_real_live_jobs_from_arbeitnow() -> List[Dict[str, Any]]:
    """Fetch real live active tech job postings from Arbeitnow API."""
    jobs: List[Dict[str, Any]] = []
    try:
        with httpx.Client(headers=HTTP_HEADERS, timeout=5.0, follow_redirects=True) as client:
            resp = client.get("https://www.arbeitnow.com/api/job-board-api")
            if resp.status_code != 200:
                return []
            for item in resp.json().get("data", [])[:20]:
                title = clean_html(item.get("title", ""))
                company = clean_html(item.get("company_name", ""))
                cleaned_desc = clean_html(item.get("description", ""))
                apply_url = (item.get("url") or "").strip()
                if not title or not company or len(cleaned_desc) < 50 or not _is_valid_real_url(apply_url):
                    continue
                location = clean_html(item.get("location") or "") or ("Remote" if item.get("remote") else "Europe / Hybrid")
                post_date = parse_iso_date(item.get("created_at"))
                jobs.append({
                    "source": "Arbeitnow",
                    "title": title,
                    "company": company,
                    "location": location,
                    "country": classify_country(f"{location} {title}"),
                    "experience_level": classify_experience_level(f"{title} {cleaned_desc[:500]}"),
                    "url": apply_url,
                    "description": cleaned_desc[:3000],
                    "post_date": post_date,
                    "end_date": post_date + datetime.timedelta(days=30),
                    "is_active": True,
                })
    except Exception as e:
        print(f"Error fetching from Arbeitnow: {e}")
    return jobs


def fetch_all_real_live_jobs() -> List[Dict[str, Any]]:
    """
    Aggregate real live job postings with direct official company career links
    (Greenhouse & Lever official India boards + RemoteOK/Jobicy/Remotive/Arbeitnow).
    """
    all_jobs: List[Dict[str, Any]] = []
    seen_keys = set()

    greenhouse_india_boards = [
        ("stripe", "Stripe"),
        ("mongodb", "MongoDB"),
        ("databricks", "Databricks"),
        ("twilio", "Twilio"),
        ("gitlab", "GitLab"),
        ("cloudflare", "Cloudflare"),
        ("coinbase", "Coinbase"),
        ("groww", "Groww"),
        ("rubrik", "Rubrik"),
        ("zscaler", "Zscaler"),
    ]
    lever_india_boards = [
        ("meesho", "Meesho"),
        ("paytm", "Paytm"),
        ("cred", "CRED"),
    ]

    with ThreadPoolExecutor(max_workers=12) as executor:
        futures = []
        for board, name in greenhouse_india_boards:
            futures.append(executor.submit(fetch_real_india_jobs_from_greenhouse, board, name, 4))
        for board, name in lever_india_boards:
            futures.append(executor.submit(fetch_real_india_jobs_from_lever, board, name, 4))

        futures.append(executor.submit(fetch_real_live_jobs_from_remotive))
        futures.append(executor.submit(fetch_real_live_jobs_from_jobicy))
        futures.append(executor.submit(fetch_real_live_jobs_from_remoteok))
        futures.append(executor.submit(fetch_real_live_jobs_from_arbeitnow))

        for fut in futures:
            try:
                for job in fut.result():
                    dedup_key = (job["title"].lower(), job["company"].lower())
                    if dedup_key not in seen_keys:
                        seen_keys.add(dedup_key)
                        all_jobs.append(job)
            except Exception as e:
                print(f"Live job source worker error: {e}")

    return all_jobs
