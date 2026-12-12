'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Compass,
  ShieldCheck,
  Target,
  Layers,
  FileCheck2,
  BookOpen,
} from 'lucide-react';
import { EASE_EDITORIAL, SPRING_TACTILE } from '@/components/MotionProvider';

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE_EDITORIAL },
  },
};

export default function Home() {
  return (
    <div className="flex flex-col gap-20 py-8 sm:py-12">
      {/* Centered Staggered Hero */}
      <motion.section
        variants={container}
        initial="hidden"
        animate="show"
        className="text-center max-w-4xl mx-auto space-y-7 pt-6 sm:pt-10"
      >
        <motion.div
          variants={fadeUp}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-carbon-900 border border-carbon-700 text-zinc-300 text-xs font-medium"
        >
          <span className="w-2 h-2 rounded-full bg-teal-400" />
          <span>BM25 + 256-dim Signed TF-IDF Vectors + Reciprocal Rank Fusion</span>
        </motion.div>

        <motion.h1
          variants={fadeUp}
          className="text-4xl sm:text-6xl font-bold tracking-tight text-white leading-[1.08]"
        >
          Know Exactly{' '}
          <span className="text-teal-400 underline decoration-2 underline-offset-8 decoration-amber-500/70">
            Why Your Resume Fits
          </span>{' '}
          (Or Doesn&apos;t).
        </motion.h1>

        <motion.p
          variants={fadeUp}
          className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed"
        >
          Match your resume against verified live openings in India and worldwide, inspect your 4-pillar ATS score, and identify missing skills with transparent scoring rules.
        </motion.p>

        <motion.div
          variants={fadeUp}
          className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2"
        >
          <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.96 }} transition={SPRING_TACTILE} className="w-full sm:w-auto">
            <Link href="/dashboard" className="w-full sm:w-auto btn-primary px-7 py-3.5 text-sm">
              Open Workspace
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
          <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.96 }} transition={SPRING_TACTILE} className="w-full sm:w-auto">
            <Link href="/ats-checker" className="w-full sm:w-auto btn-secondary px-7 py-3.5 text-sm">
              <FileCheck2 className="w-4 h-4 text-teal-400" />
              Run ATS Audit
            </Link>
          </motion.div>
          <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.96 }} transition={SPRING_TACTILE} className="w-full sm:w-auto">
            <Link href="/docs" className="w-full sm:w-auto btn-secondary px-5 py-3.5 text-sm">
              <BookOpen className="w-4 h-4 text-zinc-400" />
              Docs
            </Link>
          </motion.div>
        </motion.div>
      </motion.section>

      {/* 3-Column Feature Grid */}
      <motion.section
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-6"
      >
        {[
          {
            icon: Compass,
            title: 'Hybrid RRF Retrieval',
            desc: 'Combines BM25Okapi lexical scoring with 256-dimensional unigram and bigram TF-IDF cosine similarity fused via Reciprocal Rank Fusion.',
          },
          {
            icon: ShieldCheck,
            title: '4-Pillar ATS Diagnostics',
            desc: 'Scores contact headers, section structure, quantified impact metrics (excluding dates/phone numbers), and role-weighted technical skills.',
          },
          {
            icon: Target,
            title: 'Verified Official Job Feeds',
            desc: 'Pulls active roles directly from official Greenhouse and Lever India career boards plus RemoteOK, Jobicy, Remotive, and Arbeitnow.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.title}
              variants={fadeUp}
              whileHover={{ y: -5, scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              transition={SPRING_TACTILE}
              className="panel-card p-7 space-y-3.5 hover:border-zinc-600 transition-colors group cursor-default"
            >
              <div className="w-10 h-10 rounded-lg bg-teal-500/10 border border-teal-500/25 flex items-center justify-center text-teal-400 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-200">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-white">{card.title}</h2>
              <p className="text-zinc-400 text-sm leading-relaxed">{card.desc}</p>
            </motion.div>
          );
        })}
      </motion.section>

      {/* 3-Step Workflow */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
        className="panel-card p-8 sm:p-10 space-y-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-carbon-800 pb-5">
          <div>
            <h2 className="text-2xl font-bold text-white">Workflow Overview</h2>
            <p className="text-zinc-400 text-sm mt-1">
              Every score is reproducible and documented in the{' '}
              <Link href="/docs" className="text-teal-400 hover:underline">
                scoring &amp; API reference
              </Link>
              .
            </p>
          </div>
          <Link href="/dashboard" className="btn-accent text-xs px-4 py-2 self-start sm:self-auto">
            Launch Workspace
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              icon: Layers,
              title: 'Upload or Paste Resume',
              desc: 'Ingests PDF or plain text, extracts technical skills with boundary-safe regex, and stores parsed metadata.',
            },
            {
              step: '02',
              icon: Compass,
              title: 'Filter Live Roles or Paste JD',
              desc: 'Filter by India or Global, seniority level, or search keywords with direct links to official company posts.',
            },
            {
              step: '03',
              icon: Target,
              title: 'Inspect Gaps & Blueprints',
              desc: 'Review match breakdown, weak-bullet XYZ rewrites, missing skills, and tailored project architectures.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.step}
                whileHover={{ y: -2 }}
                className="p-5 panel-well space-y-2"
              >
                <span className="font-mono text-teal-400 font-bold text-sm">{item.step}</span>
                <h3 className="font-semibold text-white flex items-center gap-2 text-sm">
                  <Icon className="w-4 h-4 text-zinc-400" />
                  {item.title}
                </h3>
                <p className="text-xs text-zinc-400 leading-relaxed">{item.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
}
