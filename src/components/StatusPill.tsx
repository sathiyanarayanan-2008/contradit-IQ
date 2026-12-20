'use client';

import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Info,
} from 'lucide-react';
import { ComparisonOutcome, FindingReviewStatus } from '@/types/forensic';

export function OutcomeBadge({ outcome }: { outcome: ComparisonOutcome }) {
  switch (outcome) {
    case 'Potential inconsistency':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-conflict border border-red-400/35">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Potential inconsistency
        </span>
      );
    case 'Possible inconsistency':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-review border border-amber-400/35">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Possible inconsistency
        </span>
      );
    case 'Compatible':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-consistent border border-emerald-400/35">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Compatible
        </span>
      );
    case 'Insufficient information':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-500/20 text-slate-300 border border-slate-400/30">
          <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Insufficient information
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-700/40 text-slate-300 border border-slate-600">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {outcome}
        </span>
      );
  }
}

export function ReviewStatusBadge({ status }: { status: FindingReviewStatus }) {
  const map: Record<FindingReviewStatus, { label: string; cls: string }> = {
    pending_review: {
      label: 'Pending Review',
      cls: 'bg-amber-500/15 text-review border-amber-400/30',
    },
    accepted_for_review: {
      label: 'Accepted for Review',
      cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-400/35',
    },
    explained: {
      label: 'Explained',
      cls: 'bg-emerald-500/15 text-consistent border-emerald-400/30',
    },
    false_positive: {
      label: 'False Positive',
      cls: 'bg-cyan-500/15 text-accent border-cyan-400/30',
    },
    unresolved: {
      label: 'Unresolved',
      cls: 'bg-red-500/15 text-conflict border-red-400/30',
    },
  };
  const info = map[status];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${info.cls}`}>
      {info.label}
    </span>
  );
}
