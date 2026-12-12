'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { EASE_EDITORIAL } from '@/components/MotionProvider';
import {
  X,
  Layers,
  Code2,
  Copy,
  Check,
  BookOpen,
  CheckCircle2,
  ArrowRight,
  FolderTree,
  ShieldCheck,
  Terminal,
} from 'lucide-react';

interface ProjectBlueprintModalProps {
  blueprint: any;
  onClose: () => void;
}

export default function ProjectBlueprintModal({
  blueprint,
  onClose,
}: ProjectBlueprintModalProps) {
  const [copiedBullets, setCopiedBullets] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!blueprint) return null;

  const copyBullets = () => {
    const text = (blueprint.resume_bullets || []).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedBullets(true);
    setTimeout(() => setCopiedBullets(false), 2200);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blueprint-modal-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
        className="relative w-full max-w-4xl bg-carbon-900 border border-carbon-700 rounded-xl p-6 sm:p-8 space-y-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-carbon-800 pb-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-teal-500/10 border border-teal-500/25 text-teal-300 text-xs font-semibold">
              <Layers className="w-3.5 h-3.5" />
              System Architecture Blueprint
            </span>
            <h2
              id="blueprint-modal-title"
              className="text-xl sm:text-2xl font-bold text-white tracking-tight"
            >
              {blueprint.title}
            </h2>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {(blueprint.tech_stack || []).map((t: string, idx: number) => (
                <span
                  key={idx}
                  className="px-2.5 py-0.5 rounded-md bg-carbon-950 border border-carbon-700 text-teal-300 text-xs font-mono"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close blueprint modal"
            className="p-2 rounded-lg bg-carbon-850 border border-carbon-700 text-zinc-400 hover:text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-teal-400" />
            1. Scope &amp; Engineering Objectives
          </h3>
          <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed panel-well p-4 sm:p-5 whitespace-pre-line">
            {blueprint.what_it_does}
          </div>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-teal-400" />
            2. System Architecture &amp; Data Flow
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {(blueprint.architecture_nodes || []).map((node: any, idx: number) => (
              <div
                key={idx}
                className="relative flex flex-col justify-between p-3.5 panel-well space-y-2 hover:border-zinc-600 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="w-6 h-6 rounded-md bg-teal-500/15 text-teal-300 border border-teal-500/30 text-[11px] font-mono font-bold flex items-center justify-center">
                    {node.step}
                  </span>
                  {idx < blueprint.architecture_nodes?.length - 1 && (
                    <ArrowRight className="hidden md:block w-3.5 h-3.5 text-zinc-600" />
                  )}
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white leading-snug">{node.name}</h4>
                  <p className="text-[11px] text-teal-400 font-mono mt-0.5">{node.tech}</p>
                </div>
                <p className="text-[11px] text-zinc-400 leading-relaxed">{node.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-teal-400" />
            3. Recommended Repository Structure
          </h3>
          <div className="p-4 sm:p-5 rounded-lg bg-black/70 border border-carbon-700 text-zinc-200 font-mono text-xs overflow-x-auto space-y-1">
            <div className="flex items-center gap-2 pb-2 mb-2 border-b border-carbon-800 text-zinc-500 text-[11px]">
              <Terminal className="w-3.5 h-3.5 text-teal-400" />
              <span>project-layout</span>
            </div>
            {(blueprint.file_tree || []).map((line: string, idx: number) => (
              <div key={idx} className="whitespace-pre leading-relaxed">
                {line}
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
            <Code2 className="w-4 h-4 text-emerald-400" />
            4. Implementation Milestones
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(blueprint.implementation_phases || []).map((phaseObj: any, idx: number) => (
              <div key={idx} className="p-4 panel-well space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {phaseObj.phase}
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  {phaseObj.details}
                </p>
              </div>
            ))}
          </div>
        </section>

        {blueprint.pro_features?.length > 0 && (
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-teal-400" />
              5. Production Hardening Ideas
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {blueprint.pro_features.map((feat: any, idx: number) => (
                <div key={idx} className="p-4 panel-well space-y-1.5">
                  <h4 className="text-xs font-semibold text-white">{feat.feature}</h4>
                  <p className="text-xs text-zinc-400 leading-relaxed">{feat.benefit}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
              6. Resume Bullet Points
            </h3>
            <button
              type="button"
              onClick={copyBullets}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              {copiedBullets ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copy Bullets
                </>
              )}
            </button>
          </div>
          <div className="p-4 panel-well space-y-2">
            {(blueprint.resume_bullets || []).map((bullet: string, idx: number) => (
              <p key={idx} className="text-xs text-zinc-200 font-mono leading-relaxed">
                {bullet}
              </p>
            ))}
          </div>
        </section>

        <div className="pt-2 flex justify-end border-t border-carbon-800">
          <button type="button" onClick={onClose} className="btn-primary text-xs px-5 py-2">
            Close Blueprint
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
