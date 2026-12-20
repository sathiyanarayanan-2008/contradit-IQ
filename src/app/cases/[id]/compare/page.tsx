'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Info,
  Play,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { OutcomeBadge, ReviewStatusBadge } from '@/components/StatusPill';
import { COUNTER_EXPLANATIONS } from '@/lib/constants';
import {
  ComparisonFinding,
  CounterExplanationType,
  FindingReviewStatus,
  ForensicCase,
} from '@/types/forensic';

function HighlightedStatementText({
  text,
  startOffset,
  endOffset,
  searchQuery,
  tone,
}: {
  text: string;
  startOffset: number;
  endOffset: number;
  searchQuery: string;
  tone: 'conflict' | 'consistent';
}) {
  const safeStart = Math.max(0, Math.min(startOffset, text.length));
  const safeEnd = Math.max(safeStart, Math.min(endOffset, text.length));
  const before = text.slice(0, safeStart);
  const highlight = text.slice(safeStart, safeEnd);
  const after = text.slice(safeEnd);

  const markCls =
    tone === 'conflict'
      ? 'bg-red-500/30 text-red-100 border-b-2 border-conflict px-1 rounded'
      : 'bg-emerald-500/25 text-emerald-100 border-b-2 border-consistent px-1 rounded';

  const renderWithSearch = (chunk: string) => {
    const q = searchQuery.trim();
    if (!q) return chunk;
    const lowerChunk = chunk.toLowerCase();
    const lowerQ = q.toLowerCase();
    const parts: React.ReactNode[] = [];
    let cursor = 0;
    let idx = lowerChunk.indexOf(lowerQ, cursor);
    if (idx === -1) return chunk;
    while (idx !== -1) {
      if (idx > cursor) parts.push(chunk.slice(cursor, idx));
      parts.push(
        <mark key={idx} className="bg-cyan-500/35 text-cyan-100 rounded px-0.5">
          {chunk.slice(idx, idx + q.length)}
        </mark>
      );
      cursor = idx + q.length;
      idx = lowerChunk.indexOf(lowerQ, cursor);
    }
    if (cursor < chunk.length) parts.push(chunk.slice(cursor));
    return <>{parts}</>;
  };

  return (
    <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">
      {renderWithSearch(before)}
      <mark className={markCls}>{highlight}</mark>
      {renderWithSearch(after)}
    </p>
  );
}

