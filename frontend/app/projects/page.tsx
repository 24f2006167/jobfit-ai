'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { apiGetProjectBlueprint, ensureDemoSession } from '@/lib/api';
import ProjectBlueprintModal from '@/components/ProjectBlueprintModal';
import { SPRING_SNAPPY, EASE_EDITORIAL } from '@/components/MotionProvider';
import {
  BookOpen,
  Layers,
  Cpu,
  Server,
  Globe,
  Database,
  Wrench,
  AlertCircle,
} from 'lucide-react';

const CURATED_PROJECT_LIBRARY = [
  {
    category: 'ai',
    title: 'Hybrid Vector Search & RAG Document Assistant',
    difficulty: 'Advanced',
    target_roles: ['ML Engineer', 'Data Scientist', 'Backend Engineer'],
    tech_stack: ['Python', 'PyTorch', 'pgvector', 'FastAPI', 'LangChain'],
    description:
      'End-to-end retrieval-augmented Q&A pipeline combining dense embeddings, BM25 lexical scoring, and Reciprocal Rank Fusion.',
  },
  {
    category: 'fullstack',
    title: 'Real-Time Collaborative Workspace with WebSockets',
    difficulty: 'Intermediate',
    target_roles: ['Full-Stack Developer', 'Frontend Engineer'],
    tech_stack: ['Next.js', 'React', 'TypeScript', 'Node.js', 'Tailwind CSS'],
    description:
      'Multi-user collaborative editor with presence indicators, conflict-free state synchronization, and persistent document history.',
  },
  {
    category: 'backend',
    title: 'High-Throughput Async Job Queue with Redis Workers',
    difficulty: 'Intermediate',
    target_roles: ['Backend Engineer', 'Systems Engineer'],
    tech_stack: ['Python', 'FastAPI', 'Redis', 'RQ', 'PostgreSQL'],
    description:
      'Scalable background task pipeline supporting exponential backoff retries, dead-letter recovery, and real-time job status polling.',
  },
  {
    category: 'devops',
    title: 'Zero-Downtime Kubernetes & Terraform Delivery Pipeline',
    difficulty: 'Advanced',
    target_roles: ['DevOps Engineer', 'Cloud Architect', 'SRE'],
    tech_stack: ['Docker', 'Kubernetes', 'Terraform', 'GitHub Actions', 'Prometheus'],
    description:
      'Automated infrastructure-as-code rollout pipeline with canary readiness probes, TLS ingress, and Prometheus health alerts.',
  },
  {
    category: 'data',
    title: 'Streaming Telemetry Pipeline with Kafka & Spark',
    difficulty: 'Advanced',
    target_roles: ['Data Engineer', 'Analytics Engineer'],
    tech_stack: ['Python', 'Kafka', 'Spark', 'PostgreSQL', 'Grafana'],
    description:
      'Event-driven ingestion pipeline computing windowed aggregations over live streams and persisting structured analytical views.',
  },
  {
    category: 'backend',
    title: 'Distributed API Gateway & Sliding-Window Rate Limiter',
    difficulty: 'Intermediate',
    target_roles: ['Backend Engineer', 'Platform Engineer'],
    tech_stack: ['Python', 'FastAPI', 'Redis', 'JWT', 'Docker'],
    description:
      'Edge gateway enforcing JWT verification, per-tenant sliding-window rate limits in Redis, and structured audit telemetry.',
  },
];

const CATEGORIES = [
  { id: 'all', label: 'All Domains', icon: Layers },
  { id: 'ai', label: 'ML & Retrieval', icon: Cpu },
  { id: 'fullstack', label: 'Full-Stack Web', icon: Globe },
  { id: 'backend', label: 'Backend Systems', icon: Server },
  { id: 'devops', label: 'Cloud & DevOps', icon: Wrench },
  { id: 'data', label: 'Data Engineering', icon: Database },
] as const;

