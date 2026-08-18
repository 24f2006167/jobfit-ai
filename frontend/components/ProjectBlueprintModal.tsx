'use client';

import { useState } from 'react';
import { X, Layers, Code, Check, Copy, Sparkles, BookOpen, CheckCircle2, ArrowRight, FolderTree, Cpu, ShieldCheck, Zap, Terminal } from 'lucide-react';

interface ProjectBlueprintModalProps {
  blueprint: any;
  onClose: () => void;
}

export default function ProjectBlueprintModal({ blueprint, onClose }: ProjectBlueprintModalProps) {
  const [copiedBullets, setCopiedBullets] = useState(false);

  if (!blueprint) return null;

  const copyBullets = () => {
    const text = (blueprint.resume_bullets || []).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedBullets(true);
    setTimeout(() => setCopiedBullets(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-800 pb-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Master Project Blueprint & Architecture
              </span>
            </div>
            <h2 className="text-2xl font-extrabold text-white">{blueprint.title}</h2>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(blueprint.tech_stack || []).map((t: string, idx: number) => (
                <span key={idx} className="px-2.5 py-0.5 rounded-lg bg-slate-800 text-purple-300 text-xs font-mono border border-slate-700/60">
                  {t}
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Core Overview */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-400" />
            1. Core System Scope & Capabilities
          </h3>
          <div className="text-xs text-slate-300 leading-relaxed bg-slate-950/70 p-5 rounded-2xl border border-slate-800 space-y-2 whitespace-pre-line">
            {blueprint.what_it_does}
          </div>
        </div>

        {/* 2. Visual Architecture Pipeline Tree */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            2. Visual System Architecture & Data Flow Pipeline
          </h3>

          <div className="p-6 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {(blueprint.architecture_nodes || []).map((node: any, idx: number) => (
                <div key={idx} className="relative flex flex-col justify-between p-4 rounded-xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 transition-all space-y-2 group">
                  <div className="flex items-center justify-between">
                    <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-300 text-[11px] font-bold flex items-center justify-center border border-indigo-500/30">
                      {node.step}
                    </span>
                    {idx < (blueprint.architecture_nodes?.length - 1) && (
                      <ArrowRight className="hidden md:block w-4 h-4 text-slate-600 absolute -right-3 top-1/2 -translate-y-1/2 z-10 bg-slate-900 rounded-full" />
                    )}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">{node.name}</h4>
                    <p className="text-[10px] text-indigo-400 font-mono mt-0.5">{node.tech}</p>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-normal">{node.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Project Directory & File Tree Structure */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <FolderTree className="w-4 h-4 text-amber-400" />
            3. Project Directory & File Tree Structure
          </h3>
          <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-amber-300/90 overflow-x-auto space-y-1">
            <div className="flex items-center gap-2 pb-2 text-slate-500 text-[11px] border-b border-slate-900 mb-2">
              <Terminal className="w-3.5 h-3.5 text-amber-400" />
              <span>Recommended Codebase Folder Layout</span>
            </div>
            {(blueprint.file_tree || []).map((line: string, idx: number) => (
              <div key={idx} className="whitespace-pre">{line}</div>
            ))}
          </div>
        </div>

        {/* 4. Step-by-Step Implementation Roadmap */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
            <Code className="w-4 h-4 text-emerald-400" />
            4. Step-by-Step Implementation Roadmap
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(blueprint.implementation_phases || []).map((phaseObj: any, idx: number) => (
              <div key={idx} className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {phaseObj.phase}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{phaseObj.details}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 5. Pro Feature Upgrades & Resume Enhancements */}
        {blueprint.pro_features?.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-400" />
              5. Pro Feature Upgrades (To Stand Out in Interviews)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {blueprint.pro_features.map((feat: any, idx: number) => (
                <div key={idx} className="p-4 rounded-2xl bg-purple-950/20 border border-purple-500/20 space-y-1.5">
                  <h4 className="text-xs font-bold text-purple-300">{feat.feature}</h4>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{feat.benefit}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 6. Ready-to-Copy Resume Bullets */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              6. Ready-to-Copy Resume CV Bullets
            </h3>
            <button
              onClick={copyBullets}
              className="px-4 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-300 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              {copiedBullets ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedBullets ? 'Bullets Copied!' : 'Copy Resume Bullets'}
            </button>
          </div>

          <div className="p-5 rounded-2xl bg-slate-950/80 border border-purple-500/20 space-y-2">
            {(blueprint.resume_bullets || []).map((bullet: string, idx: number) => (
              <p key={idx} className="text-xs text-slate-200 leading-relaxed font-mono">
                {bullet}
              </p>
            ))}
          </div>
        </div>

        {/* Bottom Close */}
        <div className="pt-2 flex justify-end border-t border-slate-800">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs transition-colors"
          >
            Close Blueprint
          </button>
        </div>
      </div>
    </div>
  );
}
