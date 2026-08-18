'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  apiListResumes, 
  apiCheckAtsScore, 
  apiUploadAndCheckAtsScore,
  getAuthToken 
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
  LogIn, 
  Copy, 
  Check, 
  Sliders, 
  BarChart3, 
  Award, 
  ChevronRight 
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

const ROLE_PRESETS = [
  { label: '🤖 Full-Stack Engineer', value: 'Full-Stack Software Engineer' },
  { label: '🧠 AI / ML Specialist', value: 'Machine Learning & AI Engineer' },
  { label: '📊 Data Scientist', value: 'Data Scientist & Analytics' },
  { label: '⚙️ Backend Architect', value: 'Backend Software Engineer' },
  { label: '🎨 Frontend Engineer', value: 'Frontend React / Next.js Engineer' },
  { label: '☁️ Cloud & DevOps', value: 'DevOps & Cloud Systems Engineer' },
];

export default function ATSCheckerPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [rawResumeText, setRawResumeText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [targetRole, setTargetRole] = useState('');
  const [activeInputTab, setActiveInputTab] = useState<'upload' | 'paste' | 'saved'>('upload');
  const [activeResultTab, setActiveResultTab] = useState<'overview' | 'red_flags' | 'recommendations' | 'enhancer' | 'skills'>('overview');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ATSResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [reportCopied, setReportCopied] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      setIsAuthenticated(true);
      loadResumes();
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
      console.log('Failed to load user resumes');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setError(null);
    setLoading(true);

    try {
      const data = await apiUploadAndCheckAtsScore(file, targetRole || undefined);
      setResult(data);
      setActiveResultTab('overview');
    } catch (err: any) {
      setError(err.message || 'Failed to analyze uploaded file.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunEvaluation = async () => {
    setLoading(true);
    setError(null);
    try {
      let data: ATSResult;

      if (activeInputTab === 'upload') {
        if (!selectedFile) {
          throw new Error('Please select or drag a PDF or Text resume file.');
        }
        data = await apiUploadAndCheckAtsScore(selectedFile, targetRole || undefined);
      } else if (activeInputTab === 'saved') {
        if (!selectedResumeId) {
          throw new Error('Please select a saved resume or upload a new one.');
        }
        data = await apiCheckAtsScore({
          resume_id: selectedResumeId,
          target_role: targetRole || undefined
        });
      } else {
        if (!rawResumeText.trim()) {
          throw new Error('Please paste your resume text to evaluate.');
        }
        data = await apiCheckAtsScore({
          raw_text: rawResumeText,
          target_role: targetRole || undefined
        });
      }

      setResult(data);
      setActiveResultTab('overview');
    } catch (err: any) {
      setError(err.message || 'Error analyzing resume ATS compliance.');
    } finally {
      setLoading(false);
    }
  };

  const copyImprovedBullet = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyFullReport = () => {
    if (!result) return;
    const summary = `JobFit AI ATS Scorecard: ${result.overall_score}/100 (${result.pass_probability} Pass Rate)
Target Role: ${result.target_role}
Metrics Found: ${result.quantifiable_metrics_count}
Key Recommendations:
${result.recommendations.map(r => `• ${r}`).join('\n')}`;
    
    navigator.clipboard.writeText(summary);
    setReportCopied(true);
    setTimeout(() => setReportCopied(false), 2000);
  };

  // Color helpers
  const getScoreTheme = (score: number) => {
    if (score >= 80) {
      return {
        text: 'text-emerald-400',
        border: 'border-emerald-500/40',
        bg: 'bg-emerald-500/10',
        stroke: '#10b981',
        badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        glow: 'shadow-emerald-500/20'
      };
    }
    if (score >= 60) {
      return {
        text: 'text-cyan-400',
        border: 'border-cyan-500/40',
        bg: 'bg-cyan-500/10',
        stroke: '#06b6d4',
        badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        glow: 'shadow-cyan-500/20'
      };
    }
    if (score >= 45) {
      return {
        text: 'text-amber-400',
        border: 'border-amber-500/40',
        bg: 'bg-amber-500/10',
        stroke: '#f59e0b',
        badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
        glow: 'shadow-amber-500/20'
      };
    }
    return {
      text: 'text-rose-400',
      border: 'border-rose-500/40',
      bg: 'bg-rose-500/10',
      stroke: '#f43f5e',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      glow: 'shadow-rose-500/20'
    };
  };

  const theme = result ? getScoreTheme(result.overall_score) : getScoreTheme(0);
  const strokeDashoffset = result ? 282.7 - (282.7 * result.overall_score) / 100 : 282.7;

  return (
    <div className="min-h-screen py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-10">
      {/* Google AI Styled Ambient Header */}
      <div className="relative text-center space-y-4 pt-4">
        {/* Glow backdrop */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-40 bg-gradient-to-r from-emerald-500/20 via-blue-500/20 to-purple-500/20 blur-3xl -z-10 rounded-full pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/80 border border-slate-700/60 backdrop-blur-md shadow-inner text-emerald-400 text-xs font-semibold tracking-wide">
          <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
          Google AI & ATS Compliance Diagnostic v2.0
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight">
          Applicant Tracking System <br />
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-blue-500 bg-clip-text text-transparent">
            (ATS) Score & Compliance Scanner
          </span>
        </h1>

        <p className="text-slate-300 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
          Simulate enterprise recruiting algorithms (Taleo, Greenhouse, Lever). Audit quantifiable impact metrics, ATS section parseability, and keyword density in seconds.
        </p>

        {/* Quick Role Selector Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2 max-w-3xl mx-auto">
          <span className="text-xs text-slate-400 font-medium mr-1 flex items-center gap-1">
            <Target className="w-3.5 h-3.5 text-blue-400" /> Target Role:
          </span>
          {ROLE_PRESETS.map((preset) => (
            <button
              key={preset.value}
              onClick={() => setTargetRole(preset.value)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                targetRole === preset.value
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30 scale-105 border border-blue-400'
                  : 'bg-slate-900/70 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-900/30 via-slate-900/50 to-indigo-900/30 border border-blue-500/30 text-blue-200 text-xs sm:text-sm flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xl backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-500/20 text-blue-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="font-semibold text-white">Instant Guest Mode Active:</span> Drop any PDF/TXT resume to test the diagnostic engine without signing in!
            </div>
          </div>
          <Link href="/login" className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold inline-flex items-center gap-1.5 shrink-0 transition-all shadow-lg shadow-blue-600/30 hover:scale-105">
            <LogIn className="w-4 h-4" /> Sign In for History
          </Link>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center gap-3 shadow-lg">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Interactive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Input Form & File Uploader */}
        <div className="lg:col-span-5 bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-7 space-y-6 shadow-2xl relative overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-400" />
              Resume Source
            </h2>
            <div className="flex gap-1 p-1 bg-slate-950/80 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setActiveInputTab('upload')}
                className={`px-3.5 py-1.5 rounded-lg transition-all ${
                  activeInputTab === 'upload'
                    ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Upload File
              </button>
              <button
                onClick={() => setActiveInputTab('paste')}
                className={`px-3.5 py-1.5 rounded-lg transition-all ${
                  activeInputTab === 'paste'
                    ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Paste Text
              </button>
              {isAuthenticated && (
                <button
                  onClick={() => setActiveInputTab('saved')}
                  className={`px-3.5 py-1.5 rounded-lg transition-all ${
                    activeInputTab === 'saved'
                      ? 'bg-blue-600 text-white font-semibold shadow-md shadow-blue-600/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Saved
                </button>
              )}
            </div>
          </div>

          {/* Tab 1: Upload File (Direct PDF / TXT Scan) */}
          {activeInputTab === 'upload' && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Select Resume File (.pdf or .txt)
              </label>
              <label className="flex flex-col items-center justify-center p-8 sm:p-10 border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl cursor-pointer bg-slate-950/60 hover:bg-slate-950/90 transition-all group shadow-inner">
                <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mb-3 group-hover:scale-110 transition-transform shadow-lg shadow-emerald-500/10">
                  <Upload className="w-7 h-7" />
                </div>
                <span className="text-sm font-bold text-white text-center">
                  {selectedFile ? selectedFile.name : 'Click to Browse or Drag & Drop'}
                </span>
                <span className="text-xs text-slate-400 mt-1 text-center">
                  {selectedFile 
                    ? `✓ ${(selectedFile.size / 1024).toFixed(1)} KB loaded • Click to replace` 
                    : 'Instant OCR & Text Extraction for PDF (.pdf) & Text (.txt)'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.txt"
                  disabled={loading}
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* Tab 2: Paste Text */}
          {activeInputTab === 'paste' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Paste Resume Text
              </label>
              <textarea
                value={rawResumeText}
                onChange={(e) => setRawResumeText(e.target.value)}
                placeholder="Paste the full text of your resume here (Contact info, Work experience bullet points, Education, Skills)..."
                rows={9}
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all font-mono"
              />
            </div>
          )}

          {/* Tab 3: Saved Resumes */}
          {activeInputTab === 'saved' && isAuthenticated && (
            <div className="space-y-3">
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider">
                Select Saved Ingested Resume
              </label>
              {resumes.length === 0 ? (
                <div className="text-center py-8 px-4 rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 text-slate-400 space-y-2">
                  <p className="text-sm">No saved resumes found.</p>
                  <button
                    onClick={() => setActiveInputTab('upload')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                  >
                    <Upload className="w-3.5 h-3.5" /> Upload File Instead
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {resumes.map((res) => (
                    <div
                      key={res.id}
                      onClick={() => setSelectedResumeId(res.id)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        selectedResumeId === res.id
                          ? 'border-emerald-500 bg-emerald-500/10 text-white shadow-md shadow-emerald-500/10'
                          : 'border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <FileText className={`w-4 h-4 shrink-0 ${selectedResumeId === res.id ? 'text-emerald-400' : 'text-slate-500'}`} />
                        <span className="text-xs font-semibold truncate">{res.filename}</span>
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

          {/* Custom Role Input */}
          <div className="space-y-2 pt-2 border-t border-slate-800/80">
            <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-blue-400" />
                Target Job Title / Domain
              </span>
              <span className="text-[10px] text-slate-500 font-normal">Optional</span>
            </label>
            <input
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Full-Stack Engineer, AI/ML Specialist"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-all"
            />
          </div>

          <button
            onClick={handleRunEvaluation}
            disabled={loading}
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 hover:from-emerald-500 hover:to-blue-500 text-white font-bold text-sm shadow-xl shadow-emerald-600/20 flex items-center justify-center gap-2.5 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Auditing ATS Compliance...
              </>
            ) : (
              <>
                <ShieldCheck className="w-5 h-5" />
                Run Full ATS Compliance Audit
              </>
            )}
          </button>
        </div>

        {/* Right Column: Google DeepMind Styled Interactive Results */}
        <div className="lg:col-span-7 space-y-6">
          {!result && !loading && (
            <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-12 text-center space-y-5 shadow-2xl backdrop-blur-md">
              <div className="w-20 h-20 rounded-3xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/10">
                <ShieldCheck className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-white">Ready for Instant ATS Audit</h3>
                <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">
                  Drop your resume file or paste text on the left to run an automated 4-pillar compliance analysis with actionable recommendations.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2 text-xs text-slate-400">
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Quantifiable Metrics
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Header Parsing
                </span>
                <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950 border border-slate-800">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Action Verbs
                </span>
              </div>
            </div>
          )}

          {result && (
            <div className="space-y-6 animate-fadeIn">
              {/* Radial Donut Score Header Card */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 sm:p-7 relative overflow-hidden backdrop-blur-xl shadow-2xl">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                  {/* Circular Radial Gauge */}
                  <div className="flex items-center gap-6">
                    <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                      <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
                        <circle
                          cx="50"
                          cy="50"
                          r="45"
                          className="stroke-slate-800"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <circle
                          cx="50"
                          cy="50"
                          r="45"
                          stroke={theme.stroke}
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray="282.7"
                          strokeDashoffset={strokeDashoffset}
                          strokeLinecap="round"
                          className="transition-all duration-1000 ease-out"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className={`text-3xl font-black ${theme.text}`}>{result.overall_score}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">/ 100</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <span className={`text-xs font-bold px-3 py-0.5 rounded-full border ${theme.badge}`}>
                          {result.pass_probability} Pass Rate
                        </span>
                        <span className="text-xs text-slate-400">
                          {result.word_count} words • {result.line_count} lines
                        </span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white">
                        {result.overall_score >= 80
                          ? '🚀 ATS Optimized Resume'
                          : result.overall_score >= 60
                          ? '⚡ Strong Potential with Key Gaps'
                          : '⚠️ Needs Structural Optimization'}
                      </h3>
                      <p className="text-xs text-slate-400">
                        Evaluated for: <span className="text-slate-200 font-semibold">{result.target_role}</span>
                      </p>
                    </div>
                  </div>

                  {/* Copy Report Button */}
                  <div className="text-center sm:text-right shrink-0">
                    <button
                      onClick={copyFullReport}
                      className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-300 hover:text-white inline-flex items-center gap-1.5 transition-all shadow-md"
                    >
                      {reportCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {reportCopied ? 'Report Copied!' : 'Copy Summary'}
                    </button>
                    <div className="text-[11px] text-emerald-400 font-bold mt-2">
                      {result.quantifiable_metrics_count} Impact Metrics Detected
                    </div>
                  </div>
                </div>
              </div>

              {/* 4 Pillars Interactive Progress Bars */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.entries(result.scores_breakdown).map(([key, item]) => {
                  const pct = Math.round((item.score / item.max) * 100);
                  return (
                    <div key={key} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2.5 shadow-lg hover:border-slate-700 transition-all">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-slate-200">{item.label}</span>
                        <span className={pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-cyan-400' : 'text-amber-400'}>
                          {item.score} / {item.max} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
                        <div
                          className="bg-gradient-to-r from-emerald-500 via-teal-400 to-blue-500 h-full rounded-full transition-all duration-700 ease-out"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Header & Contact Integrity Card */}
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-lg">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-400" />
                  Header & Contact Integrity Audit
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${result.contact_audit.has_email ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
                    <Mail className="w-4 h-4 shrink-0" />
                    <span>Email {result.contact_audit.has_email ? '✓' : '✗'}</span>
                  </div>
                  <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${result.contact_audit.has_phone ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-rose-500/30 bg-rose-500/10 text-rose-300'}`}>
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Phone {result.contact_audit.has_phone ? '✓' : '✗'}</span>
                  </div>
                  <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${result.contact_audit.has_linkedin ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                    <Linkedin className="w-4 h-4 shrink-0" />
                    <span>LinkedIn {result.contact_audit.has_linkedin ? '✓' : 'Missing'}</span>
                  </div>
                  <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${result.contact_audit.has_github || result.contact_audit.has_portfolio ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' : 'border-amber-500/30 bg-amber-500/10 text-amber-300'}`}>
                    <Github className="w-4 h-4 shrink-0" />
                    <span>Portfolio {result.contact_audit.has_github || result.contact_audit.has_portfolio ? '✓' : 'Missing'}</span>
                  </div>
                </div>
              </div>

              {/* Interactive Result Tabs */}
              <div className="space-y-4">
                <div className="flex border-b border-slate-800 gap-2 pb-2 overflow-x-auto text-xs font-semibold">
                  <button
                    onClick={() => setActiveResultTab('overview')}
                    className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                      activeResultTab === 'overview'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'text-slate-400 hover:text-white bg-slate-900/40'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" /> Overview
                  </button>
                  <button
                    onClick={() => setActiveResultTab('enhancer')}
                    className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                      activeResultTab === 'enhancer'
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                        : 'text-slate-400 hover:text-white bg-slate-900/40'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Google XYZ Enhancer
                  </button>
                  <button
                    onClick={() => setActiveResultTab('recommendations')}
                    className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                      activeResultTab === 'recommendations'
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                        : 'text-slate-400 hover:text-white bg-slate-900/40'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5 text-blue-400" /> Action Checklist ({result.recommendations.length})
                  </button>
                  {result.red_flags.length > 0 && (
                    <button
                      onClick={() => setActiveResultTab('red_flags')}
                      className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                        activeResultTab === 'red_flags'
                          ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                          : 'text-rose-400 hover:text-white bg-rose-500/10'
                      }`}
                    >
                      <XCircle className="w-3.5 h-3.5" /> Red Flags ({result.red_flags.length})
                    </button>
                  )}
                  <button
                    onClick={() => setActiveResultTab('skills')}
                    className={`px-3.5 py-2 rounded-xl transition-all flex items-center gap-1.5 shrink-0 ${
                      activeResultTab === 'skills'
                        ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                        : 'text-slate-400 hover:text-white bg-slate-900/40'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" /> Tech Skills ({result.detected_skills.length})
                  </button>
                </div>

                {/* Sub-Tab 1: Google XYZ Enhancer */}
                {(activeResultTab === 'enhancer' || activeResultTab === 'overview') && result.sample_improvements.length > 0 && (
                  <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-emerald-400" />
                        Google XYZ Bullet Point Enhancer
                      </h4>
                      <span className="text-[11px] text-slate-400 font-medium">Accomplished [X] by [Y] measured by [Z]</span>
                    </div>

                    <div className="space-y-3">
                      {result.sample_improvements.map((item, idx) => (
                        <div key={idx} className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2.5 text-xs">
                          <div className="text-rose-400/90 line-through">
                            {item.original}
                          </div>
                          <div className="text-emerald-300 font-semibold flex items-start justify-between gap-3">
                            <div className="flex items-start gap-2">
                              <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                              <span>{item.improved}</span>
                            </div>
                            <button
                              onClick={() => copyImprovedBullet(item.improved, idx)}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 hover:text-white shrink-0 inline-flex items-center gap-1 transition-all"
                            >
                              {copiedIndex === idx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              {copiedIndex === idx ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                          <div className="text-[11px] text-slate-400 pt-1.5 border-t border-slate-900">
                            💡 <em>{item.reason}</em>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sub-Tab 2: Action Checklist */}
                {(activeResultTab === 'recommendations' || activeResultTab === 'overview') && result.recommendations.length > 0 && (
                  <div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-6 space-y-3 shadow-xl">
                    <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-2">
                      <Zap className="w-4 h-4 text-blue-400" />
                      High-Priority 95+ Score Checklist
                    </h4>
                    <ul className="space-y-3">
                      {result.recommendations.map((rec, idx) => (
                        <li key={idx} className="text-xs text-slate-200 flex items-start gap-3 bg-slate-950/40 p-3 rounded-xl border border-blue-500/10">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{rec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Sub-Tab 3: Red Flags */}
                {activeResultTab === 'red_flags' && result.red_flags.length > 0 && (
                  <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-6 space-y-3 shadow-xl">
                    <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-400" />
                      Detected ATS Parsing Red Flags
                    </h4>
                    <ul className="space-y-2.5">
                      {result.red_flags.map((flag, idx) => (
                        <li key={idx} className="text-xs text-slate-300 flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/60 border border-rose-500/10">
                          <span className="text-rose-400 font-bold text-sm">•</span>
                          <span className="leading-relaxed">{flag}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Sub-Tab 4: Extracted Skills & Action Verbs */}
                {(activeResultTab === 'skills' || activeResultTab === 'overview') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-lg">
                      <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Extracted Tech Stack & Keywords ({result.detected_skills.length})
                      </h5>
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                        {result.detected_skills.map((s, idx) => (
                          <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-lg">
                      <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Decisive Action Verbs Found ({result.strong_action_verbs_found.length})
                      </h5>
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pr-1">
                        {result.strong_action_verbs_found.map((v, idx) => (
                          <span key={idx} className="px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-300">
                            {v}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
