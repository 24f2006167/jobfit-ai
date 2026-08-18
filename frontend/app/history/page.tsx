'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiListMatches, getAuthToken } from '@/lib/api';
import { History, FileText, ArrowRight, RefreshCw, CheckCircle2, AlertTriangle, Clock } from 'lucide-react';

export default function HistoryPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  const getScoreBadge = (score: number | null, status: string) => {
    if (status === 'PENDING' || status === 'PROCESSING') {
      return (
        <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium flex items-center gap-1.5">
          <Clock className="w-3 h-3 animate-spin" /> Processing
        </span>
      );
    }
    if (!score) return <span className="text-slate-500 text-xs">N/A</span>;
    if (score >= 75) {
      return (
        <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
          {Math.round(score)}% Match
        </span>
      );
    }
    if (score >= 50) {
      return (
        <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold">
          {Math.round(score)}% Match
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-bold">
        {Math.round(score)}% Match
      </span>
    );
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <History className="w-8 h-8 text-blue-400" />
            Match History
          </h1>
          <p className="text-slate-400 text-sm">Review your past resume-to-job match reports</p>
        </div>
        <Link
          href="/dashboard"
          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors shadow-md shadow-blue-600/20"
        >
          + New Match
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        </div>
      ) : matches.length === 0 ? (
        <div className="glass-panel p-12 rounded-3xl text-center space-y-4 border border-slate-800">
          <FileText className="w-12 h-12 text-slate-600 mx-auto" />
          <h3 className="text-lg font-bold text-white">No Matches Found</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            You haven't run any resume matches yet. Head to the dashboard to upload your resume and run your first match!
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs transition-colors"
          >
            Go to Dashboard
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="glass-panel rounded-3xl border border-slate-800 overflow-hidden">
          <div className="divide-y divide-slate-800/80">
            {matches.map((m) => (
              <Link
                key={m.id}
                href={`/matches/${m.id}`}
                className="p-5 flex items-center justify-between hover:bg-slate-900/60 transition-colors group cursor-pointer block"
              >
                <div className="space-y-1 max-w-lg">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-white text-base group-hover:text-blue-400 transition-colors">
                      {m.job?.title || 'Job Posting'}
                    </h3>
                    <span className="text-xs text-slate-500">• {m.job?.company || 'Company'}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-blue-400" />
                      {m.resume?.filename || 'Resume'}
                    </span>
                    <span>{new Date(m.created_at).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {getScoreBadge(m.score, m.status)}
                  <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
