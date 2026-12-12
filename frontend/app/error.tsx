'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled route error:', error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto py-16 text-center space-y-5">
      <div className="panel-card p-8 space-y-4">
        <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-white">Something went wrong</h1>
        <p className="text-sm text-zinc-400">
          {error.message || 'An unexpected error occurred while rendering this view.'}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button type="button" onClick={reset} className="btn-primary text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            Try Again
          </button>
          <Link href="/dashboard" className="btn-secondary text-xs">
            <ArrowLeft className="w-3.5 h-3.5" />
            Workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