function CompareWorkspace({ forensicCase }: { forensicCase: ForensicCase }) {
  const searchParams = useSearchParams();
  const pairParam = searchParams.get('pair');
  const { runAnalysis, submitFindingReview, prefs } = useWorkspace();

  const [outcomeFilter, setOutcomeFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [stmtSearch, setStmtSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [counterExp, setCounterExp] = useState<string>('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [reviewSavedMsg, setReviewSavedMsg] = useState('');

  const filteredFindings = useMemo(() => {
    const pairIds = pairParam ? pairParam.split(',') : null;
    return forensicCase.findings.filter((f) => {
      if (pairIds && pairIds.length === 2) {
        const matchesPair =
          (f.statementAId === pairIds[0] && f.statementBId === pairIds[1]) ||
          (f.statementBId === pairIds[0] && f.statementAId === pairIds[1]);
        if (!matchesPair) return false;
      }
      if (outcomeFilter !== 'ALL' && f.outcome !== outcomeFilter) return false;
      if (categoryFilter !== 'ALL' && f.category !== categoryFilter) return false;
      return true;
    });
  }, [forensicCase.findings, outcomeFilter, categoryFilter, pairParam]);

  const activeIndex = useMemo(() => {
    if (filteredFindings.length === 0) return -1;
    const idx = filteredFindings.findIndex((f) => f.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [filteredFindings, selectedId]);

  const activeFinding: ComparisonFinding | undefined =
    activeIndex >= 0 ? filteredFindings[activeIndex] : undefined;

  useEffect(() => {
    if (activeFinding) {
      setCounterExp(activeFinding.counterExplanation ?? '');
      setReviewNotes(activeFinding.reviewerNotes ?? '');
    }
  }, [activeFinding]);

  const stmtMap = useMemo(
    () => new Map(forensicCase.statements.map((s) => [s.id, s])),
    [forensicCase.statements]
  );

  async function handleReviewAction(newStatus: FindingReviewStatus) {
    if (!activeFinding) return;
    await submitFindingReview({
      caseId: forensicCase.id,
      findingId: activeFinding.id,
      newStatus,
      counterExplanation: (counterExp || null) as CounterExplanationType | null,
      notes: reviewNotes,
      reviewerName: prefs.reviewerName,
    });
    setReviewSavedMsg(`Saved decision "${newStatus}" for ${activeFinding.id}.`);
    setTimeout(() => setReviewSavedMsg(''), 3000);
  }

  return (
    <div className="space-y-6">
      {/* Filter & Navigation Bar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by comparison outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-ink"
          >
            <option value="ALL">All Outcomes ({forensicCase.findings.length})</option>
            <option value="Potential inconsistency">Potential inconsistency</option>
            <option value="Possible inconsistency">Possible inconsistency</option>
            <option value="Compatible">Compatible</option>
            <option value="Insufficient information">Insufficient information</option>
          </select>

          <select
            aria-label="Filter by inconsistency category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-ink"
          >
            <option value="ALL">All Categories</option>
            <option value="Temporal">Temporal</option>
            <option value="Spatial">Spatial</option>
            <option value="Quantitative">Quantitative</option>
            <option value="Entity Attribute">Entity Attribute</option>
            <option value="Event Sequence">Event Sequence</option>
            <option value="Explicit Negation">Explicit Negation</option>
          </select>

          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search within statements"
              value={stmtSearch}
              onChange={(e) => setStmtSearch(e.target.value)}
              placeholder="Search within statements..."
              className="rounded-xl bg-slate-900 border border-slate-700 pl-8 pr-3 py-2 text-xs text-ink w-48 sm:w-56"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          {forensicCase.findings.length === 0 ? (
            <button
              type="button"
              onClick={() => runAnalysis(forensicCase.id)}
              disabled={forensicCase.statements.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Run Analysis
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous finding"
                disabled={activeIndex <= 0}
                onClick={() => setSelectedId(filteredFindings[activeIndex - 1]?.id ?? null)}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs text-slate-300 px-2">
                {filteredFindings.length > 0 ? `${activeIndex + 1} / ${filteredFindings.length}` : '0 / 0'}
              </span>
              <button
                type="button"
                aria-label="Next finding"
                disabled={activeIndex < 0 || activeIndex >= filteredFindings.length - 1}
                onClick={() => setSelectedId(filteredFindings[activeIndex + 1]?.id ?? null)}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {!activeFinding ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
          <p className="text-base font-medium text-ink">No comparison findings to display</p>
          <p className="text-xs text-slate-400">
            Run the analysis engine or clear active category/outcome filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Findings Navigator List */}
          <aside className="xl:col-span-3 glass-panel rounded-2xl p-4 space-y-2 max-h-[680px] overflow-y-auto">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Comparison Pairs ({filteredFindings.length})
            </h2>
            {filteredFindings.map((f) => {
              const isSelected = f.id === activeFinding.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedId(f.id)}
                  className={`w-full text-left rounded-xl p-3 border transition-colors space-y-1.5 ${
                    isSelected
                      ? 'bg-primary/20 border-accent/60'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-cyan-300">{f.category}</span>
                    <span className="text-[10px] font-mono text-slate-400">{f.ruleId}</span>
                  </div>
                  <OutcomeBadge outcome={f.outcome} />
                  <div className="text-[11px] text-slate-300 truncate">
                    {f.statementASource} ↔ {f.statementBSource}
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Side-by-Side Workspace */}
          <div className="xl:col-span-9 space-y-5">
            {/* Finding Details Header */}
            <div className="glass-panel rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <OutcomeBadge outcome={activeFinding.outcome} />
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-200 border border-indigo-400/30">
                    {activeFinding.category}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-900 text-slate-300 border border-slate-700">
                    {activeFinding.ruleId}
                  </span>
                  <span className="px-2.5 py-1 rounded-full text-xs bg-slate-900 text-slate-300 border border-slate-700">
                    Claim diff: {activeFinding.severity.replace(/_/g, ' ')}
                  </span>
                </div>
                <ReviewStatusBadge status={activeFinding.reviewStatus} />
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">
                {activeFinding.explanation}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                  <div className="text-slate-400">Normalized Value A</div>
                  <div className="font-mono text-cyan-200 mt-0.5">
                    {activeFinding.normalizedValueA}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                  <div className="text-slate-400">Normalized Value B</div>
                  <div className="font-mono text-cyan-200 mt-0.5">
                    {activeFinding.normalizedValueB}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3">
                  <div className="text-slate-400">Calculable Difference</div>
                  <div className="font-semibold text-ink mt-0.5">
                    {activeFinding.differenceSummary ?? 'N/A'}
                  </div>
                </div>
              </div>

              {activeFinding.uncertaintyIndicators.length > 0 && (
                <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
                  <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    Uncertainty indicators present in source text:{' '}
                    <strong>{activeFinding.uncertaintyIndicators.join(', ')}</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Side-by-Side Statements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <section className="glass-panel rounded-2xl p-5 space-y-3 border-l-4 border-l-primary">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    {activeFinding.statementASource}
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    {activeFinding.statementAId}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
                  <HighlightedStatementText
                    text={
                      stmtMap.get(activeFinding.statementAId)?.text ?? activeFinding.excerptA
                    }
                    startOffset={activeFinding.claimA.startOffset}
                    endOffset={activeFinding.claimA.endOffset}
                    searchQuery={stmtSearch}
                    tone={
                      activeFinding.outcome === 'Compatible' ? 'consistent' : 'conflict'
                    }
                  />
                </div>
                <div className="text-xs text-slate-400">
                  Highlighted excerpt: <span className="text-slate-200">&ldquo;{activeFinding.excerptA}&rdquo;</span>
                </div>
              </section>

              <section className="glass-panel rounded-2xl p-5 space-y-3 border-l-4 border-l-accent">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-ink">
                    {activeFinding.statementBSource}
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    {activeFinding.statementBId}
                  </span>
                </div>
                <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
                  <HighlightedStatementText
                    text={
                      stmtMap.get(activeFinding.statementBId)?.text ?? activeFinding.excerptB
                    }
                    startOffset={activeFinding.claimB.startOffset}
                    endOffset={activeFinding.claimB.endOffset}
                    searchQuery={stmtSearch}
                    tone={
                      activeFinding.outcome === 'Compatible' ? 'consistent' : 'conflict'
                    }
                  />
                </div>
                <div className="text-xs text-slate-400">
                  Highlighted excerpt: <span className="text-slate-200">&ldquo;{activeFinding.excerptB}&rdquo;</span>
                </div>
              </section>
            </div>

            {/* Human Review & Counter-Explanation Mode */}
            <section className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-review" aria-hidden="true" />
                  Human Review &amp; Counter-Explanation Mode
                </h3>
                <span className="text-[11px] text-slate-400">
                  Reviewer verification required before treating any flag as significant
                </span>
              </div>

              {reviewSavedMsg && (
                <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-3 py-2 text-xs text-emerald-200">
                  {reviewSavedMsg}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="counter-exp" className="block text-xs font-medium text-slate-300 mb-1">
                    Plausible Non-Deceptive Counter-Explanation
                  </label>
                  <select
                    id="counter-exp"
                    value={counterExp}
                    onChange={(e) => setCounterExp(e.target.value)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-ink"
                  >
                    <option value="">-- Select counter-explanation (optional) --</option>
                    {COUNTER_EXPLANATIONS.map((ce) => (
                      <option key={ce} value={ce}>
                        {ce}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="reviewer-notes" className="block text-xs font-medium text-slate-300 mb-1">
                    Reviewer Notes
                  </label>
                  <input
                    id="reviewer-notes"
                    type="text"
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    placeholder="Record rationale for human review decision..."
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-ink"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleReviewAction('accepted_for_review')}
                  className="px-3.5 py-2 rounded-xl bg-primary/20 hover:bg-primary/35 text-indigo-200 border border-primary/40 text-xs font-semibold"
                >
                  Accept for Further Review
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAction('explained')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-consistent border border-emerald-400/40 text-xs font-semibold"
                >
                  Mark as Explained
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAction('false_positive')}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/40 text-xs font-semibold"
                >
                  Mark as False Positive
                </button>
                <button
                  type="button"
                  onClick={() => handleReviewAction('unresolved')}
                  className="px-3.5 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-conflict border border-red-400/40 text-xs font-semibold"
                >
                  Mark as Unresolved
                </button>
              </div>

              {forensicCase.reviewHistory.filter((r) => r.findingId === activeFinding.id).length >
                0 && (
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="text-xs font-semibold text-slate-400">
                    Retained Review History for Finding
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {forensicCase.reviewHistory
                      .filter((r) => r.findingId === activeFinding.id)
                      .map((r) => (
                        <li
                          key={r.id}
                          className="rounded-lg bg-slate-900/70 border border-slate-800 px-3 py-2 flex flex-wrap justify-between gap-2"
                        >
                          <span>
                            <strong>{r.reviewerName}</strong> set status to{' '}
                            <code className="text-cyan-300">{r.newStatus}</code>
                            {r.counterExplanation ? ` (${r.counterExplanation})` : ''}
                            {r.notes ? ` — "${r.notes}"` : ''}
                          </span>
                          <span className="text-slate-500">
                            {new Date(r.createdAt).toLocaleString()}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CaseComparePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="glass-panel rounded-2xl p-6 text-sm text-slate-400">
            Loading comparison workspace...
          </div>
        }
      >
        <CaseGuard>{(c) => <CompareWorkspace forensicCase={c} />}</CaseGuard>
      </Suspense>
    </AppShell>
  );
}
