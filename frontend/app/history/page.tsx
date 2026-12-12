'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { apiListMatches, apiDeleteMatch, getAuthToken } from '@/lib/api';
import { EASE_EDITORIAL } from '@/components/MotionProvider';
import {
  History,
  FileText,
  ArrowRight,
  RefreshCw,
  Clock,
  Search,
  Trash2,
  Plus,
} from 'lucide-react';

export default function HistoryPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    if (!getAuthToken()) {
      router.push('/login');
      return;
    }

    apiListMatches()
      .then((data) => setMatches(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [router]);

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDeletingId(id);
    try {
      await apiDeleteMatch(id);
      setMatches((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      console.error('Failed to delete match:', err);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return matches;
    return matches.filter(
      (m) =>
        (m.job?.title || '').toLowerCase().includes(q) ||
        (m.job?.company || '').toLowerCase().includes(q) ||
        (m.resume?.filename || '').toLowerCase().includes(q)
    );
  }, [matches, searchQuery]);

  const getScoreBadge = (score: number | null, status: string) => {
    if (status === 'PENDING' || status === 'PROCESSING') {
      return (
        <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-medium inline-flex items-center gap-1.5">
          <Clock className="w-3 h-3 animate-spin" /> Processing
        </span>
      );
    }
    if (status === 'FAILED') {
      return (
        <span className="px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium">
          Failed
        </span>
      );
    }
    if (score === null || score === undefined) {
      return <span className="text-zinc-500 text-xs">—</span>;
    }
    if (score >= 75) {
      return (
        <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-semibold font-mono tabular-nums">
          {Math.round(score)}% Match
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-2.5 py-1 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-semibold font-mono tabular-nums">
          {Math.round(score)}% Match
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-md bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-semibold font-mono tabular-nums">
        {Math.round(score)}% Match
      </span>
    );
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-carbon-800 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-400">Audit Log</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1 flex items-center gap-2.5">
            <History className="w-6 h-6 text-teal-400" />
            Match History
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Review past resume-to-job compatibility reports and skill gaps
          </p>
        </div>

        <Link href="/dashboard" className="btn-primary text-xs px-4 py-2 self-start sm:self-auto">
          <Plus className="w-4 h-4" />
          New Match
        </Link>
      </div>

      {matches.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter history by job title, company, or resume filename..."
            className="input-base pl-10"
          />
        </div>
      )}

      {loading ? (
        <div className="panel-card p-16 text-center">
          <RefreshCw className="w-6 h-6 text-teal-400 animate-spin mx-auto" />
        </div>
      ) : matches.length === 0 ? (
        <div className="panel-card p-12 text-center space-y-4">
          <FileText className="w-10 h-10 text-zinc-500 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-white">No match reports yet</h2>
            <p className="text-xs text-zinc-400 max-w-md mx-auto">
              Upload a resume in the Workspace and evaluate it against a live job posting or custom description.
            </p>
          </div>
          <Link href="/dashboard" className="btn-primary text-xs px-5 py-2.5">
            Open Workspace
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="panel-card p-10 text-center space-y-2">
          <p className="text-sm text-zinc-400">No reports match &quot;{searchQuery}&quot;.</p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="btn-secondary text-xs py-1.5 px-3"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div className="panel-card divide-y divide-carbon-800 overflow-hidden">
          <AnimatePresence initial={false}>
            {filteredMatches.map((m, idx) => (
              <motion.div
                key={m.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(idx * 0.03, 0.2),
                  ease: EASE_EDITORIAL,
                }}
              >
                <Link
                  href={`/matches/${m.id}`}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-carbon-850/70 transition-colors group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-white text-sm sm:text-base group-hover:text-teal-300 transition-colors truncate">
                        {m.job?.title || 'Job Posting'}
                      </h3>
                      <span className="text-xs text-zinc-500">· {m.job?.company || 'Company'}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-teal-400" />
                        {m.resume?.filename || 'Resume'}
                      </span>
                      <span className="text-zinc-500 tabular-nums">
                        {new Date(m.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {getScoreBadge(m.score, m.status)}
                    {m.ats_score !== null && m.ats_score !== undefined && (
                      <span className="px-2.5 py-1 rounded-md bg-carbon-850 border border-carbon-700 text-zinc-200 text-xs font-semibold font-mono tabular-nums">
                        ATS {Math.round(m.ats_score)}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, m.id)}
                      disabled={deletingId === m.id}
                      aria-label={`Delete match ${m.id}`}
                      className="p-2 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
