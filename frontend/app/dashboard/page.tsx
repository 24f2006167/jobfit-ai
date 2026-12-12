'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  apiListResumes,
  apiUploadResume,
  apiCreateResumeText,
  apiDeleteResume,
  apiCreateJob,
  apiListJobs,
  apiDeleteJob,
  apiListMatches,
  apiCreateMatch,
  getAuthToken,
  ensureDemoSession,
} from '@/lib/api';
import CorpusJobFeed from '@/components/CorpusJobFeed';
import { AnimatedNumber, SPRING_SNAPPY, EASE_EDITORIAL } from '@/components/MotionProvider';
import {
  Upload,
  FileText,
  Briefcase,
  Play,
  CheckCircle2,
  AlertCircle,
  Plus,
  Search,
  Target,
  Trash2,
  Eye,
  X,
  ClipboardPaste,
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const [activeMode, setActiveMode] = useState<'corpus' | 'target'>('corpus');

  const [resumes, setResumes] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [matchesCount, setMatchesCount] = useState<number>(0);
  const [corpusCount, setCorpusCount] = useState<number>(0);

  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);

  const [resumeInputMode, setResumeInputMode] = useState<'upload' | 'paste'>('upload');
  const [uploadingResume, setUploadingResume] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [pastedFilename, setPastedFilename] = useState('');
  const [pastedResumeText, setPastedResumeText] = useState('');
  const [previewResume, setPreviewResume] = useState<any | null>(null);

  const [savedJobSearch, setSavedJobSearch] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobCompany, setJobCompany] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [creatingJob, setCreatingJob] = useState(false);

  const [error, setError] = useState('');
  const [matching, setMatching] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const fetchData = useCallback(async (retried = false) => {
    try {
      const [resumesData, jobsData, matchesData] = await Promise.all([
        apiListResumes(),
        apiListJobs(),
        apiListMatches().catch(() => []),
      ]);
      setResumes(resumesData);
      setJobs(jobsData);
      setCorpusCount(jobsData.length);
      setMatchesCount(matchesData.length);

      if (resumesData.length > 0) {
        setSelectedResumeId((prev) =>
          prev && resumesData.some((r: any) => r.id === prev) ? prev : resumesData[0].id
        );
      } else {
        setSelectedResumeId(null);
      }

      if (jobsData.length > 0) {
        setSelectedJobId((prev) =>
          prev && jobsData.some((j: any) => j.id === prev) ? prev : jobsData[0].id
        );
      }
    } catch (err: any) {
      if (!retried && (err.message?.includes('authenticated') || err.message?.includes('credentials'))) {
        const ok = await ensureDemoSession();
        if (ok) {
          const [resumesData, jobsData, matchesData] = await Promise.all([
            apiListResumes(),
            apiListJobs(),
            apiListMatches().catch(() => []),
          ]);
          setResumes(resumesData);
          setJobs(jobsData);
          setCorpusCount(jobsData.length);
          setMatchesCount(matchesData.length);
        }
      } else {
        setError(err.message || 'Failed to load workspace data.');
      }
    }
  }, []);

  useEffect(() => {
    const ensureAuth = async () => {
      const token = getAuthToken();
      if (!token) {
        const ok = await ensureDemoSession();
        if (!ok) {
          router.push('/login');
          return;
        }
      }
      await fetchData();
      setInitializing(false);
    };
    ensureAuth();
  }, [router, fetchData]);

  const uploadSelectedFile = async (file: File) => {
    setUploadingResume(true);
    setError('');
    try {
      if (!getAuthToken()) {
        await ensureDemoSession();
      }
      const uploaded = await apiUploadResume(file);
      setResumes((prev) => [uploaded, ...prev]);
      setSelectedResumeId(uploaded.id);
    } catch (err: any) {
      setError(err.message || 'Failed to upload resume');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadSelectedFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      uploadSelectedFile(file);
    }
  };

  const handleSavePastedResume = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedResumeText.trim()) return;
    setUploadingResume(true);
    setError('');
    try {
      const name = pastedFilename.trim() || `resume-${new Date().toISOString().slice(0, 10)}.txt`;
      const created = await apiCreateResumeText(name, pastedResumeText.trim());
      setResumes((prev) => [created, ...prev]);
      setSelectedResumeId(created.id);
      setPastedFilename('');
      setPastedResumeText('');
      setResumeInputMode('upload');
    } catch (err: any) {
      setError(err.message || 'Failed to save resume text');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleDeleteResume = async (id: number) => {
    setError('');
    try {
      await apiDeleteResume(id);
      setResumes((prev) => {
        const next = prev.filter((r) => r.id !== id);
        if (selectedResumeId === id) {
          setSelectedResumeId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
      if (previewResume?.id === id) setPreviewResume(null);
    } catch (err: any) {
      setError(err.message || 'Could not delete resume');
    }
  };

  const handleCreateJob = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!jobTitle.trim() || !jobDescription.trim()) return null;

    setCreatingJob(true);
    setError('');
    try {
      const created = await apiCreateJob(
        jobTitle.trim(),
        jobCompany.trim(),
        jobDescription.trim(),
        jobLocation.trim() || 'Remote'
      );
      setJobs((prev) => [created, ...prev]);
      setSelectedJobId(created.id);
      setJobTitle('');
      setJobCompany('');
      setJobLocation('');
      setJobDescription('');
      return created.id;
    } catch (err: any) {
      setError(err.message || 'Failed to create job posting');
      return null;
    } finally {
      setCreatingJob(false);
    }
  };

  const handleDeleteJob = async (id: number) => {
    setError('');
    try {
      await apiDeleteJob(id);
      setJobs((prev) => {
        const next = prev.filter((j) => j.id !== id);
        if (selectedJobId === id) {
          setSelectedJobId(next.length > 0 ? next[0].id : null);
        }
        return next;
      });
    } catch (err: any) {
      setError(err.message || 'Failed to remove job posting');
    }
  };

  const handleRunMatch = async () => {
    let targetJobId = selectedJobId;

    if (!targetJobId && jobTitle.trim() && jobDescription.trim()) {
      targetJobId = await handleCreateJob();
    }

    if (!selectedResumeId) {
      setError('Please select or upload a resume first.');
      return;
    }

    if (!targetJobId) {
      setError('Please select a saved job or complete the custom job description.');
      return;
    }

    setMatching(true);
    setError('');
    try {
      const match = await apiCreateMatch(selectedResumeId, targetJobId);
      router.push(`/matches/${match.id}`);
    } catch (err: any) {
      setError(err.message || 'Failed to start match analysis');
      setMatching(false);
    }
  };

  const activeResume = useMemo(
    () => resumes.find((r) => r.id === selectedResumeId) || null,
    [resumes, selectedResumeId]
  );

  const selectedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  const filteredSavedJobs = useMemo(() => {
    const q = savedJobSearch.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        (j.title || '').toLowerCase().includes(q) ||
        (j.company || '').toLowerCase().includes(q) ||
        (j.location || '').toLowerCase().includes(q)
    );
  }, [jobs, savedJobSearch]);

  const isJobReady =
    selectedJobId !== null || (jobTitle.trim() !== '' && jobDescription.trim() !== '');
  const canRunMatch = selectedResumeId !== null && isJobReady && !matching;

  return (
    <div className="space-y-7">
      <AnimatePresence>
        {previewResume && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            onClick={() => setPreviewResume(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.22, ease: EASE_EDITORIAL }}
              className="w-full max-w-2xl bg-carbon-900 border border-carbon-700 rounded-xl p-6 space-y-4 shadow-2xl max-h-[85vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-carbon-800 pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-400">
                    Parsed Resume Snapshot
                  </p>
                  <h3 className="text-lg font-bold text-white mt-0.5">
                    {previewResume.filename}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                    {previewResume.parsed_json?.word_count || 0} words ·{' '}
                    {previewResume.parsed_json?.lines_count || 0} lines
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewResume(null)}
                  className="p-2 rounded-lg bg-carbon-850 border border-carbon-700 text-zinc-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {previewResume.parsed_json?.skills?.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-zinc-300">Detected Skills</p>
                  <div className="flex flex-wrap gap-1.5">
                    {previewResume.parsed_json.skills.map((sk: string, idx: number) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 rounded-md bg-carbon-950 border border-carbon-700 text-xs font-mono text-teal-300"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-zinc-300">Extracted Text</p>
                <pre className="p-4 panel-well text-xs text-zinc-300 font-mono whitespace-pre-wrap max-h-72 overflow-y-auto leading-relaxed">
                  {previewResume.raw_text}
                </pre>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">
            Workspace
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
            Resume Matcher &amp; Live Job Explorer
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Upload or paste your resume to rank verified live openings or run targeted gap reports.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-carbon-900 border border-carbon-700 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveMode('corpus')}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeMode === 'corpus'
                ? 'text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {activeMode === 'corpus' && (
              <motion.span
                layoutId="workspace-mode-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-zinc-100"
              />
            )}
            <Search className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">Live Job Finder</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('target')}
            className={`relative flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeMode === 'target'
                ? 'text-zinc-950'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {activeMode === 'target' && (
              <motion.span
                layoutId="workspace-mode-pill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-zinc-100"
              />
            )}
            <Target className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">Target Job Matcher</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
        className="panel-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-carbon-800"
      >
        <div className="p-4 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-zinc-400">Active Resume</span>
          <p className="text-sm font-semibold text-white truncate">
            {activeResume ? activeResume.filename : 'None selected'}
          </p>
        </div>
        <div className="p-4 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-zinc-400">Saved Resumes</span>
          <p className="text-xl font-bold font-mono text-white tabular-nums">
            {initializing ? '—' : <AnimatedNumber value={resumes.length} />}
          </p>
        </div>
        <div className="p-4 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-zinc-400">Verified Live Roles</span>
          <p className="text-xl font-bold font-mono text-teal-400 tabular-nums">
            {initializing ? '—' : <AnimatedNumber value={corpusCount || jobs.length} />}
          </p>
        </div>
        <div className="p-4 sm:p-5 space-y-1">
          <span className="text-xs font-medium text-zinc-400">Match Reports</span>
          <p className="text-xl font-bold font-mono text-white tabular-nums">
            {initializing ? '—' : <AnimatedNumber value={matchesCount} />}
          </p>
        </div>
      </motion.div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: Resume Manager */}
      <section className="panel-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-mono font-bold flex items-center justify-center">
              1
            </span>
            <div>
              <h2 className="text-base font-bold text-white">Active Resume</h2>
              <p className="text-xs text-zinc-400">
                Upload a PDF/TXT file or paste plain resume text
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-lg bg-carbon-950 border border-carbon-700 text-xs self-start">
            <button
              type="button"
              onClick={() => setResumeInputMode('upload')}
              className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors ${
                resumeInputMode === 'upload'
                  ? 'bg-carbon-800 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload File
            </button>
            <button
              type="button"
              onClick={() => setResumeInputMode('paste')}
              className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors ${
                resumeInputMode === 'paste'
                  ? 'bg-carbon-800 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              Paste Text
            </button>
          </div>
        </div>

        {resumeInputMode === 'upload' ? (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`flex flex-col sm:flex-row items-center justify-between gap-4 p-5 rounded-xl border-2 border-dashed cursor-pointer transition-colors ${
              dragActive
                ? 'border-teal-400 bg-teal-500/10'
                : 'border-carbon-700 bg-carbon-950 hover:border-teal-500/60'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-teal-500/10 border border-teal-500/25 text-teal-400 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  {uploadingResume
                    ? 'Parsing and indexing resume...'
                    : 'Drop a PDF or TXT resume here, or click to browse'}
                </p>
                <p className="text-xs text-zinc-400">
                  Supports .pdf and .txt files · Instant skill &amp; keyword indexing
                </p>
              </div>
            </div>
            <span className="btn-secondary py-2 px-4 text-xs shrink-0">Choose File</span>
            <input
              type="file"
              accept=".pdf,.txt"
              disabled={uploadingResume}
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        ) : (
          <form onSubmit={handleSavePastedResume} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={pastedFilename}
                onChange={(e) => setPastedFilename(e.target.value)}
                placeholder="Label (e.g. backend-resume.txt)"
                className="input-base sm:col-span-1"
              />
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={!pastedResumeText.trim() || uploadingResume}
                  className="btn-primary text-xs px-4 py-2 w-full sm:w-auto"
                >
                  {uploadingResume ? 'Saving...' : 'Save Pasted Resume'}
                </button>
              </div>
            </div>
            <textarea
              rows={5}
              value={pastedResumeText}
              onChange={(e) => setPastedResumeText(e.target.value)}
              placeholder="Paste your full resume text here..."
              className="input-base font-mono text-xs resize-y"
            />
          </form>
        )}

        {resumes.length > 0 && (
          <div className="pt-3 border-t border-carbon-800 flex flex-wrap gap-2">
            {resumes.map((r) => {
              const selected = selectedResumeId === r.id;
              return (
                <motion.div
                  key={r.id}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.98 }}
                  transition={SPRING_SNAPPY}
                  className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                    selected
                      ? 'bg-teal-500/10 border-teal-500/40 text-white font-semibold'
                      : 'bg-carbon-950 border-carbon-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-600'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedResumeId(r.id)}
                    className="flex items-center gap-2 pl-3 pr-2 py-2"
                  >
                    <FileText
                      className={`w-3.5 h-3.5 ${
                        selected ? 'text-teal-400' : 'text-zinc-500'
                      }`}
                    />
                    <span className="truncate max-w-[180px]">{r.filename}</span>
                    {selected && <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewResume(r)}
                    title="Inspect extracted resume text"
                    aria-label={`Inspect ${r.filename}`}
                    className="p-1.5 text-zinc-500 hover:text-white transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteResume(r.id)}
                    title="Delete resume"
                    aria-label={`Delete ${r.filename}`}
                    className="p-1.5 pr-2.5 text-zinc-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      {activeMode === 'corpus' && (
        <CorpusJobFeed
          resumeId={selectedResumeId}
          onCorpusLoaded={(count) => setCorpusCount(count)}
        />
      )}

      {activeMode === 'target' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="panel-card p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-7 h-7 rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300 text-xs font-mono font-bold flex items-center justify-center">
                  2
                </span>
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-teal-400" />
                    Select a Live or Saved Job
                  </h2>
                  <p className="text-xs text-zinc-400">
                    Pick a live role or add a custom job description on the right
                  </p>
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={savedJobSearch}
                  onChange={(e) => setSavedJobSearch(e.target.value)}
                  placeholder="Search saved & live jobs..."
                  className="input-base pl-9 py-2 text-xs"
                />
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {filteredSavedJobs.map((j) => {
                  const selected = selectedJobId === j.id;
                  return (
                    <div
                      key={j.id}
                      onClick={() => setSelectedJobId(j.id)}
                      className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-teal-500/10 border-teal-500/40 text-white'
                          : 'bg-carbon-950 border-carbon-800 text-zinc-300 hover:border-carbon-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{j.title}</p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {j.company || 'Company'} · {j.location || 'Remote'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {selected && <CheckCircle2 className="w-4 h-4 text-teal-400" />}
                        {j.source === 'user_input' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteJob(j.id);
                            }}
                            aria-label={`Delete ${j.title}`}
                            className="p-1 text-zinc-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
                {filteredSavedJobs.length === 0 && (
                  <p className="text-xs text-zinc-500 text-center py-6">
                    No jobs match your search.
                  </p>
                )}
              </div>

              {selectedJob && (
                <div className="pt-2 border-t border-carbon-800 space-y-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                    Selected Description Preview
                  </span>
                  <p className="text-xs text-zinc-300 panel-well p-3 line-clamp-4 leading-relaxed">
                    {selectedJob.description}
                  </p>
                </div>
              )}
            </div>

            <div className="panel-card p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Or Paste Custom Job Description</h3>
                <p className="text-xs text-zinc-400">
                  Add any external role description for targeted gap analysis
                </p>
              </div>

              <form onSubmit={handleCreateJob} className="space-y-3">
                <input
                  type="text"
                  placeholder="Job Title (e.g. Senior Backend Engineer)"
                  value={jobTitle}
                  onChange={(e) => {
                    setJobTitle(e.target.value);
                    if (selectedJobId !== null) setSelectedJobId(null);
                  }}
                  className="input-base text-xs"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Company Name"
                    value={jobCompany}
                    onChange={(e) => {
                      setJobCompany(e.target.value);
                      if (selectedJobId !== null) setSelectedJobId(null);
                    }}
                    className="input-base text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Location (e.g. Bengaluru / Remote)"
                    value={jobLocation}
                    onChange={(e) => {
                      setJobLocation(e.target.value);
                      if (selectedJobId !== null) setSelectedJobId(null);
                    }}
                    className="input-base text-xs"
                  />
                </div>
                <textarea
                  rows={6}
                  placeholder="Paste full job requirements, tech stack, and responsibilities..."
                  value={jobDescription}
                  onChange={(e) => {
                    setJobDescription(e.target.value);
                    if (selectedJobId !== null) setSelectedJobId(null);
                  }}
                  className="input-base text-xs resize-y"
                />
                <button
                  type="submit"
                  disabled={!jobTitle.trim() || !jobDescription.trim() || creatingJob}
                  className="btn-secondary w-full text-xs py-2.5"
                >
                  <Plus className="w-4 h-4 text-teal-400" />
                  {creatingJob ? 'Saving Job...' : 'Save Custom Job to List'}
                </button>
              </form>
            </div>
          </div>

          <div className="panel-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-white">
                Run Precision Match &amp; ATS Report
              </h3>
              <p className="text-xs text-zinc-400">
                Generates hybrid match score, ATS rating, missing keywords, and recommended projects.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunMatch}
              disabled={!canRunMatch}
              className="btn-primary px-6 py-3 shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              {matching ? 'Starting Analysis...' : 'Run Precision Match'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
