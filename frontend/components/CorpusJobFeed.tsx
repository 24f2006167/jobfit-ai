'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { apiSearchCorpus, apiCreateMatch, apiFetchLiveJobs, isSafeHttpUrl } from '@/lib/api';
import { EASE_EDITORIAL } from '@/components/MotionProvider';
import {
  Briefcase,
  ArrowRight,
  RefreshCw,
  MapPin,
  Calendar,
  Clock,
  ExternalLink,
  Search,
  AlertCircle,
  FileText,
  SlidersHorizontal,
  CheckCircle2,
} from 'lucide-react';

interface CorpusJobFeedProps {
  resumeId: number | null;
  onCorpusLoaded?: (count: number) => void;
}

export default function CorpusJobFeed({ resumeId, onCorpusLoaded }: CorpusJobFeedProps) {
  const router = useRouter();
  const [corpusMatches, setCorpusMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingLive, setFetchingLive] = useState(false);
  const [error, setError] = useState('');
  const [processingMatchJobId, setProcessingMatchJobId] = useState<number | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState<'all' | 'india' | 'global'>('all');
  const [expFilter, setExpFilter] = useState<'all' | 'entry' | 'mid' | 'senior'>('all');

  const loadCorpusFeed = useCallback(async (rid: number) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiSearchCorpus(rid);
      setCorpusMatches(data);
      onCorpusLoaded?.(data.length);
    } catch (e: any) {
      setError(e.message || 'Failed to rank live jobs.');
    } finally {
      setLoading(false);
    }
  }, [onCorpusLoaded]);

  useEffect(() => {
    if (!resumeId) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadCorpusFeed(resumeId);
    });
    return () => {
      active = false;
    };
  }, [resumeId, loadCorpusFeed]);

  const handleFetchLiveJobs = async () => {
    setFetchingLive(true);
    setError('');
    try {
      await apiFetchLiveJobs();
      if (resumeId) {
        await loadCorpusFeed(resumeId);
      }
    } catch (e: any) {
      setError(e.message || 'Could not sync live job feeds.');
    } finally {
      setFetchingLive(false);
    }
  };

  const handleDeepMatch = async (jobId: number) => {
    if (!resumeId) return;
    setProcessingMatchJobId(jobId);
    setError('');
    try {
      const match = await apiCreateMatch(resumeId, jobId);
      router.push(`/matches/${match.id}`);
    } catch (e: any) {
      setError(e.message || 'Failed to trigger match analysis.');
      setProcessingMatchJobId(null);
    }
  };

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return corpusMatches.filter((item) => {
      const j = item.job;
      const country = (j.country || '').toLowerCase();
      const location = (j.location || '').toLowerCase();
      const company = (j.company || '').toLowerCase();
      const title = (j.title || '').toLowerCase();
      const desc = (j.description || '').toLowerCase();
      const exp = (j.experience_level || '').toLowerCase();

      if (q) {
        const normalizedQ = q === 'indian' ? 'india' : q;
        const hitsQuery =
          title.includes(normalizedQ) ||
          company.includes(normalizedQ) ||
          location.includes(normalizedQ) ||
          country.includes(normalizedQ) ||
          desc.includes(normalizedQ);
        if (!hitsQuery) return false;
      }

      if (locationFilter === 'india') {
        if (country !== 'india') return false;
      } else if (locationFilter === 'global') {
        if (country === 'india') return false;
      }

      if (
        expFilter === 'entry' &&
        !exp.includes('entry') &&
        !exp.includes('fresher') &&
        !exp.includes('junior') &&
        !title.includes('junior') &&
        !title.includes('intern')
      ) {
        return false;
      }
      if (expFilter === 'mid' && !exp.includes('mid')) {
        return false;
      }
      if (
        expFilter === 'senior' &&
        !exp.includes('senior') &&
        !title.includes('senior') &&
        !title.includes('staff') &&
        !title.includes('lead')
      ) {
        return false;
      }

      return true;
    });
  }, [corpusMatches, searchQuery, locationFilter, expFilter]);

  const getScoreBadge = (rating: string, score: number) => {
    if (score >= 75) {
      return (
        <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-semibold tabular-nums">
          {Math.round(score)}% · {rating}
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold tabular-nums">
          {Math.round(score)}% · {rating}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-semibold tabular-nums">
        {Math.round(score)}% · {rating}
      </span>
    );
  };

  if (!resumeId) {
    return (
      <div className="panel-card p-10 text-center space-y-2.5">
        <FileText className="w-8 h-8 text-teal-400 mx-auto" />
        <h3 className="text-base font-semibold text-white">
          Upload or select a resume above to rank real live job openings
        </h3>
        <p className="text-xs text-zinc-400 max-w-md mx-auto">
          Scores verified openings from official Greenhouse &amp; Lever India career boards plus RemoteOK, Jobicy, Remotive, and Arbeitnow.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">
            Verified Live Job Matches ({filteredMatches.length} of {corpusMatches.length})
          </h2>
          <p className="text-xs text-zinc-400">
            Official company ATS boards (Stripe, MongoDB, Databricks, Meesho, Paytm, GitLab, Groww) &amp; public tech feeds · Ranked by RRF
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleFetchLiveJobs}
            disabled={fetchingLive}
            className="btn-secondary py-2 px-3.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-teal-400 ${fetchingLive ? 'animate-spin' : ''}`} />
            {fetchingLive ? 'Syncing Real Jobs...' : 'Sync Live Jobs'}
          </button>
          <button
            type="button"
            onClick={() => loadCorpusFeed(resumeId)}
            disabled={loading}
            className="btn-secondary py-2 px-3 text-xs"
          >
            Re-rank
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="panel-card p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by role title, company, location, or tech stack..."
            className="input-base pl-10"
          />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <MapPin className="w-3.5 h-3.5 text-teal-400" /> Region:
            </span>
            {[
              { id: 'all', label: 'All Locations' },
              { id: 'india', label: 'India' },
              { id: 'global', label: 'Global / Remote' },
            ].map((opt) => (
              <motion.button
                key={opt.id}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setLocationFilter(opt.id as 'all' | 'india' | 'global')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  locationFilter === opt.id
                    ? 'bg-zinc-100 text-zinc-950 font-semibold'
                    : 'bg-carbon-950 border border-carbon-700 text-zinc-400 hover:text-white hover:border-zinc-600'
                }`}
              >
                {opt.label}
              </motion.button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-1 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" /> Level:
            </span>
            {[
              { id: 'all', label: 'All Levels' },
              { id: 'entry', label: 'Entry / Junior' },
              { id: 'mid', label: 'Mid Level' },
              { id: 'senior', label: 'Senior / Lead' },
            ].map((opt) => (
              <motion.button
                key={opt.id}
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setExpFilter(opt.id as 'all' | 'entry' | 'mid' | 'senior')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  expFilter === opt.id
                    ? 'bg-teal-600 text-white font-semibold'
                    : 'bg-carbon-950 border border-carbon-700 text-zinc-400 hover:text-white hover:border-zinc-600'
                }`}
              >
                {opt.label}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="panel-card p-14 text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-teal-400 animate-spin mx-auto" />
          <p className="text-xs text-zinc-400">
            Scoring verified job postings against your resume...
          </p>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="panel-card p-10 text-center space-y-3">
          <p className="text-sm text-zinc-400">
            No live postings match the selected search or filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setLocationFilter('all');
              setExpFilter('all');
            }}
            className="btn-secondary text-xs py-2 px-4"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredMatches.map((item, idx) => {
            const j = item.job;
            const postDateStr = j.post_date
              ? new Date(j.post_date).toLocaleDateString()
              : 'Recent';
            const endDateStr = j.end_date
              ? new Date(j.end_date).toLocaleDateString()
              : 'Open';

            return (
              <motion.article
                key={j.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.28,
                  delay: Math.min(idx * 0.035, 0.28),
                  ease: EASE_EDITORIAL,
                }}
                whileHover={{ y: -2 }}
                className="panel-card p-5 sm:p-6 space-y-4 hover:border-zinc-600 transition-colors"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-teal-400 tabular-nums">
                        #{idx + 1}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-teal-500/10 border border-teal-500/25 text-teal-300 text-[11px] font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        {j.source || 'Live Feed'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-carbon-850 border border-carbon-700 text-zinc-300 text-[11px] font-medium">
                        {j.experience_level || 'Mid Level'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-carbon-850 border border-carbon-700 text-zinc-400 text-[11px] font-medium">
                        {j.country || 'Global'}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      {j.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                      <span className="font-semibold text-zinc-200 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-teal-400" />
                        {j.company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-zinc-500" />
                        {j.location || 'Remote'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-zinc-500" />
                        Posted: {postDateStr}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-zinc-500" />
                        Active until: {endDateStr}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {getScoreBadge(item.strength_rating, item.match_score)}
                    <span className="px-2.5 py-1 rounded-md bg-carbon-850 border border-carbon-700 text-zinc-200 text-xs font-semibold font-mono tabular-nums">
                      ATS {Math.round(item.ats_score)}%
                    </span>
                  </div>
                </div>

                <p className="text-xs text-zinc-300 line-clamp-3 panel-well p-3.5 leading-relaxed">
                  {j.description}
                </p>

                {item.missing_skills?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-zinc-500 font-medium mr-1">Missing skills:</span>
                    {item.missing_skills.map((sk: string, skIdx: number) => (
                      <span
                        key={skIdx}
                        className="px-2 py-0.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[11px] font-mono"
                      >
                        + {sk}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-carbon-800 flex flex-wrap items-center justify-between gap-3">
                  {isSafeHttpUrl(j.url) ? (
                    <a
                      href={j.url!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary py-2 px-3.5 text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-teal-400" />
                      Official Job Post ({j.company || j.source})
                    </a>
                  ) : (
                    <span className="text-xs text-zinc-500">Custom Posting</span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeepMatch(j.id)}
                    disabled={processingMatchJobId === j.id}
                    className="btn-primary py-2 px-4 text-xs"
                  >
                    {processingMatchJobId === j.id
                      ? 'Generating Report...'
                      : 'Open Match Report'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </div>
  );
}
