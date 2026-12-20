'use client';

import React, { useState } from 'react';
import { Download, FileJson, FileSpreadsheet, Printer } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { OutcomeBadge, ReviewStatusBadge } from '@/components/StatusPill';
import {
  APP_NAME,
  FORENSIC_DISCLAIMER,
  NON_VALIDATION_NOTICE,
  PERSISTENT_BADGE_TEXT,
} from '@/lib/constants';
import { ForensicCase } from '@/types/forensic';

function ReportWorkspace({ forensicCase }: { forensicCase: ForensicCase }) {
  const [exporting, setExporting] = useState<'json' | 'csv' | null>(null);
  const [generatedAt] = useState(() => new Date().toISOString());

  async function downloadReport(format: 'json' | 'csv') {
    setExporting(format);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format, caseData: forensicCase }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${forensicCase.caseCode}-${format === 'csv' ? 'findings.csv' : 'report.json'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Export Controls */}
      <div className="no-print glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">Case Investigation Report Export</h2>
          <p className="text-xs text-slate-400">
            Generate structured JSON, CSV findings spreadsheets, or print-ready PDF reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadReport('json')}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surfaceElevated hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
          >
            <FileJson className="h-4 w-4 text-accent" aria-hidden="true" />
            {exporting === 'json' ? 'Exporting...' : 'Export JSON'}
          </button>

          <button
            type="button"
            onClick={() => downloadReport('csv')}
            disabled={exporting !== null}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surfaceElevated hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
          >
            <FileSpreadsheet className="h-4 w-4 text-consistent" aria-hidden="true" />
            {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-indigo-500 text-white text-xs font-semibold shadow-glow"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* Printable Report Surface */}
      <article className="glass-panel print-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <header className="border-b border-slate-700 pb-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-accent">
              {APP_NAME} — Investigation Summary Report
            </span>
            <span className="font-semibold text-amber-300">{PERSISTENT_BADGE_TEXT}</span>
          </div>
          <h2 className="text-2xl font-bold">{forensicCase.name}</h2>
          <div className="text-xs text-slate-400 flex flex-wrap gap-4">
            <span>Case Code: {forensicCase.caseCode}</span>
            <span>Status: {forensicCase.status}</span>
            {forensicCase.incidentDate && <span>Fictional Date: {forensicCase.incidentDate}</span>}
            <span>Report Generated: {generatedAt}</span>
          </div>
          <p className="text-xs text-slate-300 pt-1">{forensicCase.description}</p>
        </header>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            1. Statements Analyzed ({forensicCase.statements.length})
          </h3>
          <div className="space-y-2">
            {forensicCase.statements.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-700/70 p-3 text-xs space-y-1">
                <div className="font-semibold flex justify-between gap-2">
                  <span>
                    {s.sourceIdentifier} ({s.sourceType})
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{s.id}</span>
                </div>
                <p className="text-slate-300">{s.text}</p>
                <div className="font-mono text-[10px] text-slate-400">SHA-256: {s.sha256}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            2. Extracted Claims ({forensicCase.claims.length})
          </h3>
          {forensicCase.claims.length === 0 ? (
            <p className="text-xs text-slate-400">No claims extracted yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-400">
                    <th className="py-1.5 pr-2">ID</th>
                    <th className="py-1.5 pr-2">Type</th>
                    <th className="py-1.5 pr-2">Subject</th>
                    <th className="py-1.5 pr-2">Normalized</th>
                    <th className="py-1.5">Original Excerpt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {forensicCase.claims.map((c) => (
                    <tr key={c.id}>
                      <td className="py-1.5 pr-2 font-mono text-[10px]">{c.id}</td>
                      <td className="py-1.5 pr-2">{c.attributeType}</td>
                      <td className="py-1.5 pr-2">{c.subject}</td>
                      <td className="py-1.5 pr-2 font-mono">{c.normalizedValue}</td>
                      <td className="py-1.5">&ldquo;{c.sourceExcerpt}&rdquo;</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            3. Comparison Findings &amp; Human Review Decisions ({forensicCase.findings.length})
          </h3>
          {forensicCase.findings.length === 0 ? (
            <p className="text-xs text-slate-400">No findings generated yet.</p>
          ) : (
            <div className="space-y-3">
              {forensicCase.findings.map((f) => (
                <div key={f.id} className="rounded-xl border border-slate-700/70 p-3.5 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <OutcomeBadge outcome={f.outcome} />
                      <span className="font-semibold">{f.category}</span>
                      <span className="font-mono text-slate-400">{f.ruleId}</span>
                    </div>
                    <ReviewStatusBadge status={f.reviewStatus} />
                  </div>
                  <p className="text-slate-300">{f.explanation}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded bg-slate-900/50 p-2">
                      <strong>{f.statementASource}:</strong> &ldquo;{f.excerptA}&rdquo; (
                      <code>{f.normalizedValueA}</code>)
                    </div>
                    <div className="rounded bg-slate-900/50 p-2">
                      <strong>{f.statementBSource}:</strong> &ldquo;{f.excerptB}&rdquo; (
                      <code>{f.normalizedValueB}</code>)
                    </div>
                  </div>
                  {(f.counterExplanation || f.reviewerNotes) && (
                    <div className="text-[11px] text-cyan-300">
                      Review Decision: {f.reviewStatus}
                      {f.counterExplanation ? ` • Counter-explanation: ${f.counterExplanation}` : ''}
                      {f.reviewerNotes ? ` • Notes: ${f.reviewerNotes}` : ''}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="border-t border-slate-700 pt-4 space-y-2 text-xs text-slate-400">
          <div>
            <strong>Methodology:</strong> Deterministic rule-based tokenization, date/time/quantity/location
            normalization, event-matched comparison, and exact source-offset citation validation.
          </div>
          <div>
            <strong>Known Limitations:</strong> Built for fictional demonstration cases; complex nested
            language outside rule patterns may require manual review; heuristic time tolerances are
            not calibrated statistical probabilities.
          </div>
          <div className="font-semibold text-amber-300 flex items-center gap-1.5">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            {FORENSIC_DISCLAIMER}
          </div>
          <div className="text-[11px]">{NON_VALIDATION_NOTICE}</div>
        </footer>
      </article>
    </div>
  );
}

export default function CaseReportPage() {
  return (
    <AppShell>
      <CaseGuard>{(c) => <ReportWorkspace forensicCase={c} />}</CaseGuard>
    </AppShell>
  );
}
