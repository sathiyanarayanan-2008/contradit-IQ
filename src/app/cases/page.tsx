'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Archive,
  ArchiveRestore,
  Calendar,
  Edit3,
  FileText,
  FolderPlus,
  Play,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { CASE_STATUSES } from '@/lib/constants';
import { CaseStatus } from '@/types/forensic';

export default function CasesPage() {
  const router = useRouter();
  const {
    cases,
    loading,
    createCase,
    updateCase,
    deleteCase,
    loadDemoCase,
  } = useWorkspace();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showArchived, setShowArchived] = useState(false);

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDate, setNewDate] = useState('');
  const [createError, setCreateError] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editStatus, setEditStatus] = useState<CaseStatus>('Draft');

  const filteredCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (!showArchived && c.archived) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.caseCode.toLowerCase().includes(q)
      );
    });
  }, [cases, query, statusFilter, showArchived]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreateError('');
    if (newName.trim().length < 2) {
      setCreateError('Case name must be at least 2 characters.');
      return;
    }
    const created = await createCase({
      name: newName,
      description: newDesc,
      incidentDate: newDate || undefined,
    });
    setNewName('');
    setNewDesc('');
    setNewDate('');
    setCreating(false);
    router.push(`/cases/${created.id}/statements`);
  }

  function startEdit(c: (typeof cases)[number]) {
    setEditingId(c.id);
    setEditName(c.name);
    setEditDesc(c.description);
    setEditDate(c.incidentDate ?? '');
    setEditStatus(c.status);
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId || editName.trim().length < 2) return;
    await updateCase(editingId, {
      name: editName.trim(),
      description: editDesc.trim(),
      incidentDate: editDate.trim() || undefined,
      status: editStatus,
    });
    setEditingId(null);
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-ink">Fictional Case Management</h1>
            <p className="text-sm text-slate-300 mt-1">
              Create, organize, search, and manage fictional demonstration cases before running
              statement ingestion and contradiction analysis.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={async () => {
                const demo = await loadDemoCase('demo-case-1');
                router.push(`/cases/${demo.id}`);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surfaceElevated hover:bg-slate-800 border border-cyan-500/35 text-cyan-200 text-sm font-semibold transition-colors"
            >
              <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
              Load Demo Case
            </button>
            <button
              type="button"
              onClick={() => setCreating((v) => !v)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-indigo-500 text-white text-sm font-semibold shadow-glow transition-colors"
            >
              <FolderPlus className="h-4 w-4" aria-hidden="true" />
              New Fictional Case
            </button>
          </div>
        </div>

        {/* Create Case Form */}
        {creating && (
          <form
            onSubmit={handleCreate}
            className="glass-panel rounded-2xl p-6 space-y-4 border border-primary/40"
          >
            <h2 className="text-base font-semibold text-ink">Create Fictional Case</h2>
            {createError && (
              <p className="text-xs text-conflict bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {createError}
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="new-case-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Fictional Case Name *
                </label>
                <input
                  id="new-case-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Harbor Gate Shift Discrepancy"
                  className="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="new-case-date" className="block text-xs font-medium text-slate-300 mb-1">
                  Fictional Incident Date (optional)
                </label>
                <input
                  id="new-case-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  className="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label htmlFor="new-case-desc" className="block text-xs font-medium text-slate-300 mb-1">
                Case Description
              </label>
              <textarea
                id="new-case-desc"
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Describe the fictional scenario and what reports will be compared..."
                className="w-full rounded-xl bg-slate-900/90 border border-slate-700 px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-primary hover:bg-indigo-500 text-white text-sm font-semibold"
              >
                Create Case
              </button>
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Search and Filter Bar */}
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search fictional cases"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by case code, title, or description..."
              className="w-full rounded-xl bg-slate-900/80 border border-slate-700 pl-10 pr-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by case status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl bg-slate-900/80 border border-slate-700 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            {CASE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none px-2">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-primary focus:ring-accent"
            />
            Show archived
          </label>
        </div>

        {/* Cases List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 rounded-2xl bg-slate-800/60" />
            ))}
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center space-y-3">
            <p className="text-base font-medium text-ink">No matching fictional cases</p>
            <p className="text-sm text-slate-400">
              Create a new fictional case or load one of the demonstration datasets.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCases.map((c) => {
              const potentialCount = c.findings.filter(
                (f) =>
                  f.outcome === 'Potential inconsistency' ||
                  f.outcome === 'Possible inconsistency'
              ).length;

              return (
                <article
                  key={c.id}
                  className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-indigo-400/40 transition-colors"
                >
                  {editingId === c.id ? (
                    <form onSubmit={saveEdit} className="space-y-3">
                      <input
                        aria-label="Edit case name"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-sm text-ink"
                      />
                      <textarea
                        aria-label="Edit case description"
                        rows={2}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-xs text-ink"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          aria-label="Edit incident date"
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-ink"
                        />
                        <select
                          aria-label="Edit case status"
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value as CaseStatus)}
                          className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-ink"
                        >
                          {CASE_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-mono text-cyan-300">{c.caseCode}</span>
                          <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-200 border border-indigo-400/30 font-medium">
                            {c.status}
                          </span>
                        </div>

                        <Link
                          href={`/cases/${c.id}`}
                          className="block text-base font-semibold text-ink hover:text-accent transition-colors"
                        >
                          {c.name}
                        </Link>

                        <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                          {c.description || 'No description provided.'}
                        </p>
                      </div>

                      <div className="space-y-3 pt-2 border-t border-slate-800/80">
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <FileText className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                            {c.statements.length} statements
                          </span>
                          {c.incidentDate && (
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                              {c.incidentDate}
                            </span>
                          )}
                          {potentialCount > 0 && (
                            <span className="text-conflict font-medium">
                              {potentialCount} flagged
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/cases/${c.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/20 hover:bg-primary/35 text-indigo-200 border border-primary/40 text-xs font-semibold transition-colors"
                          >
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            Open Workspace
                          </Link>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(c)}
                              aria-label={`Edit ${c.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateCase(c.id, { archived: !c.archived })}
                              aria-label={c.archived ? `Restore ${c.name}` : `Archive ${c.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-amber-300 hover:bg-slate-800"
                            >
                              {c.archived ? (
                                <ArchiveRestore className="h-4 w-4" />
                              ) : (
                                <Archive className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCase(c.id)}
                              aria-label={`Delete ${c.name}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-conflict hover:bg-slate-800"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
