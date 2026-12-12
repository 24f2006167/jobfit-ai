const API_BASE_URL =
  typeof window !== 'undefined'
    ? process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    : 'http://localhost:8000';

export const AUTH_CHANGE_EVENT = 'jobfit-auth-change';
export const DEMO_EMAIL = 'demo@jobfit.ai';
export const DEMO_PASS = 'demo123456';

export function isSafeHttpUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function notifyAuthChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('jobfit_token');
}

export function setAuthToken(token: string, email?: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('jobfit_token', token);
    if (email) {
      localStorage.setItem('jobfit_user_email', email);
    }
    notifyAuthChange();
  }
}

export function getStoredUserEmail(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('jobfit_user_email');
}

export function removeAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('jobfit_token');
    localStorage.removeItem('jobfit_user_email');
    notifyAuthChange();
  }
}

async function request(endpoint: string, options: RequestInit = {}) {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    removeAuthToken();
  }

  if (!response.ok) {
    let errorDetail = 'Request failed';
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || errorDetail;
    } catch (e) {}
    throw new Error(errorDetail);
  }

  return response.json();
}

export async function apiSignup(email: string, password: string) {
  return request('/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export async function apiLogin(email: string, password: string) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data.access_token) {
    setAuthToken(data.access_token, email);
  }
  return data;
}

export async function ensureDemoSession(): Promise<boolean> {
  if (getAuthToken()) return true;
  try {
    try {
      await apiSignup(DEMO_EMAIL, DEMO_PASS);
    } catch (e) {
      // Demo account already exists
    }
    await apiLogin(DEMO_EMAIL, DEMO_PASS);
    return !!getAuthToken();
  } catch (e) {
    return false;
  }
}

export async function apiGetMe() {
  return request('/auth/me');
}

export async function apiUploadResume(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return request('/resumes', {
    method: 'POST',
    body: formData,
  });
}

export async function apiCreateResumeText(filename: string, raw_text: string) {
  return request('/resumes/text', {
    method: 'POST',
    body: JSON.stringify({ filename, raw_text }),
  });
}

export async function apiListResumes() {
  return request('/resumes');
}

export async function apiDeleteResume(resume_id: number) {
  return request(`/resumes/${resume_id}`, {
    method: 'DELETE',
  });
}

export async function apiCreateJob(title: string, company: string, description: string, location?: string) {
  return request('/jobs', {
    method: 'POST',
    body: JSON.stringify({ title, company, description, location: location || 'Remote' }),
  });
}

export async function apiListJobs() {
  return request('/jobs');
}

export async function apiDeleteJob(job_id: number) {
  return request(`/jobs/${job_id}`, {
    method: 'DELETE',
  });
}

export async function apiFindBestJob(resume_id: number) {
  return request(`/jobs/find-best/${resume_id}`);
}

export async function apiSearchCorpus(resume_id: number) {
  return request('/jobs/corpus-search', {
    method: 'POST',
    body: JSON.stringify({ resume_id }),
  });
}

export async function apiFetchLiveJobs() {
  return request('/jobs/fetch-live', {
    method: 'POST',
  });
}

export async function apiGetProjectBlueprint(title: string, description: string, tech_stack: string[]) {
  return request('/projects/blueprint', {
    method: 'POST',
    body: JSON.stringify({ title, description, tech_stack }),
  });
}

export async function apiRegenerateProjects(resume_id: number, job_id: number) {
  return request('/projects/regenerate', {
    method: 'POST',
    body: JSON.stringify({ resume_id, job_id }),
  });
}

export async function apiCreateMatch(resume_id: number, job_id: number) {
  return request('/matches', {
    method: 'POST',
    body: JSON.stringify({ resume_id, job_id }),
  });
}

export async function apiGetMatch(match_id: number) {
  return request(`/matches/${match_id}`);
}

export async function apiListMatches() {
  return request('/matches');
}

export async function apiDeleteMatch(match_id: number) {
  return request(`/matches/${match_id}`, {
    method: 'DELETE',
  });
}

export async function apiCheckAtsScore(payload: { resume_id?: number; raw_text?: string; target_role?: string }) {
  return request('/ats/evaluate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUploadAndCheckAtsScore(file: File, target_role?: string) {
  const formData = new FormData();
  formData.append('file', file);
  if (target_role) {
    formData.append('target_role', target_role);
  }
  return request('/ats/upload-evaluate', {
    method: 'POST',
    body: formData,
  });
}
