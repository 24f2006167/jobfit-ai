import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="max-w-md mx-auto py-16 text-center">
      <div className="panel-card p-8 space-y-4">
        <div className="w-12 h-12 rounded-xl bg-carbon-850 border border-carbon-700 text-teal-400 flex items-center justify-center mx-auto">
          <Compass className="w-6 h-6" />
        </div>
        <p className="font-mono text-xs font-semibold text-teal-400">404</p>
        <h1 className="text-xl font-bold text-white">Page not found</h1>
        <p className="text-sm text-zinc-400">
          The page you requested does not exist or has moved.
        </p>
        <div className="pt-2">
          <Link href="/" className="btn-primary text-xs">
            <ArrowLeft className="w-3.5 h-3.5" />
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
