'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiSearchCorpus, apiCreateMatch, apiFetchLiveJobs } from '@/lib/api';
import { Briefcase, Sparkles, CheckCircle2, ArrowRight, RefreshCw, Zap, Target, ShieldCheck, MapPin, Calendar, Clock, ExternalLink, Globe, Filter } from 'lucide-react';

interface CorpusJobFeedProps {
  resumeId: number | null;
}

export default function CorpusJobFeed({ resumeId }: CorpusJobFeedProps) {
  const router = useRouter();
  const [corpusMatches, setCorpusMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingLive, setFetchingLive] = useState(false);
  const [processingMatchJobId, setProcessingMatchJobId] = useState<number | null>(null);

  // Filters State
  const [locationFilter, setLocationFilter] = useState<'all' | 'india' | 'global'>('all');
  const [expFilter, setExpFilter] = useState<'all' | 'entry' | 'mid' | 'senior'>('all');

  useEffect(() => {
    if (resumeId) {
      loadCorpusFeed(resumeId);
    }
  }, [resumeId]);

  const loadCorpusFeed = async (rid: number) => {
    setLoading(true);
    try {
      const data = await apiSearchCorpus(rid);
      setCorpusMatches(data);
    } catch (e) {
      console.error('Failed to search corpus:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleFetchLiveJobs = async () => {
    setFetchingLive(true);
    try {
      await apiFetchLiveJobs();
      if (resumeId) {
        await loadCorpusFeed(resumeId);
      }
    } catch (e) {
      console.error('Failed to fetch live jobs:', e);
    } finally {
      setFetchingLive(false);
    }
  };

  const handleDeepMatch = async (jobId: number) => {
    if (!resumeId) return;
    setProcessingMatchJobId(jobId);
    try {
      const match = await apiCreateMatch(resumeId, jobId);
      router.push(`/matches/${match.id}`);
    } catch (e) {
      console.error('Failed to trigger match:', e);
      setProcessingMatchJobId(null);
    }
  };

  // Filter items based on Location & Experience Level
  const filteredMatches = corpusMatches.filter((item) => {
    const j = item.job;
    const country = (j.country || '').toLowerCase();
    const location = (j.location || '').toLowerCase();
    const company = (j.company || '').toLowerCase();
    const title = (j.title || '').toLowerCase();
    const exp = (j.experience_level || '').toLowerCase();

    // Location filter
    if (locationFilter === 'india') {
      const isIndia = country === 'india' || 
                      location.includes('india') || 
                      location.includes('bengaluru') || 
                      location.includes('bangalore') || 
                      location.includes('hyderabad') || 
                      location.includes('gurgaon') || 
                      location.includes('mumbai') || 
                      location.includes('pune') || 
                      location.includes('delhi') || 
                      location.includes('noida') ||
                      company.includes('india') ||
                      title.includes('india');
      if (!isIndia) return false;
    }
    if (locationFilter === 'global') {
      const isIndia = country === 'india' || location.includes('india');
      if (isIndia) return false;
    }

    // Experience filter
    if (expFilter === 'entry' && !exp.includes('entry') && !exp.includes('fresher') && !exp.includes('junior') && !title.includes('fresh') && !title.includes('junior') && !title.includes('sde 1')) return false;
    if (expFilter === 'mid' && !exp.includes('mid')) return false;
    if (expFilter === 'senior' && !exp.includes('senior') && !title.includes('senior') && !title.includes('lead')) return false;

    return true;
  });

  const getStrengthBadge = (rating: string, score: number) => {
    if (score >= 75) {
      return (
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {rating} ({Math.round(score)}%)
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5" />
          {rating} ({Math.round(score)}%)
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold">
        {rating} ({Math.round(score)}%)
      </span>
    );
  };

  if (!resumeId) {
    return (
      <div className="glass-panel p-8 rounded-3xl text-center space-y-3 border border-slate-800">
        <Sparkles className="w-8 h-8 text-blue-400 mx-auto" />
        <p className="text-slate-300 text-sm font-medium">Upload or select a resume above to automatically scan & rank live jobs in the corpus!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Feed Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-indigo-400 animate-spin" />
            Live MNC & Tech Job Matches for Your Resume
          </h2>
          <p className="text-xs text-slate-400">Scanned & ranked via Hybrid RRF Engine</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleFetchLiveJobs}
            disabled={fetchingLive}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${fetchingLive ? 'animate-spin' : ''}`} />
            {fetchingLive ? 'Fetching MNC Jobs...' : 'Fetch Live MNC Openings'}
          </button>

          <button
            onClick={() => loadCorpusFeed(resumeId)}
            disabled={loading}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 hover:text-white transition-colors"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Location & Experience Filter Toolbar */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Location Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
            <MapPin className="w-3.5 h-3.5 text-rose-400" /> Location:
          </span>
          <button
            onClick={() => setLocationFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              locationFilter === 'all'
                ? 'bg-blue-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            All Locations
          </button>
          <button
            onClick={() => setLocationFilter('india')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex items-center gap-1 ${
              locationFilter === 'india'
                ? 'bg-emerald-600 text-white font-bold shadow-md shadow-emerald-600/20'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            🇮🇳 India Jobs
          </button>
          <button
            onClick={() => setLocationFilter('global')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors flex items-center gap-1 ${
              locationFilter === 'global'
                ? 'bg-indigo-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            🌐 Global Remote
          </button>
        </div>

        {/* Experience Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1 mr-1">
            <Filter className="w-3.5 h-3.5 text-indigo-400" /> Experience:
          </span>
          <button
            onClick={() => setExpFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              expFilter === 'all'
                ? 'bg-indigo-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            All Exp
          </button>
          <button
            onClick={() => setExpFilter('entry')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              expFilter === 'entry'
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Entry / Fresher (0-2 yrs)
          </button>
          <button
            onClick={() => setExpFilter('mid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              expFilter === 'mid'
                ? 'bg-amber-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Mid (2-5 yrs)
          </button>
          <button
            onClick={() => setExpFilter('senior')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              expFilter === 'senior'
                ? 'bg-purple-600 text-white font-bold'
                : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            Senior (5+ yrs)
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin" />
          <p className="text-slate-400 text-xs">Scanning live MNC job postings & computing match relevance...</p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="glass-panel p-8 rounded-3xl text-center text-slate-400 text-sm space-y-3">
          <p>No active jobs found matching the selected Location/Experience filters.</p>
          <button
            onClick={() => { setLocationFilter('all'); setExpFilter('all'); }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMatches.map((item, idx) => {
            const j = item.job;
            const postDateStr = j.post_date ? new Date(j.post_date).toLocaleDateString() : 'Recent';
            const endDateStr = j.end_date ? new Date(j.end_date).toLocaleDateString() : 'Open until filled';

            return (
              <div
                key={j.id}
                className="glass-panel p-6 rounded-3xl border border-slate-800 hover:border-slate-700 transition-all space-y-4 shadow-lg group"
              >
                {/* Header & Badges */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-indigo-400">#{idx + 1} Best Fit</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-bold flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        LIVE JOB
                      </span>
                      {j.country === 'India' && (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-600/20 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
                          🇮🇳 India Posting
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[11px] font-medium">
                        {j.experience_level || 'Entry Level'}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">
                      {j.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                      <span className="font-semibold text-slate-300 flex items-center gap-1">
                        <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                        {j.company || 'MNC'}
                      </span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-rose-400" />
                        {j.location || 'Remote'}
                      </span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        Posted: {postDateStr}
                      </span>
                      <span className="flex items-center gap-1 text-amber-400 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        Deadline: {endDateStr}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {getStrengthBadge(item.strength_rating, item.match_score)}
                    
                    <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-medium flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      ATS {Math.round(item.ats_score)}%
                    </span>
                  </div>
                </div>

                {/* Job Description snippet */}
                <p className="text-xs text-slate-300 line-clamp-3 bg-slate-950/50 p-3.5 rounded-xl border border-slate-900 leading-relaxed">
                  {j.description}
                </p>

                {/* Missing Skill Gaps */}
                {item.missing_skills?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-500 font-medium mr-1 flex items-center gap-1">
                      <Target className="w-3.5 h-3.5 text-rose-400" /> Skill Gaps:
                    </span>
                    {item.missing_skills.map((sk: string, skIdx: number) => (
                      <span
                        key={skIdx}
                        className="px-2.5 py-0.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px]"
                      >
                        + {sk}
                      </span>
                    ))}
                  </div>
                )}

                {/* Bottom Actions */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/60">
                  {j.url ? (
                    <a
                      href={j.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium transition-colors inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-blue-400" />
                      Apply on {j.company || 'Official Portal'}
                    </a>
                  ) : (
                    <span className="text-xs text-slate-500">Live Posting</span>
                  )}

                  <button
                    onClick={() => handleDeepMatch(j.id)}
                    disabled={processingMatchJobId === j.id}
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-600/20 flex items-center gap-2 disabled:opacity-50"
                  >
                    {processingMatchJobId === j.id ? 'Generating Analysis...' : 'Deep Precision Match & AI Report'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
