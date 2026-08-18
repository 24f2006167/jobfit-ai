'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiGetProjectBlueprint, getAuthToken, apiLogin, apiSignup } from '@/lib/api';
import ProjectBlueprintModal from '@/components/ProjectBlueprintModal';
import { Sparkles, Code, BookOpen, Layers, Search, Zap, Cpu, Server, Globe, Database, ArrowRight, Dices, CheckCircle2 } from 'lucide-react';

const CURATED_PROJECT_LIBRARY = [
  {
    category: 'ai',
    title: 'Autonomous RAG Agent with Hybrid Vector Search & Re-Ranking',
    difficulty: 'Advanced',
    target_roles: ['AI/ML Engineer', 'Data Scientist', 'LLM Specialist'],
    tech_stack: ['Python', 'PyTorch', 'pgvector', 'FastAPI', 'LangChain'],
    description: 'Engineered an end-to-end Retrieval-Augmented Generation (RAG) system using dense vector embeddings + BM25 keyword matching with Reciprocal Rank Fusion for hallucination-free document Q&A.'
  },
  {
    category: 'fullstack',
    title: 'Real-Time Collaborative Code & Task Editor with WebSockets',
    difficulty: 'Intermediate',
    target_roles: ['Full Stack Developer', 'Frontend Engineer', 'SDE 1'],
    tech_stack: ['Next.js', 'React', 'Node.js', 'WebSockets', 'Tailwind CSS'],
    description: 'Built a multi-user real-time operational transformation code editor supporting concurrent cursor presence, live execution sandboxing, and session state persistence.'
  },
  {
    category: 'backend',
    title: 'High-Throughput Async Task Queue with Redis & Worker Pools',
    difficulty: 'Intermediate',
    target_roles: ['Backend Engineer', 'SDE 1 / SDE 2', 'Systems Engineer'],
    tech_stack: ['Python', 'FastAPI', 'Redis', 'RQ Worker', 'PostgreSQL'],
    description: 'Designed a scalable background job queue engine handling asynchronous document parsing, retry backoff strategies, failure dead-letter queues, and real-time status callbacks.'
  },
  {
    category: 'devops',
    title: 'Multi-Stage Kubernetes Deployment Pipeline with Terraform & Helm',
    difficulty: 'Advanced',
    target_roles: ['DevOps Specialist', 'Cloud Architect', 'Site Reliability Engineer'],
    tech_stack: ['Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'Prometheus'],
    description: 'Architected automated infrastructure-as-code deployment pipelines with zero-downtime rolling updates, automated SSL termination, and horizontal pod autoscaling.'
  },
  {
    category: 'data',
    title: 'Real-Time Streaming Financial Data Pipeline with Kafka & Spark',
    difficulty: 'Advanced',
    target_roles: ['Data Engineer', 'Backend Specialist', 'Big Data Developer'],
    tech_stack: ['Python', 'Apache Kafka', 'Apache Spark', 'PostgreSQL', 'Grafana'],
    description: 'Implemented an event-driven data streaming architecture consuming live market tickers, executing sliding-window aggregations, and persisting structured analytics.'
  },
  {
    category: 'backend',
    title: 'Distributed API Gateway with Sliding Window Rate Limiter',
    difficulty: 'Intermediate',
    target_roles: ['Backend Engineer', 'Security Engineer', 'API Architect'],
    tech_stack: ['Python', 'FastAPI', 'Redis', 'JWT', 'Docker'],
    description: 'Developed an enterprise API gateway middleware enforcing JWT token rotation, IP-based sliding window rate limiting, and structured logging.'
  }
];

export default function ProjectsPage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'ai' | 'fullstack' | 'backend' | 'devops' | 'data'>('all');
  const [customSkill, setCustomSkill] = useState('');
  const [loadingBlueprint, setLoadingBlueprint] = useState<string | null>(null);
  const [selectedBlueprint, setSelectedBlueprint] = useState<any>(null);

  useEffect(() => {
    ensureAuth();
  }, []);

  const ensureAuth = async () => {
    if (!getAuthToken()) {
      try {
        await apiSignup('guest@jobfit.ai', 'demo123456');
      } catch (e) {}
      try {
        await apiLogin('guest@jobfit.ai', 'demo123456');
      } catch (e) {}
    }
  };

  const handleOpenBlueprint = async (proj: any) => {
    setLoadingBlueprint(proj.title);
    try {
      const blueprint = await apiGetProjectBlueprint(proj.title, proj.description, proj.tech_stack);
      setSelectedBlueprint(blueprint);
    } catch (e) {
      console.error('Failed to load project blueprint:', e);
    } finally {
      setLoadingBlueprint(null);
    }
  };

  const handleGenerateCustomBlueprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSkill.trim()) return;

    const title = `Production-Ready ${customSkill.toUpperCase()} Engine & Microservice`;
    const description = `Built an enterprise-grade production service demonstrating hands-on mastery of ${customSkill.trim()}, async execution, structured logging, and containerized deployment.`;
    const techStack = [customSkill.trim(), 'Python', 'FastAPI', 'PostgreSQL', 'Docker'];

    setLoadingBlueprint(title);
    try {
      const blueprint = await apiGetProjectBlueprint(title, description, techStack);
      setSelectedBlueprint(blueprint);
    } catch (e) {
      console.error('Failed to generate custom blueprint:', e);
    } finally {
      setLoadingBlueprint(null);
    }
  };

  const filteredProjects = CURATED_PROJECT_LIBRARY.filter((p) => {
    if (selectedCategory === 'all') return true;
    return p.category === selectedCategory;
  });

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Master Blueprint Modal */}
      {selectedBlueprint && (
        <ProjectBlueprintModal
          blueprint={selectedBlueprint}
          onClose={() => setSelectedBlueprint(null)}
        />
      )}

      {/* Header */}
      <div className="text-center space-y-3 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold">
          <Sparkles className="w-4 h-4" />
          AI Career Roadmap & Resume Booster Hub
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          High-Impact AI Project Ideas & Master Blueprints
        </h1>
        <p className="text-slate-400 text-sm">
          Select any project below or enter your missing skill to inspect full System Architecture, 4-Phase Build Roadmaps, and Ready-to-Copy CV Bullet Points!
        </p>
      </div>

      {/* Custom Skill Blueprint Generator Banner */}
      <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-purple-500/20 bg-gradient-to-r from-purple-950/30 via-slate-900 to-slate-950 space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center font-bold border border-purple-500/30">
            <Zap className="w-5 h-5 text-amber-300" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Generate Blueprint for Any Missing Skill</h3>
            <p className="text-xs text-slate-400">Enter any skill on your resume wishlist to instantly get a full Master Architecture & CV Bullets</p>
          </div>
        </div>

        <form onSubmit={handleGenerateCustomBlueprint} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="e.g. PyTorch, GraphQL, Kubernetes, Kafka, Microservices, Redis..."
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-purple-500 transition-colors"
          />
          <button
            type="submit"
            disabled={!customSkill.trim() || loadingBlueprint !== null}
            className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition-all shadow-md shadow-purple-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Dices className="w-4 h-4" />
            {loadingBlueprint ? 'Generating Blueprint...' : '⚡ Generate Custom Blueprint'}
          </button>
        </form>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            selectedCategory === 'all'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          All Domains
        </button>
        <button
          onClick={() => setSelectedCategory('ai')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            selectedCategory === 'ai'
              ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Cpu className="w-3.5 h-3.5" />
          AI / ML & NLP
        </button>
        <button
          onClick={() => setSelectedCategory('fullstack')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            selectedCategory === 'fullstack'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Full Stack Web
        </button>
        <button
          onClick={() => setSelectedCategory('backend')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            selectedCategory === 'backend'
              ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Server className="w-3.5 h-3.5" />
          Backend Systems
        </button>
        <button
          onClick={() => setSelectedCategory('devops')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            selectedCategory === 'devops'
              ? 'bg-amber-600 text-white shadow-lg shadow-amber-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          DevOps & Cloud
        </button>
        <button
          onClick={() => setSelectedCategory('data')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            selectedCategory === 'data'
              ? 'bg-rose-600 text-white shadow-lg shadow-rose-500/20'
              : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Data Engineering
        </button>
      </div>

      {/* Project Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredProjects.map((proj, idx) => (
          <div
            key={idx}
            className="glass-panel p-6 rounded-3xl border border-slate-800 hover:border-purple-500/40 transition-all flex flex-col justify-between space-y-4 shadow-xl group"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-[11px] font-bold">
                  {proj.difficulty}
                </span>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Target Roles:</span>
                  <span className="font-semibold text-slate-300">{proj.target_roles.join(', ')}</span>
                </div>
              </div>

              <h3 className="text-lg font-bold text-white group-hover:text-purple-300 transition-colors">
                {proj.title}
              </h3>

              <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3.5 rounded-2xl border border-slate-900">
                {proj.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {proj.tech_stack.map((t, tIdx) => (
                  <span key={tIdx} className="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-800 text-purple-300 text-[11px] font-mono">
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={() => handleOpenBlueprint(proj)}
              disabled={loadingBlueprint === proj.title}
              className="w-full py-2.5 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 font-semibold text-xs transition-colors flex items-center justify-center gap-2"
            >
              <BookOpen className="w-4 h-4" />
              {loadingBlueprint === proj.title ? 'Loading Blueprint...' : '📋 View Master Architecture & CV Bullets'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
