'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Edit3,
  Play,
  Sparkles,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { detectMissingInformation } from '@/engine/missing-info';
import { ExtractedClaim, ForensicCase } from '@/types/forensic';

function AnalysisWorkspace({ forensicCase }: { forensicCase: ForensicCase }) {
  const { runAnalysis, updateClaim, prefs, persistence } = useWorkspace();
  const [running, setRunning] = useState(false);
  const [useAi, setUseAi] = useState(prefs.useOptionalAi);
  const [statusMsg, setStatusMsg] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [editingClaimId, setEditingClaimId] = useState<string | null>(null);
  const [editNormVal, setEditNormVal] = useState('');
  const [editSubject, setEditSubject] = useState('');

  const stmtMap = useMemo(
    () => new Map(forensicCase.statements.map((s) => [s.id, s])),
    [forensicCase.statements]
  );

  const missingInfo = useMemo(
    () => detectMissingInformation(forensicCase.statements, forensicCase.claims),
    [forensicCase.statements, forensicCase.claims]
  );

  const filteredClaims = useMemo(() => {
    if (filterType === 'ALL') return forensicCase.claims;
    return forensicCase.claims.filter((c) => c.attributeType === filterType);
  }, [forensicCase.claims, filterType]);

  async function handleRun() {
    setRunning(true);
    setStatusMsg('');
    const res = await runAnalysis(forensicCase.id, useAi);
    setRunning(false);
    if (!res.ok) {
      setStatusMsg(res.error || 'Analysis failed.');
    } else {
      const warn = res.warnings?.length ? ` Note: ${res.warnings.join(' ')}` : '';
      setStatusMsg(`Analysis completed.${warn}`);
    }
  }

  function startEdit(claim: ExtractedClaim) {
    setEditingClaimId(claim.id);
    setEditNormVal(claim.normalizedValue);
    setEditSubject(claim.subject);
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Cpu className="h-4 w-4 text-accent" aria-hidden="true" />
            Fact Extraction &amp; Contradiction Engine
          </h2>
          <p className="text-xs text-slate-300">
            Deterministic extraction runs first; every claim stores its exact source substring and
            character offsets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={useAi}
              onChange={(e) => setUseAi(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-primary"
            />
            <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Optional Gemini ({persistence.aiConfigured ? 'Available' : 'Fallback safe'})
          </label>

          <button
            type="button"
            onClick={handleRun}
            disabled={running || forensicCase.statements.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-indigo-500 text-white text-sm font-semibold shadow-glow disabled:opacity-50"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {running ? 'Extracting & Comparing...' : 'Run Extraction & Comparison'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-indigo-500/15 border border-indigo-400/35 px-4 py-3 text-xs text-indigo-100">
          {statusMsg}
        </div>
      )}

      {/* Latest Analysis Run Summary */}
      {forensicCase.analysisRuns[0] && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="glass-card rounded-xl p-3 text-xs">
            <div className="text-slate-400">Runtime</div>
            <div className="text-lg font-bold text-ink">
              {forensicCase.analysisRuns[0].processingTimeMs} ms
            </div>
          </div>
          <div className="glass-card rounded-xl p-3 text-xs">
            <div className="text-slate-400">Claims Extracted</div>
            <div className="text-lg font-bold text-accent">
              {forensicCase.analysisRuns[0].claimCount}
            </div>
          </div>
          <div className="glass-card rounded-xl p-3 text-xs">
            <div className="text-slate-400">Potential Conflicts</div>
            <div className="text-lg font-bold text-conflict">
              {forensicCase.analysisRuns[0].potentialInconsistencyCount}
            </div>
          </div>
          <div className="glass-card rounded-xl p-3 text-xs">
            <div className="text-slate-400">Compatible Pairs</div>
            <div className="text-lg font-bold text-consistent">
              {forensicCase.analysisRuns[0].compatibleCount}
            </div>
          </div>
          <div className="glass-card rounded-xl p-3 text-xs flex flex-col justify-between">
            <div className="text-slate-400">Next Step</div>
            <Link
              href={`/cases/${forensicCase.id}/compare`}
              className="text-cyan-300 font-semibold hover:underline"
            >
              Inspect Findings →
            </Link>
          </div>
        </div>
      )}

      {/* Extracted Claims Table */}
      <section className="glass-panel rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-ink">
            Extracted Structured Claims ({filteredClaims.length})
          </h3>
          <select
            aria-label="Filter claims by attribute type"
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-ink"
          >
            <option value="ALL">All Attribute Types</option>
            <option value="temporal">Temporal</option>
            <option value="spatial">Spatial</option>
            <option value="quantitative">Quantitative</option>
            <option value="event_sequence">Event Sequence</option>
            <option value="negation">Negation / Polarity</option>
            <option value="entity_attribute">Entity Attribute</option>
            <option value="person">Person / Identifier</option>
          </select>
        </div>

        {filteredClaims.length === 0 ? (
          <div className="text-sm text-slate-400 py-8 text-center">
            No claims extracted yet. Click &ldquo;Run Extraction &amp; Comparison&rdquo; above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 px-3">Source &amp; Event</th>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Subject / Predicate</th>
                  <th className="py-2.5 px-3">Normalized Value</th>
                  <th className="py-2.5 px-3">Exact Source Excerpt</th>
                  <th className="py-2.5 px-3">Method &amp; Flags</th>
                  <th className="py-2.5 px-3">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filteredClaims.map((claim) => {
                  const stmt = stmtMap.get(claim.statementId);
                  const isEditing = editingClaimId === claim.id;

                  return (
                    <tr key={claim.id} className="hover:bg-slate-800/30 align-top">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-200">
                          {stmt?.sourceIdentifier ?? claim.statementId}
                        </div>
                        <div className="font-mono text-[11px] text-cyan-300">{claim.eventId}</div>
                        <div className="text-[10px] text-slate-500">
                          offsets [{claim.startOffset}..{claim.endOffset}]
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-200 border border-indigo-400/30">
                          {claim.attributeType}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {isEditing ? (
                          <input
                            aria-label="Edit claim subject"
                            value={editSubject}
                            onChange={(e) => setEditSubject(e.target.value)}
                            className="w-32 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-ink"
                          />
                        ) : (
                          <>
                            <div className="font-medium text-ink">{claim.subject}</div>
                            <div className="text-slate-400">{claim.predicate}</div>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono text-cyan-200">
                        {isEditing ? (
                          <input
                            aria-label="Edit normalized value"
                            value={editNormVal}
                            onChange={(e) => setEditNormVal(e.target.value)}
                            className="w-36 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-ink"
                          />
                        ) : (
                          <>
                            <div>{claim.normalizedValue}</div>
                            <div className="text-[11px] text-slate-400 font-sans">
                              raw: &ldquo;{claim.originalValue}&rdquo;
                            </div>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-3 max-w-xs text-slate-300">
                        &ldquo;{claim.sourceExcerpt}&rdquo;
                      </td>
                      <td className="py-3 px-3 space-y-1">
                        <div className="text-slate-200">{claim.extractionMethod}</div>
                        <div className="text-[11px] text-slate-400">
                          Confidence: {claim.extractionConfidence}
                        </div>
                        {claim.uncertainty.isApproximate && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-review border border-amber-400/30 text-[10px]">
                            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                            Approximate
                          </span>
                        )}
                        {claim.reviewStatus === 'corrected' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-consistent text-[10px]">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Manual correction
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {isEditing ? (
                          <div className="flex flex-col gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await updateClaim(forensicCase.id, claim.id, {
                                  subject: editSubject,
                                  normalizedValue: editNormVal,
                                });
                                setEditingClaimId(null);
                              }}
                              className="px-2 py-1 rounded bg-primary text-white text-[11px]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingClaimId(null)}
                              className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Correct claim ${claim.id}`}
                            onClick={() => startEdit(claim)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Missing Info Detector */}
      {missingInfo.length > 0 && (
        <section className="glass-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-review">
            Missing or Imprecise Information Flags ({missingInfo.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {missingInfo.map((m) => (
              <div
                key={m.id}
                className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 text-xs space-y-1"
              >
                <div className="font-semibold text-slate-200">{m.sourceIdentifier}</div>
                <div className="text-slate-300">{m.reason}</div>
                <div className="text-[11px] text-slate-400 italic">&ldquo;{m.excerpt}&rdquo;</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default function CaseAnalysisPage() {
  return (
    <AppShell>
      <CaseGuard>{(c) => <AnalysisWorkspace forensicCase={c} />}</CaseGuard>
    </AppShell>
  );
}
