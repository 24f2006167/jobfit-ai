import Link from 'next/link';
import {
  BookOpen,
  Cpu,
  ShieldCheck,
  Globe,
  Server,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';

const ENDPOINTS = [
  { method: 'POST', path: '/auth/signup', auth: 'Public', desc: 'Register a new user account with bcrypt password hashing.' },
  { method: 'POST', path: '/auth/login', auth: 'Public', desc: 'Authenticate and receive an HS256 JWT bearer token.' },
  { method: 'GET', path: '/auth/me', auth: 'Bearer', desc: 'Return authenticated user profile.' },
  { method: 'POST', path: '/resumes', auth: 'Bearer', desc: 'Upload a .pdf or .txt resume (case-insensitive) and parse skills.' },
  { method: 'POST', path: '/resumes/text', auth: 'Bearer', desc: 'Ingest pasted resume text directly without file upload.' },
  { method: 'GET', path: '/resumes', auth: 'Bearer', desc: 'List uploaded and pasted resumes for the current user.' },
  { method: 'DELETE', path: '/resumes/{id}', auth: 'Bearer', desc: 'Delete a resume record and clean up stored files.' },
  { method: 'GET', path: '/jobs', auth: 'Bearer', desc: 'List active jobs; auto-seeds live sources if corpus is empty.' },
  { method: 'POST', path: '/jobs', auth: 'Bearer', desc: 'Create a custom job posting with auto-classified country & level.' },
  { method: 'DELETE', path: '/jobs/{id}', auth: 'Bearer', desc: 'Delete a job posting by ID.' },
  { method: 'POST', path: '/jobs/fetch-live', auth: 'Bearer', desc: 'Sync real active postings from Greenhouse, Lever, RemoteOK, Jobicy, Remotive & Arbeitnow.' },
  { method: 'POST', path: '/jobs/corpus-search', auth: 'Bearer', desc: 'Rank all active jobs against a resume using corpus-wide RRF.' },
  { method: 'POST', path: '/matches', auth: 'Bearer', desc: 'Queue a match task (RQ if active worker present, else FastAPI BackgroundTasks).' },
  { method: 'GET', path: '/matches', auth: 'Bearer', desc: 'List past match reports ordered by creation time.' },
  { method: 'GET', path: '/matches/{id}', auth: 'Bearer', desc: 'Retrieve match status, scores, skill gaps, projects & explanation.' },
  { method: 'DELETE', path: '/matches/{id}', auth: 'Bearer', desc: 'Delete a match history entry.' },
  { method: 'POST', path: '/ats/evaluate', auth: 'Optional', desc: 'Run 4-pillar ATS evaluation on raw text or a saved resume.' },
  { method: 'POST', path: '/ats/upload-evaluate', auth: 'Public', desc: 'Evaluate an uploaded .pdf or .txt resume without signing in.' },
  { method: 'POST', path: '/projects/blueprint', auth: 'Bearer', desc: 'Generate system architecture, file tree, milestones & CV bullets.' },
  { method: 'POST', path: '/projects/regenerate', auth: 'Bearer', desc: 'Suggest alternative portfolio projects based on missing job skills.' },
  { method: 'GET', path: '/health', auth: 'Public', desc: 'Report database connectivity, active job count, Redis & RQ worker count.' },
];

export default function DocsPage() {
  return (
    <div className="space-y-10 max-w-5xl mx-auto">
      <div className="border-b border-carbon-800 pb-6 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-teal-500/10 border border-teal-500/25 text-teal-300 text-xs font-medium">
          <BookOpen className="w-3.5 h-3.5" />
          Engineering Documentation
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
          Architecture, Scoring Rubric &amp; API Reference
        </h1>
        <p className="text-sm text-zinc-400 max-w-3xl leading-relaxed">
          Technical specification of how JobFit retrieves live postings, computes deterministic hybrid match scores, audits ATS compliance, and executes background tasks.
        </p>
      </div>

      {/* 1. Hybrid Retrieval Pipeline */}
      <section className="panel-card p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-2.5">
          <Cpu className="w-5 h-5 text-teal-400" />
          <h2 className="text-lg font-bold text-white">1. Hybrid Retrieval &amp; Ranking Engine</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs leading-relaxed">
          <div className="panel-well p-4 space-y-2">
            <h3 className="font-semibold text-white">BM25Okapi Lexical Scoring</h3>
            <p className="text-zinc-400">
              Resumes are split into sentence chunks and tokenized with stopword removal and technical synonym normalization (<code className="text-teal-300">postgres → postgresql</code>, <code className="text-teal-300">k8s → kubernetes</code>, <code className="text-teal-300">ts → typescript</code>). Combines unique job-term coverage (72%) with peak sentence BM25 relevance (28%).
            </p>
          </div>

          <div className="panel-well p-4 space-y-2">
            <h3 className="font-semibold text-white">256-Dim Signed TF-IDF Vectors</h3>
            <p className="text-zinc-400">
              Extracts unigrams and adjacent bigrams, applies sublinear term-frequency scaling (<code className="text-teal-300">1 + log(1 + tf)</code>), and projects features via signed <code className="text-teal-300">blake2b</code> hashing onto an L2-normalized 256-dimensional vector for cosine similarity.
            </p>
          </div>

          <div className="panel-well p-4 space-y-2">
            <h3 className="font-semibold text-white">Reciprocal Rank Fusion (RRF)</h3>
            <p className="text-zinc-400">
              Corpus search ranks every active job independently by BM25 and vector similarity, then fuses rankings via <code className="text-teal-300">1/(60 + rank_bm25) + 1/(60 + rank_vec)</code>, breaking ties using the weighted hybrid match percentage (58% BM25, 42% vector).
            </p>
          </div>
        </div>
      </section>

      {/* 2. 4-Pillar ATS Rubric */}
      <section className="panel-card p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-teal-400" />
          <h2 className="text-lg font-bold text-white">2. 4-Pillar ATS Compliance Rubric (0–100)</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {[
            {
              title: 'Impact & Quantifiable Metrics (25 pts)',
              detail:
                'Counts action verbs (45+ strong engineering verbs) and quantified metrics (%, $, multipliers, latencies). Phone numbers and calendar years (1990–2035) are excluded so dates never inflate metric counts.',
            },
            {
              title: 'ATS Section Structure (25 pts)',
              detail:
                'Verifies standard parseable section headers: Experience / Work History, Education, Technical Skills, Projects, and Summary / Profile.',
            },
            {
              title: 'Skills & Role Keyword Density (25 pts)',
              detail:
                'Uses boundary-safe regex matching (supporting C++, CI/CD, Next.js, Node.js). When a Target Role is selected, 35% of this pillar weighs coverage of role-specific required technologies.',
            },
            {
              title: 'Brevity, Formatting & Contact Header (25 pts)',
              detail:
                'Audits word-count balance (ideal 380–1,200 words), penalizes passive phrases ("worked on", "responsible for"), and checks Email, Phone, LinkedIn, and GitHub/Portfolio headers.',
            },
          ].map((pillar) => (
            <div key={pillar.title} className="panel-well p-4 space-y-1.5">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                {pillar.title}
              </h3>
              <p className="text-zinc-400 leading-relaxed">{pillar.detail}</p>
            </div>
          ))}
        </div>

        <div className="panel-well p-4 text-xs text-zinc-300 leading-relaxed">
          <span className="font-semibold text-white">Dynamic XYZ Bullet Enhancer:</span> Inspects actual bullet lines in your uploaded or pasted resume that use passive verbs or lack quantified outcomes, and rewrites them using the Accomplished [X], measured by [Y], by doing [Z] structure.
        </div>
      </section>

      {/* 3. Live Job Sources */}
      <section className="panel-card p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5">
          <Globe className="w-5 h-5 text-teal-400" />
          <h2 className="text-lg font-bold text-white">3. Verified Live Job Sources</h2>
        </div>
        <p className="text-xs text-zinc-400 leading-relaxed">
          All corpus postings come exclusively from live public APIs fetched via HTTPX with zero hardcoded or synthetic listings. Country classification uses strict word-boundary matching to distinguish India locations (Bengaluru, Hyderabad, Mumbai, Pune, Gurugram, Noida, Chennai, Remote India) from false substring matches such as Indiana.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="panel-well p-4 space-y-1.5">
            <h3 className="font-semibold text-white">Official Company ATS Boards (India Focus)</h3>
            <p className="text-zinc-400 leading-relaxed">
              <strong>Greenhouse:</strong> Stripe, MongoDB, Databricks, Twilio, GitLab, Cloudflare, Coinbase, Groww, Rubrik, Zscaler.<br />
              <strong>Lever:</strong> Meesho, Paytm, CRED.<br />
              Links point directly to official company career portals.
            </p>
          </div>
          <div className="panel-well p-4 space-y-1.5">
            <h3 className="font-semibold text-white">Global &amp; Remote Public Feeds</h3>
            <p className="text-zinc-400 leading-relaxed">
              <strong>RemoteOK</strong>, <strong>Jobicy</strong>, <strong>Remotive</strong>, and <strong>Arbeitnow</strong> — fetched concurrently, HTML-decoded, deduplicated by title/company, and linked directly to each active job posting.
            </p>
          </div>
        </div>
      </section>

      {/* 4. REST API Reference */}
      <section className="panel-card p-6 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Server className="w-5 h-5 text-teal-400" />
            <h2 className="text-lg font-bold text-white">4. REST API Endpoints</h2>
          </div>
          <a
            href="http://127.0.0.1:8000/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary py-1.5 px-3 text-xs self-start"
          >
            Interactive OpenAPI (/docs)
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="overflow-x-auto border border-carbon-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-carbon-950 text-zinc-400 border-b border-carbon-800">
              <tr>
                <th className="py-2.5 px-3.5 font-semibold">Method</th>
                <th className="py-2.5 px-3.5 font-semibold">Endpoint</th>
                <th className="py-2.5 px-3.5 font-semibold">Auth</th>
                <th className="py-2.5 px-3.5 font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-carbon-800">
              {ENDPOINTS.map((ep) => (
                <tr key={`${ep.method}-${ep.path}`} className="hover:bg-carbon-850/50">
                  <td className="py-2.5 px-3.5 font-mono font-semibold text-teal-400">
                    {ep.method}
                  </td>
                  <td className="py-2.5 px-3.5 font-mono text-white">{ep.path}</td>
                  <td className="py-2.5 px-3.5 text-zinc-400">{ep.auth}</td>
                  <td className="py-2.5 px-3.5 text-zinc-300">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex items-center justify-between pt-2">
        <Link href="/dashboard" className="btn-primary text-xs">
          Open Workspace
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <Link href="/ats-checker" className="btn-secondary text-xs">
          Run ATS Audit
        </Link>
      </div>
    </div>
  );
}