export default function ProjectsPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customSkill, setCustomSkill] = useState('');
  const [loadingBlueprint, setLoadingBlueprint] = useState<string | null>(null);
  const [selectedBlueprint, setSelectedBlueprint] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    ensureDemoSession();
  }, []);

  const handleOpenBlueprint = async (proj: any) => {
    setLoadingBlueprint(proj.title);
    setError('');
    try {
      await ensureDemoSession();
      const blueprint = await apiGetProjectBlueprint(
        proj.title,
        proj.description,
        proj.tech_stack
      );
      setSelectedBlueprint(blueprint);
    } catch (e: any) {
      setError(e.message || 'Failed to load project blueprint.');
    } finally {
      setLoadingBlueprint(null);
    }
  };

  const handleGenerateCustomBlueprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSkill.trim()) return;

    const cleanSkill = customSkill.trim();
    const title = `Production ${cleanSkill} Service & Integration Pipeline`;
    const description = `Engineered a scalable service demonstrating production mastery of ${cleanSkill}, structured telemetry, automated testing, and containerized deployment.`;
    const techStack = [cleanSkill, 'Python', 'FastAPI', 'PostgreSQL', 'Docker'];

    setLoadingBlueprint(title);
    setError('');
    try {
      await ensureDemoSession();
      const blueprint = await apiGetProjectBlueprint(title, description, techStack);
      setSelectedBlueprint(blueprint);
    } catch (e: any) {
      setError(e.message || 'Failed to generate custom blueprint.');
    } finally {
      setLoadingBlueprint(null);
    }
  };

  const filteredProjects = CURATED_PROJECT_LIBRARY.filter((p) =>
    selectedCategory === 'all' ? true : p.category === selectedCategory
  );

  return (
    <div className="space-y-8">
      <AnimatePresence>
        {selectedBlueprint && (
          <ProjectBlueprintModal
            blueprint={selectedBlueprint}
            onClose={() => setSelectedBlueprint(null)}
          />
        )}
      </AnimatePresence>

      <div className="text-center space-y-3 max-w-3xl mx-auto pt-2">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-carbon-900 border border-carbon-700 text-teal-400 text-xs font-medium">
          Portfolio Architecture Studio
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">
          Engineering Project <span className="text-teal-400">Blueprints</span>
        </h1>
        <p className="text-zinc-400 text-sm sm:text-base">
          Inspect system architecture nodes, repository structures, build phases, and copyable CV bullets for high-impact portfolio projects.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      <section className="panel-card p-6 sm:p-7 space-y-4">
        <div>
          <h2 className="text-base font-bold text-white">
            Generate Blueprint for Any Missing Skill
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            Enter a technology from your job gap report (e.g. Kubernetes, GraphQL, PyTorch, Kafka)
          </p>
        </div>

        <form onSubmit={handleGenerateCustomBlueprint} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="e.g. Kubernetes, PyTorch, GraphQL, Kafka, Redis..."
            value={customSkill}
            onChange={(e) => setCustomSkill(e.target.value)}
            className="input-base flex-1"
          />
          <button
            type="submit"
            disabled={!customSkill.trim() || loadingBlueprint !== null}
            className="btn-primary px-6 py-2.5 shrink-0"
          >
            {loadingBlueprint && !CURATED_PROJECT_LIBRARY.some((p) => p.title === loadingBlueprint)
              ? 'Generating Blueprint...'
              : 'Generate Blueprint'}
          </button>
        </form>
      </section>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`relative px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                active
                  ? 'text-zinc-950 border-transparent font-semibold'
                  : 'bg-carbon-900 border-carbon-700 text-zinc-300 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="projects-category-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-zinc-100"
                />
              )}
              <Icon className="w-3.5 h-3.5 relative z-10" />
              <span className="relative z-10">{cat.label}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredProjects.map((proj, idx) => (
          <motion.article
            key={proj.title}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: idx * 0.04, ease: EASE_EDITORIAL }}
            whileHover={{ y: -3 }}
            className="panel-card p-6 flex flex-col justify-between space-y-5 hover:border-zinc-600 transition-colors"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-teal-500/10 border border-teal-500/25 text-teal-300 text-[11px] font-semibold">
                  {proj.difficulty}
                </span>
                <span className="text-[11px] text-zinc-400">
                  {proj.target_roles.join(' · ')}
                </span>
              </div>

              <h3 className="text-lg font-bold text-white leading-snug">{proj.title}</h3>

              <p className="text-xs text-zinc-300 leading-relaxed panel-well p-3.5">
                {proj.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {proj.tech_stack.map((t, tIdx) => (
                  <span
                    key={tIdx}
                    className="px-2.5 py-0.5 rounded-md bg-carbon-950 border border-carbon-700 text-teal-300 text-[11px] font-mono"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenBlueprint(proj)}
              disabled={loadingBlueprint === proj.title}
              className="btn-secondary w-full py-2.5 text-xs"
            >
              <BookOpen className="w-4 h-4 text-teal-400" />
              {loadingBlueprint === proj.title
                ? 'Loading Blueprint...'
                : 'Inspect Architecture & CV Bullets'}
            </button>
          </motion.article>
        ))}
      </div>
    </div>
  );
}
