'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiListResumes, apiUploadResume, apiCreateJob, apiListJobs, apiCreateMatch, getAuthToken, apiSignup, apiLogin } from '@/lib/api';
import CorpusJobFeed from '@/components/CorpusJobFeed';
import { Upload, FileText, Briefcase, Play, CheckCircle2, AlertCircle, Plus, Sparkles, Search, Zap, Layers, Target, LogIn } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<'corpus' | 'target'>('corpus');

  const [resumes, setResumes] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);

  // Resume Upload State
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);

  // Job Creation State
  const [jobTitle, setJobTitle] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [creatingJob, setCreatingJob] = useState(false);

  // General Status & Submit State
  const [error, setError] = useState('');
  const [matching, setMatching] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    ensureAuth();
  }, []);

  const ensureAuth = async () => {
    let token = getAuthToken();
    if (!token) {
      // Auto login as demo user for instant seamless experience
      try {
        const demoEmail = 'user@jobfit.ai';
        const demoPass = 'demo123456';
        try {
          await apiSignup(demoEmail, demoPass);
        } catch (e) {}
        await apiLogin(demoEmail, demoPass);
        token = getAuthToken();
      } catch (e) {
        console.error('Auto login failed:', e);
        router.push('/login');
        return;
      }
    }
    setAuthenticated(true);
    fetchData();
  };

  const fetchData = async () => {
    try {
      const [resumesData, jobsData] = await Promise.all([apiListResumes(), apiListJobs()]);
      setResumes(resumesData);
      setJobs(jobsData);

      if (resumesData.length > 0 && !selectedResumeId) {
        setSelectedResumeId(resumesData[0].id);
      }

      if (jobsData.length > 0 && !selectedJobId) {
        setSelectedJobId(jobsData[0].id);
      }
    } catch (err: any) {
      if (err.message?.includes('authenticated') || err.message?.includes('credentials')) {
        // Re-authenticate silently if token was reset
        ensureAuth();
      }
    }
  };

  const uploadSelectedFile = async (file: File) => {
    setUploadingResume(true);
    setError('');
    try {
      if (!getAuthToken()) {
        await ensureAuth();
      }
      const uploaded = await apiUploadResume(file);
      setResumes((prev) => [uploaded, ...prev]);
      setSelectedResumeId(uploaded.id);
      setResumeFile(null);
    } catch (err: any) {
      setError(err.message || 'Failed to upload resume');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setResumeFile(file);
      uploadSelectedFile(file);
    }
  };

  const handleCreateJob = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!jobTitle.trim() || !jobDescription.trim()) return null;

    setCreatingJob(true);
    setError('');
    try {
      const created = await apiCreateJob(jobTitle.trim(), jobCompany.trim(), jobDescription.trim());
      setJobs((prev) => [created, ...prev]);
      setSelectedJobId(created.id);
      setJobTitle('');
      setJobCompany('');
      setJobDescription('');
      return created.id;
    } catch (err: any) {
      setError(err.message || 'Failed to create job posting');
      return null;
    } finally {
      setCreatingJob(false);
    }
  };

  const handleRunMatch = async () => {
    let targetJobId = selectedJobId;

    if (!targetJobId && jobTitle.trim() && jobDescription.trim()) {
      targetJobId = await handleCreateJob();
    }

    if (!selectedResumeId) {
      setError('Please select or upload a resume.');
      return;
    }

    if (!targetJobId) {
      setError('Please select or paste a Job Description.');
      return;
    }

    setMatching(true);
    setError('');

    try {
      const match = await apiCreateMatch(selectedResumeId, targetJobId);
      router.push(`/matches/${match.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to trigger match job');
      setMatching(false);
    }
  };

  const isJobReady = selectedJobId !== null || (jobTitle.trim() !== '' && jobDescription.trim() !== '');
  const canRunMatch = selectedResumeId !== null && isJobReady && !matching;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-blue-500" />
            JobFit AI Dashboard
          </h1>
          <p className="text-slate-400 text-sm">Upload your resume to discover matching jobs or perform precision ATS gap analysis</p>
        </div>

        {/* Mode Selector Switcher */}
        <div className="flex items-center p-1.5 rounded-2xl bg-slate-900 border border-slate-800 self-start md:self-auto">
          <button
            onClick={() => setActiveMode('corpus')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeMode === 'corpus'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search className="w-4 h-4" />
            🔍 Job Corpus Finder
          </button>
          <button
            onClick={() => setActiveMode('target')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeMode === 'target'
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Target className="w-4 h-4" />
            🎯 Target Precision Matcher
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: Resume Upload Section (Always visible) */}
      <div className="glass-panel p-6 rounded-3xl space-y-4 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center font-bold border border-blue-500/20">
              1
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-400" />
                Active Resume
              </h2>
              <p className="text-xs text-slate-400">PDF or Text resumes supported</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="file"
              accept=".pdf,.txt"
              onChange={handleFileChange}
              className="block w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-600/20 file:text-blue-400 hover:file:bg-blue-600/30 cursor-pointer"
            />
            {uploadingResume && (
              <span className="text-xs text-blue-400 flex items-center gap-1 animate-pulse shrink-0">
                Uploading...
              </span>
            )}
          </div>
        </div>

        {/* Existing Resumes Chips */}
        {resumes.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800/80">
            {resumes.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelectedResumeId(r.id)}
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-all flex items-center gap-2 ${
                  selectedResumeId === r.id
                    ? 'bg-blue-600/20 border-blue-500 text-white shadow-md shadow-blue-500/10 font-bold'
                    : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-blue-400" />
                <span className="truncate max-w-[200px]">{r.filename}</span>
                {selectedResumeId === r.id && <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mode A: Job Corpus Finder */}
      {activeMode === 'corpus' && (
        <CorpusJobFeed resumeId={selectedResumeId} />
      )}

      {/* Mode B: Target Precision Matcher */}
      {activeMode === 'target' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Job Selector */}
            <div className="glass-panel p-6 rounded-3xl space-y-6 border border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center font-bold border border-indigo-500/20">
                  2
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-indigo-400" />
                    Target Job Posting
                  </h2>
                  <p className="text-xs text-slate-400">Select saved role or paste target requirements</p>
                </div>
              </div>

              {jobs.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-medium text-slate-300">Choose Target Job:</label>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {jobs.map((j) => (
                      <div
                        key={j.id}
                        onClick={() => setSelectedJobId(j.id)}
                        className={`p-3.5 rounded-xl border text-sm cursor-pointer transition-all flex items-center justify-between ${
                          selectedJobId === j.id
                            ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-md shadow-indigo-500/10'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="font-medium text-white truncate">{j.title}</p>
                          <p className="text-xs text-slate-400 truncate">{j.company || 'Company'}</p>
                        </div>
                        {selectedJobId === j.id && <CheckCircle2 className="w-4 h-4 text-indigo-400 shrink-0" />}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Custom Job Form */}
            <div className="glass-panel p-6 rounded-3xl space-y-4 border border-slate-800">
              <h3 className="text-sm font-bold text-white">Paste Custom Job Description</h3>
              <form onSubmit={handleCreateJob} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Job Title (e.g. Senior Backend Dev)"
                    value={jobTitle}
                    onChange={(e) => {
                      setJobTitle(e.target.value);
                      if (selectedJobId !== null) setSelectedJobId(null);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    placeholder="Company Name"
                    value={jobCompany}
                    onChange={(e) => setJobCompany(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <textarea
                  rows={4}
                  placeholder="Paste full job description & requirements here..."
                  value={jobDescription}
                  onChange={(e) => {
                    setJobDescription(e.target.value);
                    if (selectedJobId !== null) setSelectedJobId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 resize-none"
                />
                <button
                  type="submit"
                  disabled={!jobTitle.trim() || !jobDescription.trim() || creatingJob}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  {creatingJob ? 'Saving Job...' : 'Save Custom Job'}
                </button>
              </form>
            </div>
          </div>

          {/* CTA Run Precision Match */}
          <div className="glass-panel p-8 rounded-3xl text-center border border-slate-800 space-y-4">
            <div className="max-w-xl mx-auto space-y-2">
              <h3 className="text-xl font-bold text-white flex items-center justify-center gap-2">
                <Target className="w-5 h-5 text-indigo-400" />
                Run 360° Precision Match & ATS Score
              </h3>
              <p className="text-xs text-slate-400">
                Generates ATS compatibility score, strength metrics, recommended projects, and AI advice.
              </p>
            </div>

            <button
              onClick={handleRunMatch}
              disabled={!canRunMatch}
              className="px-10 py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold shadow-xl shadow-blue-600/25 transition-all text-base disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-2"
            >
              <Play className="w-5 h-5 fill-current" />
              {matching ? 'Generating Full Analysis...' : 'Run Precision Match Engine'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
