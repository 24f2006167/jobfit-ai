'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiGetMatch, apiGetProjectBlueprint, apiRegenerateProjects, getAuthToken } from '@/lib/api';
import ProjectBlueprintModal from '@/components/ProjectBlueprintModal';
import { Sparkles, CheckCircle2, AlertTriangle, FileText, Briefcase, RefreshCw, ArrowLeft, Lightbulb, Target, ShieldCheck, Code, Copy, Check, Dices, BookOpen } from 'lucide-react';
import Link from 'next/link';

export default function MatchDetailPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = Number(params?.id);

  const [matchData, setMatchData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Dynamic Projects State
  const [projectsList, setProjectsList] = useState<any[]>([]);
  const [regeneratingProjects, setRegeneratingProjects] = useState(false);

  // Blueprint Modal State
  const [selectedBlueprint, setSelectedBlueprint] = useState<any>(null);
  const [loadingBlueprint, setLoadingBlueprint] = useState<string | null>(null);

  useEffect(() => {
    if (!getAuthToken()) {
      router.push('/login');
      return;
    }

    if (!matchId) return;

    fetchMatch();
    const interval = setInterval(() => {
      fetchMatch();
    }, 2500);

    return () => clearInterval(interval);
  }, [matchId, router]);

  const fetchMatch = async () => {
    try {
      const data = await apiGetMatch(matchId);
      setMatchData(data);
      if (data.recommended_projects?.length > 0 && projectsList.length === 0) {
        setProjectsList(data.recommended_projects);
      }
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to load match record');
      setLoading(false);
    }
  };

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
      const blueprint = await apiGetProjectBlueprint(proj.title, proj.description, proj.tech_stack || []);
      setSelectedBlueprint(blueprint);
    } catch (e) {
      console.error('Failed to generate blueprint:', e);
    } finally {
      setLoadingBlueprint(null);
    }
  };

  const copyReportToClipboard = () => {
    if (!matchData) return;
    const text = `JobFit AI Analysis Report: ${matchData.job?.title}\nOverall Fit: ${matchData.score}%\nATS Score: ${matchData.ats_score}%\n\nMissing Skills:\n${(matchData.missing_skills || []).join(', ')}\n\nExplanation:\n${matchData.explanation}`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const getScoreColor = (score: number | null) => {
    if (!score) return 'text-slate-400 border-slate-700';
    if (score >= 75) return 'text-emerald-400 border-emerald-500/50 shadow-emerald-500/20';
    if (score >= 50) return 'text-amber-400 border-amber-500/50 shadow-amber-500/20';
    return 'text-rose-400 border-rose-500/50 shadow-rose-500/20';
  };

  if (loading && !matchData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 space-y-4">
        <RefreshCw className="w-10 h-10 text-blue-500 animate-spin" />
        <p className="text-slate-400 text-sm">Generating 360° Match & ATS Compatibility Report...</p>
      </div>
    );
  }

  if (error || !matchData) {
    return (
      <div className="max-w-xl mx-auto py-12 text-center space-y-4">
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
          {error || 'Match record not found.'}
        </div>
        <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-blue-400 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  const isProcessing = matchData.status === 'PENDING' || matchData.status === 'PROCESSING';
  const score = matchData.score ?? 0;
  const atsScore = matchData.ats_score ?? score;
  const missingSkills = matchData.missing_skills || [];
  const displayProjects = projectsList.length > 0 ? projectsList : (matchData.recommended_projects || []);
  const breakdown = matchData.score_breakdown || {
    skills_match: score,
    keyword_density: Math.min(score * 1.1, 95),
    impact_metrics: 80,
    tool_alignment: score
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Master Blueprint Modal */}
      {selectedBlueprint && (
        <ProjectBlueprintModal
          blueprint={selectedBlueprint}
          onClose={() => setSelectedBlueprint(null)}
        />
      )}

      {/* Top Header Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Link>

        <div className="flex items-center gap-3">
          <button
            onClick={copyReportToClipboard}
            className="px-3.5 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 hover:text-white transition-colors flex items-center gap-1.5"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Report Copied!' : 'Copy Full Report'}
          </button>

          {isProcessing && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              Analyzing in background...
            </div>
          )}
        </div>
      </div>

      {/* Target Position Info Banner */}
      <div className="glass-panel p-6 rounded-3xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[11px] font-bold">
              {matchData.strength_rating || 'Precision Analysis'}
            </span>
            {matchData.job?.is_active && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold">
                🟢 LIVE OPENING
              </span>
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-white">{matchData.job?.title || 'Target Job'}</h1>
          <p className="text-xs text-slate-400 font-semibold">{matchData.job?.company || 'Company'} • {matchData.job?.location || 'Remote'}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-blue-400" />
            <span className="truncate max-w-[180px]">{matchData.resume?.filename || 'Resume'}</span>
          </div>
          {matchData.job?.url && (
            <a
              href={matchData.job.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:text-white font-medium flex items-center gap-1 transition-colors"
            >
              Apply on Official Site
            </a>
          )}
        </div>
      </div>

      {/* Dual Gauges Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Match Score Gauge */}
        <div className="glass-panel p-8 rounded-3xl flex flex-col items-center justify-center text-center space-y-4 border border-slate-800">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Resume Job Match</h3>
          
          <div className={`relative w-44 h-44 rounded-full border-8 flex items-center justify-center shadow-2xl transition-all ${getScoreColor(score)}`}>
            <div className="text-center">
              <span className="text-5xl font-extrabold tracking-tight text-white">
                {isProcessing ? '--' : Math.round(score)}
              </span>
              <span className="text-xl font-bold text-slate-400">%</span>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-widest mt-1">
                {isProcessing ? 'Processing' : score >= 75 ? 'Strong Match' : score >= 50 ? 'Moderate Fit' : 'Needs Work'}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400">BM25 + Vector Embeddings + Reciprocal Rank Fusion</p>
        </div>

        {/* ATS Score Gauge */}
        <div className="glass-panel p-8 rounded-3xl flex flex-col items-center justify-center text-center space-y-4 border border-slate-800">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            ATS Compatibility Rating
          </h3>
          
          <div className={`relative w-44 h-44 rounded-full border-8 flex items-center justify-center shadow-2xl transition-all ${getScoreColor(atsScore)}`}>
            <div className="text-center">
              <span className="text-5xl font-extrabold tracking-tight text-white">
                {isProcessing ? '--' : Math.round(atsScore)}
              </span>
              <span className="text-xl font-bold text-slate-400">%</span>
              <p className="text-xs font-medium text-slate-400 uppercase tracking-widest mt-1">
                {isProcessing ? 'Processing' : atsScore >= 75 ? 'ATS Optimized' : 'Needs Keywords'}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400">Keyword Density + Formatting + Impact Metrics</p>
        </div>
      </div>

      {/* Resume Strength Multi-Metric Breakdown */}
      <div className="glass-panel p-8 rounded-3xl space-y-6 border border-slate-800">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Target className="w-5 h-5 text-blue-400" />
          Resume Strength Multi-Metric Breakdown
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-300">Technical Skills Match</span>
              <span className="text-blue-400 font-bold">{Math.round(breakdown.skills_match)}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                style={{ width: `${breakdown.skills_match}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-300">Keyword Alignment</span>
              <span className="text-indigo-400 font-bold">{Math.round(breakdown.keyword_density)}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: `${breakdown.keyword_density}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-300">Impact Metrics Density</span>
              <span className="text-purple-400 font-bold">{Math.round(breakdown.impact_metrics)}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-purple-500 rounded-full transition-all duration-500"
                style={{ width: `${breakdown.impact_metrics}%` }}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
              <span className="text-slate-300">Tool & Framework Coverage</span>
              <span className="text-emerald-400 font-bold">{Math.round(breakdown.tool_alignment)}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-900 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${breakdown.tool_alignment}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Identified Missing Skills & Gaps */}
      <div className="glass-panel p-8 rounded-3xl space-y-4 border border-slate-800">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-400" />
          Identified Skill Gaps & Keywords to Add
        </h3>

        {missingSkills.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {missingSkills.map((skill: string, idx: number) => (
              <span
                key={idx}
                className="px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs font-medium"
              >
                + {skill}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">No critical skill gaps identified!</p>
        )}
      </div>

      {/* Recommended Hands-on Projects Section */}
      <div className="glass-panel p-8 rounded-3xl space-y-6 border border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
              <Code className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white">Dynamic AI Recommended Projects</h3>
              <p className="text-xs text-slate-400">Build these projects to showcase hands-on production skills for this target role</p>
            </div>
          </div>

          <button
            onClick={handleRegenerateProjects}
            disabled={regeneratingProjects}
            className="px-3.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 text-xs font-semibold flex items-center gap-1.5 transition-colors self-start sm:self-auto"
          >
            <Dices className={`w-4 h-4 ${regeneratingProjects ? 'animate-spin' : ''}`} />
            {regeneratingProjects ? 'Regenerating...' : '🎲 Regenerate AI Projects'}
          </button>
        </div>

        {displayProjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {displayProjects.map((proj: any, idx: number) => (
              <div key={idx} className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <h4 className="font-bold text-white text-base text-purple-300">{proj.title}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed">{proj.description}</p>
                  {proj.tech_stack?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {proj.tech_stack.map((t: string, tIdx: number) => (
                        <span key={tIdx} className="px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-300 text-[11px] font-mono">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => handleViewBlueprint(proj)}
                  disabled={loadingBlueprint === proj.title}
                  className="w-full py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 font-semibold text-xs transition-colors flex items-center justify-center gap-2"
                >
                  <BookOpen className="w-4 h-4" />
                  {loadingBlueprint === proj.title ? 'Loading Blueprint...' : '📋 View Master Blueprint & Architecture'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">No project recommendations generated yet.</p>
        )}
      </div>

      {/* LLM Plain-English Explanation */}
      <div className="glass-panel p-8 rounded-3xl space-y-6 border border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">AI Plain-English Match Analysis</h3>
            <p className="text-xs text-slate-400">Detailed gap breakdown and actionable resume optimization recommendations</p>
          </div>
        </div>

        {isProcessing ? (
          <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
            <p className="text-sm text-slate-300 font-medium">Generating plain-English explanation...</p>
          </div>
        ) : matchData.explanation ? (
          <div className="prose prose-invert max-w-none text-slate-300 text-sm leading-relaxed space-y-4 whitespace-pre-line bg-slate-900/50 p-6 rounded-2xl border border-slate-800">
            {matchData.explanation}
          </div>
        ) : (
          <p className="text-sm text-slate-500 italic">No explanation available.</p>
        )}
      </div>
    </div>
  );
}
