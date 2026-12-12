'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { AnimatedNumber, EASE_EDITORIAL } from '@/components/MotionProvider';
import {
  apiGetMatch,
  apiGetProjectBlueprint,
  apiRegenerateProjects,
  getAuthToken,
  isSafeHttpUrl,
} from '@/lib/api';
import ProjectBlueprintModal from '@/components/ProjectBlueprintModal';
import {
  AlertTriangle,
  FileText,
  RefreshCw,
  ArrowLeft,
  Target,
  ShieldCheck,
  Code2,
  Copy,
  Check,
  BookOpen,
  ExternalLink,
  Shuffle,
  CheckCircle2,
} from 'lucide-react';

function renderStructuredExplanation(text: string) {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return paragraphs.map((para, idx) => {
    const match = para.match(/^\*\*(.+?)\*\*\s*([\s\S]*)$/);
    if (match) {
      return (
        <div key={idx} className="panel-well p-4 space-y-1.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-teal-400">
            {match[1].replace(/:$/, '')}
          </h4>
          <p className="text-sm text-zinc-300 leading-relaxed">{match[2]}</p>
        </div>
      );
    }
    return (
      <p key={idx} className="text-sm text-zinc-300 leading-relaxed">
        {para.replace(/\*\*/g, '')}
      </p>
    );
  });
}

