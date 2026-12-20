'use client';

import React from 'react';
import Link from 'next/link';
import { Award, BookOpen, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { FORENSIC_DISCLAIMER, NON_VALIDATION_NOTICE } from '@/lib/constants';

export default function AboutPage() {
  const { teamDetails } = useWorkspace();

  return (
    <AppShell>
      <div className="max-w-4xl space-y-6">
        <div className="glass-panel rounded-2xl p-6 space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-primary/20 text-indigo-200 border border-primary/40">
            <Award className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            {teamDetails.hackathonName} • Track: {teamDetails.track} • ID: {teamDetails.problemStatementId}
          </div>
          <h1 className="text-2xl font-bold text-ink">{teamDetails.problemTitle}</h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            ContradictIQ AI is an explainable forensic decision-support workspace built for
            comparing fictional witness statements, incident logs, and case reports. It surfaces
            structured claims, detects potential temporal, spatial, quantitative, attribute,
            sequence, and negation inconsistencies, and presents original excerpts side by side for
            human review.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-base font-semibold text-ink">
              <Users className="h-5 w-5 text-accent" aria-hidden="true" />
              Team Information
            </div>
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Team Name:</dt>
                <dd className="text-ink font-medium">{teamDetails.teamName}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Institution:</dt>
                <dd className="text-ink font-medium text-right">{teamDetails.institution}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Department / Year:</dt>
                <dd className="text-ink font-medium text-right">
                  {teamDetails.department} ({teamDetails.year})
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Team Leader:</dt>
                <dd className="text-cyan-300 font-medium">{teamDetails.teamLeader}</dd>
              </div>
              <div className="pt-1">
                <dt className="text-slate-400 text-xs mb-1">Team Members:</dt>
                <dd className="text-slate-200 text-xs">{teamDetails.members.join(' • ')}</dd>
              </div>
              <div className="flex justify-between gap-2 pt-1 border-t border-slate-800 text-xs">
                <dt className="text-slate-400">Target Submission:</dt>
                <dd className="text-slate-300">{teamDetails.targetSubmission}</dd>
              </div>
            </dl>
            <Link
              href="/settings"
              className="inline-block text-xs text-accent hover:underline pt-1"
            >
              Edit team details in Settings →
            </Link>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-base font-semibold text-ink">
              <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
              Detection Methodology
            </div>
            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed list-disc pl-4">
              <li>
                Deterministic rule-based tokenization and normalization for dates, 12h/24h times,
                number words, units, and explicit location aliases.
              </li>
              <li>
                Event and entity alignment prior to comparison so unrelated events do not produce
                false positives.
              </li>
              <li>
                Every extracted claim preserves exact substring excerpts and character offsets.
              </li>
              <li>
                Optional Gemini integration runs strictly server-side and rejects any AI claim
                lacking an exact substring match in the source text.
              </li>
            </ul>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 border border-amber-500/30 space-y-3">
          <div className="flex items-center gap-2 text-base font-semibold text-amber-300">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            Responsible AI & Non-Validation Notice
          </div>
          <p className="text-sm text-slate-200 font-medium">{FORENSIC_DISCLAIMER}</p>
          <p className="text-xs text-slate-300 leading-relaxed">{NON_VALIDATION_NOTICE}</p>
          <div className="flex items-center gap-2 text-xs text-emerald-300 pt-1">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>
              SHA-256 hashes verify local statement text integrity; they do not provide legal
              chain-of-custody certification or blockchain notarization.
            </span>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
