'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bot,
  Clock,
  Cpu,
  FileSpreadsheet,
  FileText,
  GitCompare,
  LayoutDashboard,
  Network,
} from 'lucide-react';
import { ForensicCase } from '@/types/forensic';

export function CaseSubNav({ forensicCase }: { forensicCase: ForensicCase }) {
  const pathname = usePathname();
  const base = `/cases/${forensicCase.id}`;

  const tabs = [
    { href: base, label: 'Overview', icon: LayoutDashboard, exact: true },
    { href: `${base}/statements`, label: `Statements (${forensicCase.statements.length})`, icon: FileText },
    { href: `${base}/analysis`, label: `Analysis (${forensicCase.claims.length})`, icon: Cpu },
    { href: `${base}/compare`, label: `Compare (${forensicCase.findings.length})`, icon: GitCompare },
    { href: `${base}/timeline`, label: 'Timeline', icon: Clock },
    { href: `${base}/graph`, label: 'Evidence Graph', icon: Network },
    { href: `${base}/assistant`, label: 'AI Assistant', icon: Bot },
    { href: `${base}/report`, label: 'Report', icon: FileSpreadsheet },
  ];

  return (
    <div className="no-print mb-6 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs text-cyan-300 font-medium">
            <span>{forensicCase.caseCode}</span>
            <span>•</span>
            <span>{forensicCase.status}</span>
            {forensicCase.incidentDate && (
              <>
                <span>•</span>
                <span>Fictional Date: {forensicCase.incidentDate}</span>
              </>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            {forensicCase.name}
          </h1>
        </div>
      </div>

      <nav
        aria-label="Case investigation workspace sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-800"
      >
        {tabs.map((tab) => {
          const active = tab.exact
            ? pathname === tab.href
            : pathname.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                active
                  ? 'border-accent text-white bg-primary/15'
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-accent' : 'text-slate-400'}`} aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
