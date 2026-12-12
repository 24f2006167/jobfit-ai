'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedNumber, SPRING_SNAPPY, EASE_EDITORIAL } from '@/components/MotionProvider';
import {
  apiListResumes,
  apiCheckAtsScore,
  apiUploadAndCheckAtsScore,
  getAuthToken,
} from '@/lib/api';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  FileText,
  Upload,
  Target,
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
  BarChart3,
  Award,
  Wrench,
  ListChecks,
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
  { label: 'Full-Stack Engineer', value: 'Full-Stack Software Engineer' },
  { label: 'ML / AI Engineer', value: 'Machine Learning & AI Engineer' },
  { label: 'Data Scientist', value: 'Data Scientist & Analytics' },
  { label: 'Backend Engineer', value: 'Backend Software Engineer' },
  { label: 'Frontend Engineer', value: 'Frontend React / Next.js Engineer' },
  { label: 'Cloud & DevOps', value: 'DevOps & Cloud Systems Engineer' },
];

export default function ATSCheckerPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [rawResumeText, setRawResumeText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [targetRole, setTargetRole] = useState('');
  const [activeInputTab, setActiveInputTab] = useState<'upload' | 'paste' | 'saved'>('upload');
  const [activeResultTab, setActiveResultTab] = useState<
    'overview' | 'red_flags' | 'recommendations' | 'enhancer' | 'skills'
  >('overview');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ATSResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [reportCopied, setReportCopied] = useState(false);

  const loadResumes = async () => {
    try {
      const data = await apiListResumes();
      setResumes(data);
      if (data.length > 0) {
        setSelectedResumeId(data[0].id);
      }
    } catch {
      // Ignore silent load error
    }
  };

  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      setIsAuthenticated(true);
      void loadResumes();
    });
    return () => {
      active = false;
    };
  }, []);

  const evaluateFile = async (file: File, roleOverride?: string) => {
    setSelectedFile(file);
    setError(null);
    setLoading(true);
    try {
      const data = await apiUploadAndCheckAtsScore(file, roleOverride ?? (targetRole || undefined));
      setResult(data);
      setActiveResultTab('overview');
    } catch (err: any) {
      setError(err.message || 'Failed to analyze uploaded file.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      evaluateFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      evaluateFile(file);
    }
  };

  const runEvaluation = async (roleOverride?: string) => {
    setLoading(true);
    setError(null);
    const effectiveRole = (roleOverride !== undefined ? roleOverride : targetRole) || undefined;
    try {
      let data: ATSResult;
      if (activeInputTab === 'upload') {
        if (!selectedFile) {
          throw new Error('Please select or drop a PDF or TXT resume file.');
        }
        data = await apiUploadAndCheckAtsScore(selectedFile, effectiveRole);
      } else if (activeInputTab === 'saved') {
        if (!selectedResumeId) {
          throw new Error('Please select a saved resume.');
        }
        data = await apiCheckAtsScore({
          resume_id: selectedResumeId,
          target_role: effectiveRole,
        });
      } else {
        if (!rawResumeText.trim()) {
          throw new Error('Please paste your resume text to evaluate.');
        }
        data = await apiCheckAtsScore({
          raw_text: rawResumeText,
          target_role: effectiveRole,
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

  const handleSelectRolePreset = (roleValue: string) => {
    setTargetRole(roleValue);
    const hasInput =
      (activeInputTab === 'upload' && selectedFile) ||
      (activeInputTab === 'paste' && rawResumeText.trim()) ||
      (activeInputTab === 'saved' && selectedResumeId);
    if (result && hasInput) {
      runEvaluation(roleValue);
    }
  };

  const copyImprovedBullet = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const copyFullReport = () => {
    if (!result) return;
    const summary = `JobFit ATS Scorecard: ${result.overall_score}/100 (${result.pass_probability} Pass Probability)
Target Role: ${result.target_role}
Quantifiable Metrics Found: ${result.quantifiable_metrics_count}
Recommendations:
${result.recommendations.map((r) => `- ${r}`).join('\n')}`;

    navigator.clipboard.writeText(summary);
    setReportCopied(true);
    setTimeout(() => setReportCopied(false), 2000);
  };

  const getScoreTheme = (score: number) => {
    if (score >= 80) {
      return {
        text: 'text-emerald-400',
        stroke: '#10b981',
        badge: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
      };
    }
    if (score >= 60) {
      return {
        text: 'text-teal-400',
        stroke: '#14b8a6',
        badge: 'bg-teal-500/10 text-teal-300 border-teal-500/25',
      };
    }
    if (score >= 45) {
      return {
        text: 'text-amber-400',
        stroke: '#f59e0b',
        badge: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
      };
    }
    return {
      text: 'text-rose-400',
      stroke: '#f43f5e',
      badge: 'bg-rose-500/10 text-rose-300 border-rose-500/25',
    };
  };

  const theme = result ? getScoreTheme(result.overall_score) : getScoreTheme(0);
  const strokeDashoffset = result ? 282.7 - (282.7 * result.overall_score) / 100 : 282.7;

  return (
    <div className="space-y-8">
      <div className="text-center space-y-4 pt-2 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-carbon-900 border border-carbon-700 text-teal-400 text-xs font-medium">
          <span className="w-2 h-2 rounded-full bg-teal-400" />
          4-Pillar ATS Compliance Rubric
        </div>

        <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
          Applicant Tracking System{' '}
          <span className="text-teal-400">Score &amp; Audit</span>
        </h1>

        <p className="text-zinc-400 text-sm sm:text-base leading-relaxed">
          Evaluates quantifiable metrics, section headers, contact integrity, and role-weighted technical skills with dynamic XYZ bullet rewrites.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="text-xs text-zinc-400 font-medium mr-1 flex items-center gap-1">
            <Target className="w-3.5 h-3.5 text-teal-400" /> Target Role:
          </span>
          {ROLE_PRESETS.map((preset) => (
            <motion.button
              key={preset.value}
              type="button"
              whileHover={{ y: -2, scale: 1.03 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={() => handleSelectRolePreset(preset.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                targetRole === preset.value
                  ? 'bg-zinc-100 text-zinc-950 border-zinc-100 font-semibold'
                  : 'bg-carbon-900 border-carbon-700 text-zinc-300 hover:text-white hover:border-zinc-500'
              }`}
            >
              {preset.label}
            </motion.button>
          ))}
        </div>
      </div>

      {!isAuthenticated && (
        <div className="panel-card p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-zinc-300">
            <span className="font-semibold text-white">Guest Audit Mode:</span> Drop any PDF or TXT resume to run a full compliance audit without signing in.
          </div>
          <Link href="/login" className="btn-secondary py-1.5 px-3.5 text-xs shrink-0">
            <LogIn className="w-3.5 h-3.5 text-teal-400" />
            Sign In for History
          </Link>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        <div className="lg:col-span-5 panel-card p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-carbon-800 pb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-teal-400" />
              Resume Source
            </h2>

            <div className="inline-flex p-1 bg-carbon-950 rounded-lg border border-carbon-700 text-xs">
              <button
                type="button"
                onClick={() => setActiveInputTab('upload')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  activeInputTab === 'upload'
                    ? 'bg-carbon-800 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Upload
              </button>
              <button
                type="button"
                onClick={() => setActiveInputTab('paste')}
                className={`px-3 py-1 rounded-md font-medium transition-colors ${
                  activeInputTab === 'paste'
                    ? 'bg-carbon-800 text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Paste Text
              </button>
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => setActiveInputTab('saved')}
                  className={`px-3 py-1 rounded-md font-medium transition-colors ${
                    activeInputTab === 'saved'
                      ? 'bg-carbon-800 text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Saved
                </button>
              )}
            </div>
          </div>

          {activeInputTab === 'upload' && (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${
                dragActive
                  ? 'border-teal-400 bg-teal-500/10'
                  : 'border-carbon-700 bg-carbon-950 hover:border-teal-500/60'
              }`}
            >
              <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/25 text-teal-400 mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <span className="text-sm font-semibold text-white text-center">
                {selectedFile ? selectedFile.name : 'Click to Browse or Drag & Drop'}
              </span>
              <span className="text-xs text-zinc-400 mt-1 text-center">
                {selectedFile
                  ? `${(selectedFile.size / 1024).toFixed(1)} KB loaded · Drop another file to replace`
                  : 'Supports PDF (.pdf) & Text (.txt)'}
              </span>
              <input
                type="file"
                accept=".pdf,.txt"
                disabled={loading}
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}

          {activeInputTab === 'paste' && (
            <div className="space-y-2">
              <label htmlFor="ats-paste-textarea" className="text-xs font-medium text-zinc-300">
                Paste Resume Text
              </label>
              <textarea
                id="ats-paste-textarea"
                value={rawResumeText}
                onChange={(e) => setRawResumeText(e.target.value)}
                placeholder="Paste your contact header, summary, experience bullets, education, and skills..."
                rows={9}
                className="input-base font-mono text-xs resize-y"
              />
            </div>
          )}

          {activeInputTab === 'saved' && isAuthenticated && (
            <div className="space-y-2">
              <span className="text-xs font-medium text-zinc-300 block">
                Select a Saved Resume
              </span>
              {resumes.length === 0 ? (
                <div className="text-center py-8 px-4 panel-well space-y-2">
                  <p className="text-xs text-zinc-400">No saved resumes found.</p>
                  <button
                    type="button"
                    onClick={() => setActiveInputTab('upload')}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    Upload File Instead
                  </button>
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {resumes.map((res) => (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => setSelectedResumeId(res.id)}
                      className={`w-full p-3 rounded-lg border text-left transition-all flex items-center justify-between ${
                        selectedResumeId === res.id
                          ? 'border-teal-500/50 bg-teal-500/10 text-white font-semibold'
                          : 'border-carbon-800 bg-carbon-950 text-zinc-300 hover:border-carbon-700'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate text-xs">
                        <FileText className="w-4 h-4 text-teal-400 shrink-0" />
                        <span className="truncate">{res.filename}</span>
                      </span>
                      {selectedResumeId === res.id && (
                        <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5 pt-2 border-t border-carbon-800">
            <label
              htmlFor="ats-target-role"
              className="text-xs font-medium text-zinc-300 flex items-center justify-between"
            >
              <span>Target Job Title</span>
              <span className="text-[11px] text-zinc-500">Optional</span>
            </label>
            <input
              id="ats-target-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="e.g. Senior Backend Software Engineer"
              className="input-base text-xs"
            />
          </div>

          <button
            type="button"
            onClick={() => runEvaluation()}
            disabled={loading}
            className="btn-primary w-full py-3"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Running Compliance Audit...
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                Run Full ATS Audit
              </>
            )}
          </button>
        </div>

        <div className="lg:col-span-7 space-y-6">
          {!result && !loading && (
            <div className="panel-card p-12 text-center space-y-5">
              <div className="w-14 h-14 rounded-xl bg-teal-500/10 border border-teal-500/25 text-teal-400 flex items-center justify-center mx-auto">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white">Ready for Instant ATS Audit</h3>
                <p className="text-zinc-400 text-sm max-w-md mx-auto leading-relaxed">
                  Drop a PDF/TXT resume or paste text on the left to inspect your 4-pillar compliance score, red flags, and dynamic XYZ bullet rewrites.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 text-xs text-zinc-300">
                <span className="px-3 py-1 rounded-md panel-well">Quantifiable Metrics</span>
                <span className="px-3 py-1 rounded-md panel-well">Header Parsing</span>
                <span className="px-3 py-1 rounded-md panel-well">XYZ Bullet Rewrites</span>
              </div>
            </div>
          )}

          {result && (
            <motion.div
              key={`${result.overall_score}-${result.target_role}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="space-y-5"
            >
              <div className="panel-card p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="45"
                        stroke="rgb(var(--c-border-subtle))"
                        strokeWidth="8"
                        fill="transparent"
                      />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r="45"
                        stroke={theme.stroke}
                        strokeWidth="8"
                        fill="transparent"
                        strokeDasharray="282.7"
                        initial={{ strokeDashoffset: 282.7 }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className={`text-2xl font-bold font-mono tabular-nums ${theme.text}`}>
                        <AnimatedNumber value={result.overall_score} />
                      </span>
                      <span className="text-[10px] font-semibold text-zinc-500">/ 100</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${theme.badge}`}>
                        {result.pass_probability} Pass Rate
                      </span>
                      <span className="text-xs text-zinc-400 tabular-nums">
                        {result.word_count} words · {result.line_count} lines
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-white">
                      {result.overall_score >= 80
                        ? 'ATS-Ready Resume Structure'
                        : result.overall_score >= 60
                        ? 'Strong Foundation with Key Gaps'
                        : 'Structural Optimization Needed'}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Evaluated for: <span className="text-teal-300 font-semibold">{result.target_role}</span>
                    </p>
                  </div>
                </div>

                <div className="text-center sm:text-right shrink-0 space-y-2">
                  <button
                    type="button"
                    onClick={copyFullReport}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    {reportCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Summary
                      </>
                    )}
                  </button>
                  <p className="text-xs font-mono font-semibold text-teal-400 tabular-nums">
                    {result.quantifiable_metrics_count} quantified metrics
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {Object.entries(result.scores_breakdown).map(([key, item]) => {
                  const pct = Math.round((item.score / item.max) * 100);
                  return (
                    <div key={key} className="panel-card p-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-200">{item.label}</span>
                        <span className="font-mono font-bold text-white tabular-nums">
                          {item.score}/{item.max} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full bg-carbon-950 rounded-full h-2 overflow-hidden border border-carbon-800">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
                          className={`h-full rounded-full ${
                            pct >= 75
                              ? 'bg-emerald-500'
                              : pct >= 50
                              ? 'bg-teal-500'
                              : 'bg-amber-500'
                          }`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="panel-card p-5 space-y-3">
                <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-teal-400" />
                  Header &amp; Contact Audit
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Email', ok: result.contact_audit.has_email, Icon: Mail, required: true },
                    { label: 'Phone', ok: result.contact_audit.has_phone, Icon: Phone, required: true },
                    { label: 'LinkedIn', ok: result.contact_audit.has_linkedin, Icon: Linkedin, required: false },
                    {
                      label: 'GitHub / Web',
                      ok: result.contact_audit.has_github || result.contact_audit.has_portfolio,
                      Icon: Github,
                      required: false,
                    },
                  ].map((item) => {
                    const Icon = item.Icon;
                    const cls = item.ok
                      ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-300'
                      : item.required
                      ? 'border-rose-500/25 bg-rose-500/10 text-rose-300'
                      : 'border-amber-500/25 bg-amber-500/10 text-amber-300';
                    return (
                      <div
                        key={item.label}
                        className={`p-2.5 rounded-lg border text-xs font-medium flex items-center gap-2 ${cls}`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {item.label}: {item.ok ? 'Found' : 'Missing'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-carbon-900 border border-carbon-700 text-xs font-medium">
                  {[
                    { id: 'overview', label: 'Overview', icon: BarChart3 },
                    { id: 'enhancer', label: 'Bullet Rewrites', icon: Wrench },
                    {
                      id: 'recommendations',
                      label: `Checklist (${result.recommendations.length})`,
                      icon: ListChecks,
                    },
                    ...(result.red_flags.length > 0
                      ? [
                          {
                            id: 'red_flags',
                            label: `Red Flags (${result.red_flags.length})`,
                            icon: XCircle,
                          },
                        ]
                      : []),
                    {
                      id: 'skills',
                      label: `Skills & Verbs (${result.detected_skills.length})`,
                      icon: Award,
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeResultTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveResultTab(tab.id as any)}
                        className={`relative px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors ${
                          active
                            ? 'text-zinc-950 font-semibold'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="ats-result-tab"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-md bg-zinc-100"
                          />
                        )}
                        <Icon className="w-3.5 h-3.5 relative z-10" />
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {(activeResultTab === 'enhancer' || activeResultTab === 'overview') &&
                  result.sample_improvements.length > 0 && (
                    <div className="panel-card p-5 space-y-3.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <h4 className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
                          XYZ Bullet Enhancements (From Your Resume)
                        </h4>
                        <span className="text-[11px] text-zinc-400">
                          Accomplished [X], measured by [Y], by doing [Z]
                        </span>
                      </div>

                      <div className="space-y-3">
                        {result.sample_improvements.map((item, idx) => (
                          <div key={idx} className="p-4 panel-well space-y-2 text-xs">
                            <p className="text-rose-400/90 line-through">{item.original}</p>
                            <div className="flex items-start justify-between gap-3 text-emerald-300 font-semibold">
                              <div className="flex items-start gap-2">
                                <ArrowRight className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                                <span>{item.improved}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => copyImprovedBullet(item.improved, idx)}
                                className="btn-secondary py-1 px-2.5 text-[11px] shrink-0"
                              >
                                {copiedIndex === idx ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-400" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="text-[11px] text-zinc-400 pt-1.5 border-t border-carbon-800">
                              {item.reason}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {(activeResultTab === 'recommendations' || activeResultTab === 'overview') &&
                  result.recommendations.length > 0 && (
                    <div className="panel-card p-5 space-y-3">
                      <h4 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                        Actionable Improvement Checklist
                      </h4>
                      <ul className="space-y-2">
                        {result.recommendations.map((rec, idx) => (
                          <li
                            key={idx}
                            className="text-xs text-zinc-200 flex items-start gap-2.5 p-3 panel-well"
                          >
                            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                            <span className="leading-relaxed">{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {activeResultTab === 'red_flags' && result.red_flags.length > 0 && (
                  <div className="panel-card p-5 space-y-3 border-rose-500/30">
                    <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider flex items-center gap-2">
                      <XCircle className="w-4 h-4 text-rose-400" />
                      Detected ATS Red Flags
                    </h4>
                    <ul className="space-y-2">
                      {result.red_flags.map((flag, idx) => (
                        <li
                          key={idx}
                          className="text-xs text-rose-200 flex items-start gap-2.5 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20"
                        >
                          <span className="font-bold">·</span>
                          <span>{flag}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(activeResultTab === 'skills' || activeResultTab === 'overview') && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="panel-card p-5 space-y-2.5">
                      <h5 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                        Detected Skills ({result.detected_skills.length})
                      </h5>
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {result.detected_skills.map((s, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 panel-well text-[11px] font-mono text-zinc-200"
                          >
                            {s}
                          </span>
                        ))}
                        {result.detected_skills.length === 0 && (
                          <span className="text-xs text-zinc-500">No standard tech keywords detected.</span>
                        )}
                      </div>
                    </div>

                    <div className="panel-card p-5 space-y-2.5">
                      <h5 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                        Action Verbs Found ({result.strong_action_verbs_found.length})
                      </h5>
                      <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto">
                        {result.strong_action_verbs_found.map((v, idx) => (
                          <span
                            key={idx}
                            className="px-2.5 py-1 rounded-md bg-teal-500/10 border border-teal-500/25 text-[11px] font-medium text-teal-300"
                          >
                            {v}
                          </span>
                        ))}
                        {result.strong_action_verbs_found.length === 0 && (
                          <span className="text-xs text-zinc-500">No strong action verbs detected.</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
