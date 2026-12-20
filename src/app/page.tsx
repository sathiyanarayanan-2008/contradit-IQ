'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bot,
  Clock,
  FileCheck2,
  FileSearch,
  GitCompare,
  Network,
  Play,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { FORENSIC_DISCLAIMER, NON_VALIDATION_NOTICE } from '@/lib/constants';

const CAPABILITIES = [
  {
    icon: FileSearch,
    title: 'Grounded Claim Extraction',
    desc: 'Extracts temporal, spatial, quantitative, entity-attribute, sequence, and negation claims with exact substring offsets.',
  },
  {
    icon: GitCompare,
    title: 'Event-Matched Comparison',
    desc: 'Matches shared events and aliases first so unrelated facts are never falsely flagged as contradictions.',
  },
  {
    icon: Clock,
    title: 'Interactive Event Timeline',
    desc: 'Visualizes chronological events, approximate windows, and unplaced statements without inventing timestamps.',
  },
  {
    icon: Network,
    title: 'Evidence Relationship Graph',
    desc: 'Explores statements, entities, locations, claims, and flagged conflicts using an interactive node graph.',
  },
  {
    icon: Bot,
    title: 'Evidence-Grounded Assistant',
    desc: 'Answers case questions exclusively from verified case excerpts, linked claim IDs, and finding records.',
  },
  {
    icon: FileCheck2,
    title: 'Human Review & Reports',
    desc: 'Supports counter-explanations, full review audit trails, and JSON, CSV, and print-ready PDF exports.',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { loadDemoCase, teamDetails } = useWorkspace();
  const [loadingDemo, setLoadingDemo] = useState(false);

  async function handleLoadDemo() {
    setLoadingDemo(true);
    try {
      const demo = await loadDemoCase('demo-case-1');
      router.push(`/cases/${demo.id}`);
    } finally {
      setLoadingDemo(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-10 pb-8">
        {/* Hero Section */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="glass-panel rounded-3xl p-6 sm:p-10 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 h-72 w-72 rounded-full bg-primary/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 rounded-full bg-accent/15 blur-3xl"
          />

          <div className="relative max-w-3xl space-y-5">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/20 text-indigo-200 border border-primary/40">
                <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                {teamDetails.hackathonName} • Problem ID {teamDetails.problemStatementId}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-800/80 text-cyan-300 border border-cyan-500/30">
                Track: {teamDetails.track}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-ink leading-tight">
              Find the inconsistencies.{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                Understand the evidence.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 leading-relaxed">
              An explainable forensic intelligence workspace for comparing fictional statements,
              identifying potential conflicts and supporting human review.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/cases"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary hover:bg-indigo-500 text-white font-semibold text-sm shadow-glow transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <span>Launch Investigation</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={handleLoadDemo}
                disabled={loadingDemo}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-surfaceElevated hover:bg-slate-800 text-cyan-200 font-semibold text-sm border border-cyan-400/35 shadow-cyanGlow transition-all disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <Play className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>{loadingDemo ? 'Loading Demo Case...' : 'Load Demo Case'}</span>
              </button>
            </div>
          </div>
        </motion.section>

        {/* Capabilities Grid */}
        <section aria-labelledby="capabilities-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="capabilities-heading" className="text-lg font-semibold text-ink">
              Explainable Investigation Architecture
            </h2>
            <span className="text-xs text-slate-400">
              Deterministic core • Optional verified Gemini enhancement
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="glass-card rounded-2xl p-5 hover:border-indigo-400/40 transition-colors"
                >
                  <div className="h-10 w-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-accent mb-3.5">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-semibold text-ink mb-1.5">{cap.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed">{cap.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Responsible AI Safeguards */}
        <section className="glass-panel rounded-2xl p-6 border border-emerald-500/25">
          <div className="flex items-start gap-3">
            <ShieldCheck className="h-6 w-6 text-consistent shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2">
              <h2 className="text-base font-semibold text-ink">
                Human Decision-Support Guardrails
              </h2>
              <p className="text-sm text-slate-300">{FORENSIC_DISCLAIMER}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{NON_VALIDATION_NOTICE}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-xs text-slate-300">
                <div className="rounded-lg bg-slate-900/60 border border-slate-800 px-3 py-2">
                  Never determines guilt, honesty scores, or intentional deception.
                </div>
                <div className="rounded-lg bg-slate-900/60 border border-slate-800 px-3 py-2">
                  Every claim and assistant citation traces to exact source substrings.
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
