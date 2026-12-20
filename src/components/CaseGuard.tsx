'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { ForensicCase } from '@/types/forensic';
import { useWorkspace } from './CaseWorkspaceContext';
import { CaseSubNav } from './CaseSubNav';

export function CaseGuard({
  children,
}: {
  children: (forensicCase: ForensicCase) => React.ReactNode;
}) {
  const params = useParams<{ id: string }>();
  const { getCase, loading } = useWorkspace();
  const forensicCase = params?.id ? getCase(params.id) : undefined;

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse" aria-label="Loading case workspace">
        <div className="h-8 w-64 rounded-lg bg-slate-800/80" />
        <div className="h-10 w-full rounded-lg bg-slate-800/60" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-32 rounded-2xl bg-slate-800/50" />
          <div className="h-32 rounded-2xl bg-slate-800/50" />
          <div className="h-32 rounded-2xl bg-slate-800/50" />
        </div>
      </div>
    );
  }

  if (!forensicCase) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center max-w-lg mx-auto mt-10">
        <AlertCircle className="h-10 w-10 text-review mx-auto mb-3" aria-hidden="true" />
        <h2 className="text-lg font-semibold text-ink mb-2">Fictional Case Not Found</h2>
        <p className="text-sm text-slate-300 mb-5">
          The requested case ID could not be located in the current workspace.
        </p>
        <Link
          href="/cases"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-sm font-medium hover:bg-indigo-500 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Return to Cases
        </Link>
      </div>
    );
  }

  return (
    <div>
      <CaseSubNav forensicCase={forensicCase} />
      {children(forensicCase)}
    </div>
  );
}
