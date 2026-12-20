'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  FolderKanban,
  Play,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/CaseWorkspaceContext';

const STATUS_COLORS: Record<string, string> = {
  pending_review: '#FBBF24',
  accepted_for_review: '#6366F1',
  explained: '#34D399',
  false_positive: '#22D3EE',
  unresolved: '#F87171',
};

export default function DashboardPage() {
  const { cases, loading, runAnalysis } = useWorkspace();
  const [runningAll, setRunningAll] = useState(false);

  const metrics = useMemo(() => {
    const activeCases = cases.filter((c) => !c.archived);
    const totalStatements = activeCases.reduce((sum, c) => sum + c.statements.length, 0);
    const totalClaims = activeCases.reduce((sum, c) => sum + c.claims.length, 0);
    const allFindings = activeCases.flatMap((c) => c.findings);
    const allRuns = activeCases.flatMap((c) => c.analysisRuns);

    const potentialOrPossible = allFindings.filter(
      (f) => f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency'
    );
    const reviewed = allFindings.filter(
      (f) => f.reviewStatus === 'explained' || f.reviewStatus === 'false_positive'
    );
    const unresolved = potentialOrPossible.filter(
      (f) =>
        f.reviewStatus === 'pending_review' ||
        f.reviewStatus === 'accepted_for_review' ||
        f.reviewStatus === 'unresolved'
    );
    const insufficient = allFindings.filter((f) => f.outcome === 'Insufficient information');

    const avgProcessingMs =
      allRuns.length > 0
        ? Math.round(
            (allRuns.reduce((s, r) => s + r.processingTimeMs, 0) / allRuns.length) * 100
          ) / 100
        : 0;

    const coveredStatements = activeCases.reduce((count, c) => {
      const coveredIds = new Set(c.claims.map((cl) => cl.statementId));
      return count + c.statements.filter((s) => coveredIds.has(s.id)).length;
    }, 0);
    const coveragePct =
      totalStatements > 0 ? Math.round((coveredStatements / totalStatements) * 100) : 0;

    const categoryCounts = [
      'Temporal',
      'Spatial',
      'Quantitative',
      'Entity Attribute',
      'Event Sequence',
      'Explicit Negation',
    ].map((cat) => ({
      category: cat,
      count: potentialOrPossible.filter((f) => f.category === cat).length,
    }));

    const reviewCounts = [
      { key: 'pending_review', label: 'Pending' },
      { key: 'accepted_for_review', label: 'In Review' },
      { key: 'explained', label: 'Explained' },
      { key: 'false_positive', label: 'False Positive' },
      { key: 'unresolved', label: 'Unresolved' },
    ]
      .map((item) => ({
        name: item.label,
        key: item.key,
        value: allFindings.filter((f) => f.reviewStatus === item.key).length,
      }))
      .filter((d) => d.value > 0);

    const perStatement = activeCases.flatMap((c) =>
      c.statements.map((s) => ({
        name: s.sourceIdentifier.slice(0, 22),
        findings: c.findings.filter(
          (f) =>
            (f.statementAId === s.id || f.statementBId === s.id) &&
            (f.outcome === 'Potential inconsistency' ||
              f.outcome === 'Possible inconsistency')
        ).length,
      }))
    );

    const runTimings = allRuns.slice(0, 8).map((r, i) => ({
      run: `Run ${i + 1}`,
      ms: r.processingTimeMs,
    }));

    return {
      caseCount: activeCases.length,
      totalStatements,
      totalClaims,
      potentialCount: potentialOrPossible.length,
      reviewedCount: reviewed.length,
      unresolvedCount: unresolved.length,
      insufficientCount: insufficient.length,
      avgProcessingMs,
      coveragePct,
      categoryCounts,
      reviewCounts,
      perStatement,
      runTimings,
    };
  }, [cases]);

  async function handleAnalyzeAll() {
    setRunningAll(true);
    try {
      for (const c of cases) {
        if (!c.archived && c.statements.length > 0) {
          await runAnalysis(c.id);
        }
      }
    } finally {
      setRunningAll(false);
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink">Forensic Analytics Overview</h1>
            <p className="text-sm text-slate-300 mt-1">
              Live metrics computed directly from actual extracted claims, comparison findings, and
              human review decisions.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleAnalyzeAll}
              disabled={runningAll || loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-indigo-500 text-white text-sm font-semibold shadow-glow disabled:opacity-50 transition-colors"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {runningAll ? 'Analyzing Cases...' : 'Run Engine on All Cases'}
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Active Fictional Cases</span>
              <FolderKanban className="h-4 w-4 text-accent" aria-hidden="true" />
            </div>
            <div className="text-3xl font-bold text-ink mt-2">{metrics.caseCount}</div>
            <div className="text-xs text-slate-400 mt-1">
              {metrics.totalStatements} statements ingested
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Extracted Claims</span>
              <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
            </div>
            <div className="text-3xl font-bold text-ink mt-2">{metrics.totalClaims}</div>
            <div className="text-xs text-slate-400 mt-1">
              Extraction coverage: {metrics.coveragePct}% of statements
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Flagged Inconsistencies</span>
              <AlertCircle className="h-4 w-4 text-conflict" aria-hidden="true" />
            </div>
            <div className="text-3xl font-bold text-conflict mt-2">{metrics.potentialCount}</div>
            <div className="text-xs text-slate-400 mt-1">
              {metrics.unresolvedCount} awaiting review • {metrics.insufficientCount} insufficient info
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
              <span>Avg Analysis Runtime</span>
              <Clock className="h-4 w-4 text-consistent" aria-hidden="true" />
            </div>
            <div className="text-3xl font-bold text-ink mt-2">
              {metrics.avgProcessingMs} <span className="text-base font-normal text-slate-400">ms</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              {metrics.reviewedCount} findings reviewed by human
            </div>
          </div>
        </div>

        {/* Empty-Run Callout */}
        {metrics.totalClaims === 0 && (
          <div className="glass-panel rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 border border-cyan-500/30">
            <div className="flex items-start gap-3">
              <Activity className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  No analysis runs recorded yet
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  Demo findings are never pre-populated. Click &ldquo;Run Engine on All Cases&rdquo;
                  above or open any case to generate real extraction and comparison metrics.
                </p>
              </div>
            </div>
            <Link
              href="/cases"
              className="px-4 py-2 rounded-xl bg-surfaceElevated border border-slate-700 text-xs font-semibold text-cyan-300 hover:border-accent"
            >
              Browse Cases
            </Link>
          </div>
        )}

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-ink mb-4">
              Potential / Possible Inconsistencies by Category
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.categoryCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="count" fill="#6366F1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-ink mb-4">
              Human Review Status Distribution
            </h2>
            {metrics.reviewCounts.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-sm text-slate-400">
                <CheckCircle2 className="h-8 w-8 text-slate-600 mb-2" aria-hidden="true" />
                Run analysis to populate review status distribution.
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={metrics.reviewCounts}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={82}
                      label
                    >
                      {metrics.reviewCounts.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={STATUS_COLORS[entry.key] ?? '#6366F1'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '10px',
                        color: '#f8fafc',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-ink mb-4">
              Flagged Findings per Statement
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.perStatement}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={10} />
                  <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #334155',
                      borderRadius: '10px',
                      color: '#f8fafc',
                    }}
                  />
                  <Bar dataKey="findings" fill="#22D3EE" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h2 className="text-sm font-semibold text-ink mb-4">
              Analysis Run Performance (ms)
            </h2>
            {metrics.runTimings.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-400">
                No analysis timing runs recorded yet.
              </div>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={metrics.runTimings}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="run" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '10px',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar dataKey="ms" fill="#34D399" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