export default function MatchDetailPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = Number(params?.id);

  const [matchData, setMatchData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [projectsList, setProjectsList] = useState<any[]>([]);
  const [regeneratingProjects, setRegeneratingProjects] = useState(false);
  const [selectedBlueprint, setSelectedBlueprint] = useState<any>(null);
  const [loadingBlueprint, setLoadingBlueprint] = useState<string | null>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!getAuthToken()) {
      router.push('/login');
      return;
    }
    if (!matchId) return;

    const pollMatch = async () => {
      try {
        const data = await apiGetMatch(matchId);
        setMatchData(data);
        if (data.recommended_projects?.length > 0) {
          setProjectsList((prev) => (prev.length === 0 ? data.recommended_projects : prev));
        }
        setLoading(false);

        if (data.status === 'COMPLETED' || data.status === 'FAILED') {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
          }
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load match record.');
        setLoading(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
    };

    pollMatch();
    intervalRef.current = setInterval(pollMatch, 2000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [matchId, router]);

  const handleRegenerateProjects = async () => {
    if (!matchData?.resume_id || !matchData?.job_id) return;
    setRegeneratingProjects(true);
    try {
      const newProjects = await apiRegenerateProjects(matchData.resume_id, matchData.job_id);
      setProjectsList(newProjects);
    } catch (e) {
      console.error('Failed to regenerate projects:', e);
    } finally {
      setRegeneratingProjects(false);
    }
  };

  const handleViewBlueprint = async (proj: any) => {
    setLoadingBlueprint(proj.title);
    try {
      const blueprint = await apiGetProjectBlueprint(
        proj.title,
        proj.description,
        proj.tech_stack || []
      );
      setSelectedBlueprint(blueprint);
    } catch (e) {
      console.error('Failed to generate blueprint:', e);
    } finally {
      setLoadingBlueprint(null);
    }
  };

  const copyReportToClipboard = () => {
    if (!matchData) return;
    const text = `JobFit Match Report: ${matchData.job?.title || 'Role'}
Company: ${matchData.job?.company || 'N/A'}
Match Score: ${matchData.score ?? 0}%
ATS Compatibility: ${matchData.ats_score ?? 0}%

Missing Skills:
${(matchData.missing_skills || []).join(', ') || 'None'}

Summary:
${(matchData.explanation || '').replace(/\*\*/g, '')}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const getScoreAccent = (value: number) => {
    if (value >= 75) return { text: 'text-emerald-400', stroke: '#10b981' };
    if (value >= 50) return { text: 'text-teal-400', stroke: '#14b8a6' };
    return { text: 'text-rose-400', stroke: '#f43f5e' };
  };

  if (loading && !matchData) {
    return (
      <div className="panel-card p-16 text-center space-y-3 max-w-2xl mx-auto">
        <RefreshCw className="w-7 h-7 text-teal-400 animate-spin mx-auto" />
        <p className="text-sm text-zinc-400">
          Computing hybrid match score, skill gaps, and ATS diagnostics...
        </p>
      </div>
    );
  }

  if (error || !matchData) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-sm">
          {error || 'Match record not found.'}
        </div>
        <Link href="/dashboard" className="btn-secondary text-xs">
          <ArrowLeft className="w-4 h-4" />
          Back to Workspace
        </Link>
      </div>
    );
  }

  const isProcessing = matchData.status === 'PENDING' || matchData.status === 'PROCESSING';
  const isFailed = matchData.status === 'FAILED';
  const score = matchData.score ?? 0;
  const atsScore = matchData.ats_score ?? score;
  const missingSkills = matchData.missing_skills || [];
  const displayProjects =
    projectsList.length > 0 ? projectsList : matchData.recommended_projects || [];
  const breakdown = matchData.score_breakdown || {
    skills_match: score,
    keyword_density: Math.min(score * 1.05, 95),
    impact_metrics: 60,
    tool_alignment: score,
  };

  const matchAccent = getScoreAccent(score);
  const atsAccent = getScoreAccent(atsScore);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
      className="space-y-7 max-w-5xl mx-auto"
    >
      <AnimatePresence>
        {selectedBlueprint && (
          <ProjectBlueprintModal
            blueprint={selectedBlueprint}
            onClose={() => setSelectedBlueprint(null)}
          />
        )}
      </AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Workspace
        </Link>

        <div className="flex items-center gap-2.5">
          {isProcessing && (
            <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-medium">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Processing match...
            </span>
          )}
          <button
            type="button"
            onClick={copyReportToClipboard}
            className="btn-secondary py-1.5 px-3.5 text-xs"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied Report
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy Report
              </>
            )}
          </button>
        </div>
      </div>

      {isFailed && (
        <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-sm flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>
            Analysis failed: {matchData.error_message || 'Unexpected processing error.'}
          </span>
        </div>
      )}

      <div className="panel-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md bg-teal-500/10 border border-teal-500/25 text-teal-300 text-xs font-semibold">
              {matchData.strength_rating || 'Match Analysis'}
            </span>
            {matchData.job?.source && (
              <span className="px-2.5 py-0.5 rounded-md bg-carbon-850 border border-carbon-700 text-zinc-300 text-xs font-medium">
                {matchData.job.source}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {matchData.job?.title || 'Target Role'}
          </h1>
          <p className="text-xs text-zinc-400 font-medium">
            {matchData.job?.company || 'Company'} · {matchData.job?.location || 'Remote'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 panel-well text-xs text-zinc-300">
            <FileText className="w-3.5 h-3.5 text-teal-400" />
            <span className="truncate max-w-[180px] font-medium">
              {matchData.resume?.filename || 'Resume'}
            </span>
          </div>
          {isSafeHttpUrl(matchData.job?.url) && (
            <a
              href={matchData.job.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary py-2 px-3.5 text-xs"
            >
              Official Job Post
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          {
            title: 'Hybrid Role Match Score',
            subtitle: 'BM25 + 256-dim TF-IDF vectors + RRF',
            value: score,
            accent: matchAccent,
            statusLabel: isProcessing
              ? 'Processing'
              : score >= 75
              ? 'Strong Match'
              : score >= 50
              ? 'Moderate Fit'
              : 'Needs Alignment',
          },
          {
            title: 'ATS Compatibility Rating',
            subtitle: 'Keyword density + formatting + impact metrics',
            value: atsScore,
            accent: atsAccent,
            statusLabel: isProcessing
              ? 'Processing'
              : atsScore >= 75
              ? 'ATS Ready'
              : 'Needs Keywords',
          },
        ].map((card) => {
          const offset = isProcessing ? 282.7 : 282.7 - (282.7 * card.value) / 100;
          return (
            <div key={card.title} className="panel-card p-6 sm:p-7 flex items-center gap-6">
              <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
                <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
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
                    stroke={card.accent.stroke}
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray="282.7"
                    initial={{ strokeDashoffset: 282.7 }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className={`text-3xl font-bold font-mono tabular-nums ${card.accent.text}`}
                  >
                    {isProcessing ? '--' : <AnimatedNumber value={card.value} />}
                  </span>
                  <span className="text-[10px] font-semibold text-zinc-500 uppercase">percent</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {card.title}
                </h2>
                <p className="text-lg font-bold text-white">{card.statusLabel}</p>
                <p className="text-xs text-zinc-400">{card.subtitle}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="panel-card p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-teal-400" />
          <h3 className="text-base font-bold text-white">Score Breakdown</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {[
            { label: 'Technical Skills Match', value: breakdown.skills_match, color: 'bg-teal-500' },
            { label: 'Keyword Alignment', value: breakdown.keyword_density, color: 'bg-zinc-300' },
            { label: 'Impact Metrics Density', value: breakdown.impact_metrics, color: 'bg-emerald-500' },
            { label: 'Tool & Stack Coverage', value: breakdown.tool_alignment, color: 'bg-teal-400' },
          ].map((metric) => (
            <div key={metric.label} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-zinc-300">{metric.label}</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {Math.round(metric.value)}%
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-carbon-950 border border-carbon-800 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, Math.max(0, metric.value))}%` }}
                  transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
                  className={`h-full rounded-full ${metric.color}`}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-card p-6 space-y-3.5">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          Missing Skills &amp; Keywords
        </h3>
        {missingSkills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {missingSkills.map((skill: string, idx: number) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-mono font-medium"
              >
                + {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-emerald-300 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            All core job skills detected in your resume.
          </p>
        )}
      </div>

      <div className="panel-card p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-teal-400" />
          <div>
            <h3 className="text-base font-bold text-white">Structured Match Explanation</h3>
            <p className="text-xs text-zinc-400">
              Evidence-backed strengths, gaps, and actionable next steps
            </p>
          </div>
        </div>

        {isProcessing ? (
          <div className="panel-well p-8 text-center space-y-2">
            <RefreshCw className="w-6 h-6 text-teal-400 animate-spin mx-auto" />
            <p className="text-xs text-zinc-400">Generating structured explanation...</p>
          </div>
        ) : matchData.explanation ? (
          <div className="space-y-3">{renderStructuredExplanation(matchData.explanation)}</div>
        ) : (
          <p className="text-xs text-zinc-500">No explanation available for this match.</p>
        )}
      </div>

      <div className="panel-card p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Code2 className="w-4 h-4 text-teal-400" />
            <div>
              <h3 className="text-base font-bold text-white">Recommended Portfolio Projects</h3>
              <p className="text-xs text-zinc-400">
                Targeted engineering builds to close missing skill gaps for this role
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRegenerateProjects}
            disabled={regeneratingProjects}
            className="btn-secondary py-1.5 px-3.5 text-xs self-start sm:self-auto"
          >
            <Shuffle className={`w-3.5 h-3.5 text-teal-400 ${regeneratingProjects ? 'animate-spin' : ''}`} />
            {regeneratingProjects ? 'Refreshing...' : 'Refresh Suggestions'}
          </button>
        </div>

        {displayProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayProjects.map((proj: any, idx: number) => (
              <div
                key={idx}
                className="p-5 panel-well flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <h4 className="font-semibold text-white text-sm leading-snug">{proj.title}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{proj.description}</p>
                  {proj.tech_stack?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {proj.tech_stack.map((t: string, tIdx: number) => (
                        <span
                          key={tIdx}
                          className="px-2 py-0.5 rounded-md bg-carbon-900 border border-carbon-700 text-teal-300 text-[11px] font-mono"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleViewBlueprint(proj)}
                  disabled={loadingBlueprint === proj.title}
                  className="btn-primary w-full py-2 text-xs"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {loadingBlueprint === proj.title
                    ? 'Loading Blueprint...'
                    : 'View Architecture Blueprint'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">No project recommendations generated yet.</p>
        )}
      </div>
    </motion.div>
  );
}
