'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileText,
  GitCompare,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { detectMissingInformation } from '@/engine/missing-info';
import { computeSha256 } from '@/lib/security';
import { ForensicCase } from '@/types/forensic';

function CaseOverviewContent({ forensicCase }: { forensicCase: ForensicCase }) {
  const router = useRouter();
  const { runAnalysis, prefs } = useWorkspace();
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [integrityResults, setIntegrityResults] = useState<Record<string, boolean>>({});

  const missingInfo = useMemo(
    () =>
      forensicCase.analysisRuns.length === 0 && forensicCase.claims.length === 0
        ? []
        : detectMissingInformation(forensicCase.statements, forensicCase.claims),
    [forensicCase.statements, forensicCase.claims, forensicCase.analysisRuns.length]
  );

  const flaggedFindings = useMemo(
    () =>
      forensicCase.findings.filter(
        (f) => f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency'
      ),
    [forensicCase.findings]
  );

  // Novelty A: Contradiction Heatmap matrix counts
  const heatmapMatrix = useMemo(() => {
    const stmts = forensicCase.statements;
    return stmts.map((rowStmt) => ({
      rowStmt,
      cells: stmts.map((colStmt) => {
        if (rowStmt.id === colStmt.id) return { colStmt, count: null as number | null };
        const count = flaggedFindings.filter(
          (f) =>
            (f.statementAId === rowStmt.id && f.statementBId === colStmt.id) ||
            (f.statementBId === rowStmt.id && f.statementAId === colStmt.id)
        ).length;
        return { colStmt, count };
      }),
    }));
  }, [forensicCase.statements, flaggedFindings]);

  async function handleRunAnalysis() {
    setRunning(true);
    setMessage(null);
    const res = await runAnalysis(forensicCase.id, prefs.useOptionalAi);
    setRunning(false);
    if (!res.ok) {
      setMessage({ type: 'err', text: res.error || 'Analysis failed.' });
    } else {
      const warnText = res.warnings?.length ? ` (${res.warnings.join(' ')})` : '';
      setMessage({
        type: 'ok',
        text: `Analysis completed successfully.${warnText}`,
      });
    }
  }

  async function verifyAllHashes() {
    const map: Record<string, boolean> = {};
    for (const s of forensicCase.statements) {
      const actual = await computeSha256(s.text);
      map[s.id] = actual === s.sha256;
    }
    setIntegrityResults(map);
  }

  return (
    <div className="space-y-6">
      {/* Top Action Banner */}
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl space-y-1">
          <p className="text-sm text-slate-300 leading-relaxed">
            {forensicCase.description || 'No description provided for this fictional case.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRunAnalysis}
            disabled={running || forensicCase.statements.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-indigo-500 text-white text-sm font-semibold shadow-glow disabled:opacity-50 transition-colors"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {running ? 'Running Engine...' : 'Run Contradiction Analysis'}
          </button>
          <Link
            href={`/cases/${forensicCase.id}/compare`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surfaceElevated hover:bg-slate-800 text-cyan-200 text-sm font-semibold border border-cyan-500/30"
          >
            <GitCompare className="h-4 w-4 text-accent" aria-hidden="true" />
            Compare Evidence
          </Link>
        </div>
      </div>

      {message && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border ${
            message.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
              : 'bg-red-500/15 border-red-400/35 text-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Case KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href={`/cases/${forensicCase.id}/statements`} className="glass-card rounded-2xl p-4 hover:border-accent/40 transition-colors">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Statements</span>
            <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold text-ink mt-1">{forensicCase.statements.length}</div>
        </Link>

        <Link href={`/cases/${forensicCase.id}/analysis`} className="glass-card rounded-2xl p-4 hover:border-accent/40 transition-colors">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Extracted Claims</span>
            <Cpu className="h-4 w-4 text-primary" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold text-ink mt-1">{forensicCase.claims.length}</div>
        </Link>

        <Link href={`/cases/${forensicCase.id}/compare`} className="glass-card rounded-2xl p-4 hover:border-accent/40 transition-colors">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Flagged Indicators</span>
            <AlertTriangle className="h-4 w-4 text-conflict" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold text-conflict mt-1">{flaggedFindings.length}</div>
        </Link>

        <div className="glass-card rounded-2xl p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Missing Info Flags</span>
            <CheckCircle2 className="h-4 w-4 text-review" aria-hidden="true" />
          </div>
          <div className="text-2xl font-bold text-review mt-1">{missingInfo.length}</div>
        </div>
      </div>

      {/* Novelty A: Contradiction Heatmap Matrix */}
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-ink">
              Statement-vs-Statement Contradiction Heatmap
            </h2>
            <p className="text-xs text-slate-400">
              Each cell shows the actual count of potential/possible inconsistencies between two
              statements. Click a cell to inspect those findings side by side.
            </p>
          </div>
        </div>

        {forensicCase.statements.length < 2 ? (
          <p className="text-sm text-slate-400">
            Add at least 2 statements and run analysis to populate the cross-statement matrix.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr>
                  <th className="text-left p-2 text-slate-400 font-medium border-b border-slate-800">
                    Statement
                  </th>
                  {forensicCase.statements.map((col) => (
                    <th
                      key={col.id}
                      className="p-2 text-center text-slate-300 font-medium border-b border-slate-800"
                    >
                      {col.sourceIdentifier}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {heatmapMatrix.map(({ rowStmt, cells }) => (
                  <tr key={rowStmt.id} className="border-b border-slate-800/60">
                    <td className="p-2 font-medium text-slate-200 whitespace-nowrap">
                      {rowStmt.sourceIdentifier}
                    </td>
                    {cells.map(({ colStmt, count }) => (
                      <td key={colStmt.id} className="p-2 text-center">
                        {count === null ? (
                          <span className="inline-block px-3 py-1.5 rounded-lg bg-slate-900/60 text-slate-500">
                            —
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              router.push(
                                `/cases/${forensicCase.id}/compare?pair=${encodeURIComponent(
                                  `${rowStmt.id},${colStmt.id}`
                                )}`
                              )
                            }
                            className={`inline-flex items-center justify-center min-w-[44px] px-3 py-1.5 rounded-lg font-semibold border transition-transform hover:scale-105 ${
                              count > 0
                                ? 'bg-red-500/20 text-conflict border-red-400/40'
                                : 'bg-emerald-500/10 text-consistent border-emerald-500/25'
                            }`}
                          >
                            {count}
                          </button>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Novelty C & D: Missing Information + SHA-256 Integrity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Missing Information Detector</h2>
            <span className="text-xs text-review font-medium">{missingInfo.length} item(s)</span>
          </div>
          {missingInfo.length === 0 ? (
            <p className="text-xs text-slate-400">
              No missing temporal, spatial, or indefinite quantity indicators detected.
            </p>
          ) : (
            <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {missingInfo.map((m) => (
                <li
                  key={m.id}
                  className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-amber-300">{m.sourceIdentifier}</span>
                    <span className="text-[11px] text-slate-400">
                      Missing: {m.missingElements.join(', ')}
                    </span>
                  </div>
                  <p className="text-slate-300">{m.reason}</p>
                  <p className="text-[11px] text-slate-400 italic">&ldquo;{m.excerpt}&rdquo;</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="glass-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Statement SHA-256 Integrity Verification
              </h2>
              <p className="text-[11px] text-slate-400">
                Verifies local text digests (not blockchain or legal chain-of-custody certification).
              </p>
            </div>
            <button
              type="button"
              onClick={verifyAllHashes}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surfaceElevated border border-slate-700 text-xs font-medium text-cyan-300 hover:border-accent"
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verify Hashes
            </button>
          </div>
          <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {forensicCase.statements.map((s) => {
              const verified = integrityResults[s.id];
              return (
                <li
                  key={s.id}
                  className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-200">{s.sourceIdentifier}</span>
                    {verified !== undefined && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          verified
                            ? 'bg-emerald-500/15 text-consistent'
                            : 'bg-red-500/15 text-conflict'
                        }`}
                      >
                        {verified ? 'SHA-256 Verified' : 'Hash Mismatch'}
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 break-all">{s.sha256}</div>
                </li>
              );
            })}
          </ul>
          <Link
            href={`/cases/${forensicCase.id}/report`}
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline pt-1"
          >
            Export full case report <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}

export default function CaseOverviewPage() {
  return (
    <AppShell>
      <CaseGuard>{(c) => <CaseOverviewContent forensicCase={c} />}</CaseGuard>
    </AppShell>
  );
}
