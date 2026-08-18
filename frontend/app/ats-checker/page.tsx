'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  apiListResumes, 
  apiCheckAtsScore, 
  getAuthToken, 
  apiUploadResume 
} from '@/lib/api';
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Sparkles, 
  FileText, 
  Upload, 
  Target, 
  Zap, 
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  Mail,
  Phone,
  Linkedin,
  Github,
  Globe,
  LogIn
} from 'lucide-react';

interface ResumeItem {
  id: number;
  filename: string;
  uploaded_at: string;
}

interface ScoreBreakdownItem {
  score: number;
  max: number;
  label: string;
}

interface ATSResult {
  overall_score: number;
  pass_probability: string;
  word_count: number;
  line_count: number;
  target_role: string;
  scores_breakdown: Record<string, ScoreBreakdownItem>;
  contact_audit: {
    has_email: boolean;
    has_phone: boolean;
    has_linkedin: boolean;
    has_github: boolean;
    has_portfolio: boolean;
  };
  detected_skills: string[];
  strong_action_verbs_found: string[];
  weak_phrases_found: string[];
  quantifiable_metrics_count: number;
  red_flags: string[];
  recommendations: string[];
  sample_improvements: Array<{
    original: string;
    improved: string;
    reason: string;
  }>;
}

export default function ATSCheckerPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [rawResumeText, setRawResumeText] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [activeInputTab, setActiveInputTab] = useState<'saved' | 'paste' | 'upload'>('paste');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ATSResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      setIsAuthenticated(true);
      loadResumes();
      setActiveInputTab('saved');
    } else {
      setIsAuthenticated(false);
      setActiveInputTab('paste');
    }
  }, []);

  const loadResumes = async () => {
    try {
      const data = await apiListResumes();
      setResumes(data);
      if (data.length > 0) {
        setSelectedResumeId(data[0].id);
      }
    } catch (err: any) {
      console.log('User not logged in or failed to load resumes');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);

    // If text file, read text directly into state so guests can check without login
    if (file.name.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        if (text) {
          setRawResumeText(text);
          setActiveInputTab('paste');
        }
      };
      reader.readAsText(file);
      return;
    }

    // If PDF and logged in, upload via backend
    if (isAuthenticated) {
      setUploading(true);
      try {
        const uploaded = await apiUploadResume(file);
        await loadResumes();
        setSelectedResumeId(uploaded.id);
        setActiveInputTab('saved');
      } catch (err: any) {
        setError(err.message || 'Failed to upload resume file.');
      } finally {
        setUploading(false);
      }
    } else {
      setError('To upload and parse PDF files automatically, please log in. Or paste your resume text directly in the Paste Text tab below for instant ATS analysis!');
      setActiveInputTab('paste');
    }
  };

  const handleRunEvaluation = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload: any = {
        target_role: targetRole || undefined,
      };

      if (activeInputTab === 'saved') {
        if (!selectedResumeId) {
          throw new Error('Please select a saved resume or paste your resume text.');
        }
        payload.resume_id = selectedResumeId;
      } else {
        if (!rawResumeText.trim()) {
          throw new Error('Please paste your resume text or select an uploaded resume.');
        }
        payload.raw_text = rawResumeText;
      }

      const data = await apiCheckAtsScore(payload);
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Error analyzing resume ATS compliance.');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (score >= 60) return 'text-blue-400 border-blue-500/30 bg-blue-500/10';
    if (score >= 45) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
  };

  return (
    <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-3 pt-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          ATS Diagnostic Engine v2.0
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Applicant Tracking System <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-blue-500 bg-clip-text text-transparent">(ATS) Score Checker</span>
        </h1>
        <p className="text-slate-400 max-w-2xl mx-auto text-sm sm:text-base">
          Scan your resume against modern tech recruiting algorithms (Taleo, Greenhouse, Lever). Audit impact metrics, section formatting, and keywords to guarantee 90%+ pass rates.
        </p>
      </div>

      {!isAuthenticated && (
        <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-300 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
            <span>You are using Guest ATS Scanner mode. Paste any resume text to get an instant breakdown!</span>
          </div>
          <Link href="/login" className="px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-medium inline-flex items-center gap-1 shrink-0 transition-colors">
            <LogIn className="w-3 h-3" /> Log In
          </Link>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-sm flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Grid Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Input Form */}
        <div className="lg:col-span-5 bg-slate-900/60 backdrop-blur-md border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              Resume Source
            </h2>
            <div className="flex gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800 text-xs">
              {isAuthenticated && (
                <button
                  onClick={() => setActiveInputTab('saved')}
                  className={`px-3 py-1 rounded-md transition-colors ${
                    activeInputTab === 'saved'
                      ? 'bg-blue-600 text-white font-medium shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Saved
                </button>
              )}
              <button
                onClick={() => setActiveInputTab('paste')}
                className={`px-3 py-1 rounded-md transition-colors ${
                  activeInputTab === 'paste'
                    ? 'bg-blue-600 text-white font-medium shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Paste Text
              </button>
              <button
                onClick={() => setActiveInputTab('upload')}
                className={`px-3 py-1 rounded-md transition-colors ${
                  activeInputTab === 'upload'
                    ? 'bg-blue-600 text-white font-medium shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Upload File
              </button>
            </div>
          </div>

          {/* Tab 1: Saved Resumes */}
          {activeInputTab === 'saved' && isAuthenticated && (
            <div className="space-y-4">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Select from Ingested Resumes
              </label>
              {resumes.length === 0 ? (
                <div className="text-center py-8 px-4 rounded-xl border border-dashed border-slate-800 bg-slate-950/40 text-slate-400 space-y-3">
                  <p className="text-sm">No resumes uploaded yet.</p>
                  <button
                    onClick={() => setActiveInputTab('upload')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-medium hover:bg-blue-500 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload Resume PDF
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {resumes.map((res) => (
                    <div
                      key={res.id}
                      onClick={() => setSelectedResumeId(res.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        selectedResumeId === res.id
                          ? 'border-emerald-500 bg-emerald-500/10 text-white'
                          : 'border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <FileText className={`w-4 h-4 shrink-0 ${selectedResumeId === res.id ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <span className="text-sm font-medium truncate">{res.filename}</span>
                      </div>
                      {selectedResumeId === res.id && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Paste Raw Text */}
          {activeInputTab === 'paste' && (
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Paste Resume Text
              </label>
              <textarea
                value={rawResumeText}
                onChange={(e) => setRawResumeText(e.target.value)}
                placeholder="Paste the full text of your resume here (Contact info, Work experience bullet points, Education, Skills)..."
                rows={10}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          )}

          {/* Tab 3: Upload File */}
          {activeInputTab === 'upload' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Upload Resume File (PDF / TXT)
              </label>
              <label className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-800 hover:border-emerald-500/60 rounded-xl cursor-pointer bg-slate-950/40 transition-colors">
                <Upload className="w-8 h-8 text-emerald-400 mb-2 animate-bounce" />
                <span className="text-sm font-medium text-slate-300">
                  {uploading ? 'Uploading & Parsing PDF...' : 'Click to browse or drop file here'}
                </span>
                <span className="text-xs text-slate-500 mt-1">Supports PDF (.pdf) and Plain Text (.txt)</span>
                <input
                  type="file"
                  accept=".pdf,.txt"
                  disabled={uploading}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* Target Role Field */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-blue-400" />
              Target Role / Domain (Optional)
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Full-Stack Engineer, AI/ML Specialist"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <button
            onClick={handleRunEvaluation}
            disabled={loading}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Evaluating ATS Compliance...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                Analyze ATS Score & Fixes
              </>
            )}
          </button>
        </div>

        {/* Right Column: Results View */}
        <div className="lg:col-span-7 space-y-6">
          {!result && !loading && (
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-white">Ready for Instant ATS Audit</h3>
                <p className="text-slate-400 text-sm max-w-md mx-auto">
                  Paste your resume text or select an uploaded resume on the left, then click <strong>Analyze ATS Score</strong> to get an immediate metric-by-metric breakdown.
                </p>
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-6 animate-fadeIn">
              {/* Overall Score Header Card */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 relative overflow-hidden backdrop-blur-md">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                  {/* Gauge */}
                  <div className="flex items-center gap-5">
                    <div className={`w-24 h-24 rounded-2xl border-2 flex flex-col items-center justify-center ${getScoreColor(result.overall_score)} shadow-xl`}>
                      <span className="text-3xl font-black">{result.overall_score}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">/ 100</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${getScoreColor(result.overall_score)}`}>
                          {result.pass_probability} Pass Probability
                        </span>
                        <span className="text-xs text-slate-400">
                          {result.word_count} words • {result.line_count} lines
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-white mt-1">
                        {result.overall_score >= 80
                          ? '🚀 ATS Optimized Resume'
                          : result.overall_score >= 60
                          ? '⚡ Good Potential with Key Gaps'
                          : '⚠️ Needs Structural Optimization'}
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Targeting: <span className="text-slate-300 font-medium">{result.target_role}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-right hidden sm:block">
                    <div className="text-xs text-slate-500 font-medium">Measurable Metrics Found</div>
                    <div className="text-2xl font-bold text-emerald-400">{result.quantifiable_metrics_count} Impact Points</div>
                  </div>
                </div>
              </div>

              {/* 4 Pillars Breakdown Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(result.scores_breakdown).map(([key, item]) => (
                  <div key={key} className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-300">{item.label}</span>
                      <span className="text-emerald-400">{item.score} / {item.max}</span>
                    </div>
                    <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${(item.score / item.max) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Contact Information & Links Audit */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-400" />
                  Header & Contact Integrity Audit
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${result.contact_audit.has_email ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email {result.contact_audit.has_email ? '✓' : '✗'}</span>
                  </div>
                  <div className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${result.contact_audit.has_phone ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
                    <Phone className="w-3.5 h-3.5" />
                    <span>Phone {result.contact_audit.has_phone ? '✓' : '✗'}</span>
                  </div>
                  <div className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${result.contact_audit.has_linkedin ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                    <Linkedin className="w-3.5 h-3.5" />
                    <span>LinkedIn {result.contact_audit.has_linkedin ? '✓' : 'Missing'}</span>
                  </div>
                  <div className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${result.contact_audit.has_github || result.contact_audit.has_portfolio ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                    <Github className="w-3.5 h-3.5" />
                    <span>Portfolio/Git {result.contact_audit.has_github || result.contact_audit.has_portfolio ? '✓' : 'Missing'}</span>
                  </div>
                </div>
              </div>

              {/* Red Flags & Critical Fixes */}
              {result.red_flags.length > 0 && (
                <div className="bg-rose-500/5 border border-rose-500/20 rounded-xl p-5 space-y-3">
                  <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-rose-400" />
                    Detected ATS Red Flags ({result.red_flags.length})
                  </h4>
                  <ul className="space-y-2">
                    {result.red_flags.map((flag, idx) => (
                      <li key={idx} className="text-xs text-slate-300 flex items-start gap-2">
                        <span className="text-rose-400 font-bold">•</span>
                        <span>{flag}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Actionable Recommendations */}
              {result.recommendations.length > 0 && (
                <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-5 space-y-3">
                  <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                    <Zap className="w-4 h-4 text-blue-400" />
                    High-Priority Optimization Checklist
                  </h4>
                  <ul className="space-y-2.5">
                    {result.recommendations.map((rec, idx) => (
                      <li key={idx} className="text-xs text-slate-200 flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Bullet Point Enhancer Studio */}
              {result.sample_improvements.length > 0 && (
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      Bullet Point Enhancer (Google XYZ Formula)
                    </h4>
                    <span className="text-[11px] text-slate-500">Accomplished [X] by [Y] measured by [Z]</span>
                  </div>
                  <div className="space-y-3">
                    {result.sample_improvements.map((item, idx) => (
                      <div key={idx} className="p-3.5 rounded-lg bg-slate-950/80 border border-slate-800/80 space-y-2 text-xs">
                        <div className="text-rose-400 line-through opacity-80">
                          {item.original}
                        </div>
                        <div className="text-emerald-300 font-medium flex items-start gap-2">
                          <ArrowRight className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item.improved}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-900">
                          💡 <em>{item.reason}</em>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extracted Skills & Action Verbs Chips */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Extracted Hard Skills ({result.detected_skills.length})
                  </h5>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                    {result.detected_skills.map((s, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-[11px] text-slate-300">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 space-y-2">
                  <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Strong Action Verbs ({result.strong_action_verbs_found.length})
                  </h5>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                    {result.strong_action_verbs_found.map((v, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 font-medium">
                        {v}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
