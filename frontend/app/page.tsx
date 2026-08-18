import Link from 'next/link';
import { Sparkles, FileText, Target, Brain, ShieldCheck, ArrowRight, Zap } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col gap-20 py-8">
      {/* Hero Section */}
      <section className="text-center max-w-4xl mx-auto space-y-8 pt-12">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium">
          <Sparkles className="w-4 h-4 animate-pulse" />
          <span>Hybrid Retrieval (BM25 + Vector Search + RRF) + AI Explainability</span>
        </div>

        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
          Know Exactly <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">Why Your Resume Fits</span> (Or Doesn't).
        </h1>

        <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Upload your resume and paste a job description. JobFit AI scores your match, extracts missing skills, and explains the gap in plain English.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-lg shadow-blue-600/30 hover:scale-105 transition-all text-base"
          >
            Start Matching Free
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link
            href="/signup"
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 rounded-xl glass-panel text-slate-300 hover:text-white hover:bg-slate-800/80 font-semibold transition-all text-base"
          >
            Create Account
          </Link>
        </div>
      </section>

      {/* Feature Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="glass-panel p-8 rounded-2xl space-y-4 hover:border-blue-500/30 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400 border border-blue-500/20">
            <Brain className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-white">Hybrid RRF Retrieval</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Combines BM25 keyword matching with high-dimensional vector embeddings via Reciprocal Rank Fusion for pinpoint accuracy.
          </p>
        </div>

        <div className="glass-panel p-8 rounded-2xl space-y-4 hover:border-indigo-500/30 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20">
            <Zap className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-white">Plain-English Explainability</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            No vague black-box numbers. Get structured AI breakdowns explaining strengths, missing skill gaps, and action items.
          </p>
        </div>

        <div className="glass-panel p-8 rounded-2xl space-y-4 hover:border-purple-500/30 transition-colors">
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 border border-purple-500/20">
            <Target className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-white">Skill-Gap Target List</h3>
          <p className="text-slate-400 text-sm leading-relaxed">
            Instantly see missing key skills & technologies flagged so you know exactly what to add or brush up on.
          </p>
        </div>
      </section>

      {/* How it works */}
      <section className="glass-panel p-10 rounded-3xl space-y-8">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold text-white">3 Simple Steps to Match</h2>
          <p className="text-slate-400 text-sm">Engineered for speed, security, and actionable insights.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="text-blue-500 font-extrabold text-2xl">01</div>
            <h4 className="font-semibold text-white">Upload Resume</h4>
            <p className="text-xs text-slate-400">PDF or text resume. Sanitized and parsed securely.</p>
          </div>

          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="text-indigo-500 font-extrabold text-2xl">02</div>
            <h4 className="font-semibold text-white">Add Job Description</h4>
            <p className="text-xs text-slate-400">Paste job requirements or choose from your saved list.</p>
          </div>

          <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
            <div className="text-purple-500 font-extrabold text-2xl">03</div>
            <h4 className="font-semibold text-white">Get Match & Gap Report</h4>
            <p className="text-xs text-slate-400">Receive your score, skill gap tags, and tailored improvement advice.</p>
          </div>
        </div>
      </section>
    </div>
  );
}
