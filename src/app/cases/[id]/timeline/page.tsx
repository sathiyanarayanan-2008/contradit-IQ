'use client';

import React, { useMemo, useState } from 'react';
import { AlertCircle, Clock, HelpCircle, Play, ZoomIn, ZoomOut } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { formatMinutes24h } from '@/engine/normalizers';
import { ExtractedClaim, ForensicCase } from '@/types/forensic';

interface TimelineEntry {
  id: string;
  eventId: string;
  label: string;
  dateStr: string | null;
  minutes: number | null;
  rangeMinutes?: [number, number];
  isApproximate: boolean;
  statementId: string;
  sourceIdentifier: string;
  excerpt: string;
  hasConflict: boolean;
  claim: ExtractedClaim;
}

function TimelineWorkspace({ forensicCase }: { forensicCase: ForensicCase }) {
  const { runAnalysis } = useWorkspace();
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [zoomLevel, setZoomLevel] = useState<'compact' | 'expanded'>('expanded');
  const [selectedEntry, setSelectedEntry] = useState<TimelineEntry | null>(null);

  const stmtMap = useMemo(
    () => new Map(forensicCase.statements.map((s) => [s.id, s])),
    [forensicCase.statements]
  );

  const conflictClaimIds = useMemo(() => {
    const ids = new Set<string>();
    for (const f of forensicCase.findings) {
      if (f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency') {
        ids.add(f.claimA.id);
        ids.add(f.claimB.id);
      }
    }
    return ids;
  }, [forensicCase.findings]);

  const { placed, unplaced } = useMemo(() => {
    const placedList: TimelineEntry[] = [];
    const unplacedList: TimelineEntry[] = [];

    // Group temporal claims or event occurrences by (statementId + eventId)
    const groups = new Map<string, ExtractedClaim[]>();
    for (const c of forensicCase.claims) {
      if (sourceFilter !== 'ALL' && c.statementId !== sourceFilter) continue;
      const key = `${c.statementId}::${c.eventId}`;
      const list = groups.get(key) ?? [];
      list.push(c);
      groups.set(key, list);
    }

    for (const [, claims] of groups) {
      const timeClaim = claims.find(
        (c) => c.attributeType === 'temporal' && c.predicate === 'occurred_at_time'
      );
      const vagueTimeClaim = claims.find(
        (c) => c.attributeType === 'temporal' && c.predicate === 'occurred_at_vague_time'
      );
      const dateClaim = claims.find(
        (c) => c.attributeType === 'temporal' && c.predicate === 'occurred_on_date'
      );
      const anchor = timeClaim ?? dateClaim ?? vagueTimeClaim ?? claims[0];
      const stmt = stmtMap.get(anchor.statementId);
      const hasConflict = claims.some((c) => conflictClaimIds.has(c.id));

      const minutes = timeClaim?.meta?.minutesFromMidnight ?? null;
      const rangeMinutes =
        timeClaim?.meta?.timeRangeMinutes ?? vagueTimeClaim?.meta?.timeRangeMinutes;
      const dateStr = dateClaim?.meta?.isoDate ?? stmt?.observationDate ?? null;

      const entry: TimelineEntry = {
        id: `${anchor.statementId}-${anchor.eventId}`,
        eventId: anchor.eventId,
        label: `${anchor.subject} (${anchor.meta?.eventAction ?? anchor.predicate})`,
        dateStr,
        minutes,
        rangeMinutes,
        isApproximate: Boolean(anchor.uncertainty.isApproximate || vagueTimeClaim),
        statementId: anchor.statementId,
        sourceIdentifier: stmt?.sourceIdentifier ?? anchor.statementId,
        excerpt: anchor.sourceExcerpt,
        hasConflict,
        claim: anchor,
      };

      if (minutes !== null || dateStr !== null) {
        placedList.push(entry);
      } else {
        unplacedList.push(entry);
      }
    }

    placedList.sort((a, b) => {
      const dA = a.dateStr ?? '9999-99-99';
      const dB = b.dateStr ?? '9999-99-99';
      if (dA !== dB) return dA.localeCompare(dB);
      return (a.minutes ?? 9999) - (b.minutes ?? 9999);
    });

    return { placed: placedList, unplaced: unplacedList };
  }, [forensicCase.claims, stmtMap, conflictClaimIds, sourceFilter]);

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter timeline by source statement"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-ink"
          >
            <option value="ALL">All Statements ({forensicCase.statements.length})</option>
            {forensicCase.statements.map((s) => (
              <option key={s.id} value={s.id}>
                {s.sourceIdentifier}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() =>
              setZoomLevel((z) => (z === 'expanded' ? 'compact' : 'expanded'))
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 hover:border-accent"
          >
            {zoomLevel === 'expanded' ? (
              <>
                <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" /> Compact View
              </>
            ) : (
              <>
                <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" /> Detailed View
              </>
            )}
          </button>
        </div>

        {forensicCase.claims.length === 0 && (
          <button
            type="button"
            onClick={() => runAnalysis(forensicCase.id)}
            disabled={forensicCase.statements.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Run Analysis to Populate Timeline
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <section className="glass-panel rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2">
              <Clock className="h-4 w-4 text-accent" aria-hidden="true" />
              Chronological Event Timeline ({placed.length})
            </h2>

            {placed.length === 0 ? (
              <p className="text-sm text-slate-400 py-6">
                No timestamped or dated events available yet.
              </p>
            ) : (
              <ol className="relative border-l-2 border-indigo-500/35 ml-3 space-y-4 pl-6">
                {placed.map((item) => (
                  <li key={item.id} className="relative">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[31px] top-2 h-3.5 w-3.5 rounded-full border-2 ${
                        item.hasConflict
                          ? 'bg-conflict border-red-200'
                          : item.isApproximate
                            ? 'bg-review border-amber-200'
                            : 'bg-accent border-cyan-100'
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => setSelectedEntry(item)}
                      className={`w-full text-left rounded-xl border transition-colors ${
                        zoomLevel === 'compact' ? 'p-3' : 'p-4'
                      } ${
                        selectedEntry?.id === item.id
                          ? 'bg-primary/20 border-accent'
                          : 'bg-slate-900/70 border-slate-800 hover:border-indigo-400/50'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-cyan-300 font-semibold">
                          {item.dateStr ?? 'Date unspecified'}{' '}
                          {item.minutes !== null
                            ? `• ${item.isApproximate ? '~' : ''}${formatMinutes24h(item.minutes)}`
                            : '• Time unspecified'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {item.isApproximate && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/15 text-review border border-amber-400/30">
                              Approximate Window
                            </span>
                          )}
                          {item.hasConflict && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] bg-red-500/15 text-conflict border border-red-400/30">
                              <AlertCircle className="h-3 w-3" aria-hidden="true" />
                              Inconsistency Indicator
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-sm font-semibold text-ink mt-1 capitalize">
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        Source: {item.sourceIdentifier}
                        {item.rangeMinutes && item.isApproximate
                          ? ` • Window: ${formatMinutes24h(item.rangeMinutes[0])}–${formatMinutes24h(item.rangeMinutes[1])}`
                          : ''}
                      </div>

                      {zoomLevel === 'expanded' && (
                        <p className="text-xs text-slate-300 mt-2 italic">
                          &ldquo;{item.excerpt}&rdquo;
                        </p>
                      )}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* Unknown / Unplaced Events */}
          <section className="glass-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-review" aria-hidden="true" />
              Unplaced / Undated Events ({unplaced.length})
            </h2>
            <p className="text-xs text-slate-400">
              Events lacking explicit timestamps or calendar dates are kept unplaced; timestamps are
              never invented.
            </p>
            {unplaced.length === 0 ? (
              <p className="text-xs text-slate-500">All extracted events have a date or time.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {unplaced.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => setSelectedEntry(u)}
                    className="text-left rounded-xl bg-slate-900/70 border border-slate-800 hover:border-amber-400/40 p-3 text-xs space-y-1"
                  >
                    <div className="font-semibold text-ink capitalize">{u.label}</div>
                    <div className="text-slate-400">{u.sourceIdentifier}</div>
                    <div className="text-slate-300 italic">&ldquo;{u.excerpt}&rdquo;</div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Event Excerpt Inspector */}
        <aside className="lg:col-span-4 glass-panel rounded-2xl p-5 h-fit space-y-3">
          <h2 className="text-sm font-semibold text-ink">Original Excerpt Inspector</h2>
          {!selectedEntry ? (
            <p className="text-xs text-slate-400">
              Click any event on the timeline to inspect its full original statement and extracted
              offsets.
            </p>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <div className="text-slate-400">Source Statement</div>
                <div className="font-semibold text-cyan-300">{selectedEntry.sourceIdentifier}</div>
              </div>
              <div>
                <div className="text-slate-400">Event ID</div>
                <div className="font-mono text-slate-200">{selectedEntry.eventId}</div>
              </div>
              <div>
                <div className="text-slate-400">Extracted Excerpt</div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-3 text-slate-200 mt-1">
                  &ldquo;{selectedEntry.excerpt}&rdquo;
                </div>
              </div>
              <div>
                <div className="text-slate-400">Full Statement Context</div>
                <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 text-slate-300 mt-1 leading-relaxed">
                  {stmtMap.get(selectedEntry.statementId)?.text}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function CaseTimelinePage() {
  return (
    <AppShell>
      <CaseGuard>{(c) => <TimelineWorkspace forensicCase={c} />}</CaseGuard>
    </AppShell>
  );
}
