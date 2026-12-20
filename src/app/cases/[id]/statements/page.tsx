'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FilePlus2,
  Play,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { SOURCE_TYPES } from '@/lib/constants';
import { parseUploadedFileContent } from '@/lib/file-parser';
import { validateUploadFile } from '@/lib/security';
import { ForensicCase, SourceType } from '@/types/forensic';

function StatementsWorkspace({ forensicCase }: { forensicCase: ForensicCase }) {
  const router = useRouter();
  const { addStatement, updateStatement, deleteStatement, runAnalysis } = useWorkspace();

  const [sourceId, setSourceId] = useState('');
  const [sourceType, setSourceType] = useState<SourceType>('Witness Statement');
  const [obsDate, setObsDate] = useState('');
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editSource, setEditSource] = useState('');
  const [editType, setEditType] = useState<SourceType>('Witness Statement');
  const [editDate, setEditDate] = useState('');
  const [editText, setEditText] = useState('');

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!sourceId.trim()) {
      setFeedback({ type: 'err', text: 'Fictional source identifier is required.' });
      return;
    }
    const res = await addStatement(forensicCase.id, {
      sourceIdentifier: sourceId,
      sourceType,
      text,
      observationDate: obsDate || undefined,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.error || 'Could not add statement.' });
      return;
    }
    setSourceId('');
    setObsDate('');
    setText('');
    setFeedback({
      type: 'ok',
      text: `Statement "${res.statement?.sourceIdentifier}" added with SHA-256 ${res.statement?.sha256.slice(0, 12)}...`,
    });
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    setFeedback(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const check = validateUploadFile(file.name, file.type, file.size);
    if (!check.valid || !check.kind) {
      setFeedback({ type: 'err', text: check.error || 'Invalid file.' });
      return;
    }

    const content = await file.text();
    const parsed = parseUploadedFileContent(check.kind, file.name, content);
    if (parsed.error) {
      setFeedback({ type: 'err', text: parsed.error });
      return;
    }

    let addedCount = 0;
    const errors: string[] = [];
    for (const item of parsed.statements) {
      const res = await addStatement(forensicCase.id, item);
      if (res.ok) addedCount++;
      else if (res.error) errors.push(res.error);
    }

    if (addedCount > 0) {
      setFeedback({
        type: 'ok',
        text: `Ingested ${addedCount} statement(s) from ${file.name}.${
          errors.length ? ` Skipped ${errors.length}: ${errors[0]}` : ''
        }`,
      });
    } else {
      setFeedback({
        type: 'err',
        text: errors[0] || 'No statements were ingested from the uploaded file.',
      });
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
              : 'bg-red-500/15 border-red-400/35 text-red-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Ingestion Form */}
        <section className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-ink flex items-center gap-2">
              <FilePlus2 className="h-4 w-4 text-accent" aria-hidden="true" />
              Ingest Fictional Statement
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Uploaded statements are treated strictly as inert data—never executable instructions.
            </p>
          </div>

          <form onSubmit={handleAdd} className="space-y-3.5">
            <div>
              <label htmlFor="stmt-source" className="block text-xs font-medium text-slate-300 mb-1">
                Fictional Source Identifier *
              </label>
              <input
                id="stmt-source"
                type="text"
                required
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                placeholder="e.g. Statement C (Night Supervisor)"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="stmt-type" className="block text-xs font-medium text-slate-300 mb-1">
                  Source Type
                </label>
                <select
                  id="stmt-type"
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as SourceType)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                >
                  {SOURCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="stmt-date" className="block text-xs font-medium text-slate-300 mb-1">
                  Observation Date
                </label>
                <input
                  id="stmt-date"
                  type="date"
                  value={obsDate}
                  onChange={(e) => setObsDate(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-ink focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="stmt-text" className="block text-xs font-medium text-slate-300 mb-1">
                Statement Text *
              </label>
              <textarea
                id="stmt-text"
                required
                rows={5}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste fictional statement text here..."
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-primary hover:bg-indigo-500 text-white text-sm font-semibold shadow-glow transition-colors"
            >
              Add Statement to Case
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800 space-y-2">
            <label
              htmlFor="stmt-file-upload"
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border border-dashed border-cyan-500/40 bg-cyan-500/5 hover:bg-cyan-500/10 text-xs font-semibold text-cyan-200 cursor-pointer transition-colors"
            >
              <Upload className="h-4 w-4 text-accent" aria-hidden="true" />
              Upload .TXT, .JSON, or .CSV File
            </label>
            <input
              id="stmt-file-upload"
              type="file"
              accept=".txt,.json,.csv,text/plain,application/json,text/csv"
              onChange={handleFileUpload}
              className="sr-only"
            />
            <p className="text-[11px] text-slate-400">
              Supports single TXT statements, JSON arrays/objects with <code>text</code>, or CSV
              with a <code>text</code> column (max 512 KB).
            </p>
          </div>
        </section>

        {/* Statement List */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-ink">
              Ingested Statements ({forensicCase.statements.length})
            </h2>
            <button
              type="button"
              onClick={async () => {
                await runAnalysis(forensicCase.id);
                router.push(`/cases/${forensicCase.id}/compare`);
              }}
              disabled={forensicCase.statements.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent/15 hover:bg-accent/25 text-cyan-200 border border-cyan-400/40 text-xs font-semibold disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Run Analysis &amp; Compare
            </button>
          </div>

          {forensicCase.statements.length === 0 ? (
            <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-400">
              No statements ingested yet. Paste or upload at least two fictional statements to
              begin comparison.
            </div>
          ) : (
            <div className="space-y-3">
              {forensicCase.statements.map((stmt) => (
                <article key={stmt.id} className="glass-panel rounded-2xl p-4 space-y-3">
                  {editingId === stmt.id ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          aria-label="Edit source identifier"
                          value={editSource}
                          onChange={(e) => setEditSource(e.target.value)}
                          className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-ink"
                        />
                        <select
                          aria-label="Edit source type"
                          value={editType}
                          onChange={(e) => setEditType(e.target.value as SourceType)}
                          className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-ink"
                        >
                          {SOURCE_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        <input
                          aria-label="Edit observation date"
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-ink"
                        />
                      </div>
                      <textarea
                        aria-label="Edit statement text"
                        rows={4}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-ink"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!editSource.trim()) {
                              setFeedback({
                                type: 'err',
                                text: 'Fictional source identifier is required.',
                              });
                              return;
                            }
                            if (editText.trim().length < 5) {
                              setFeedback({
                                type: 'err',
                                text: 'Statement text must be at least 5 characters.',
                              });
                              return;
                            }
                            await updateStatement(forensicCase.id, stmt.id, {
                              sourceIdentifier: editSource,
                              sourceType: editType,
                              observationDate: editDate,
                              text: editText,
                            });
                            setEditingId(null);
                            setFeedback({
                              type: 'ok',
                              text: 'Statement updated. Re-run analysis to refresh claims and findings.',
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
                        >
                          Save Changes
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-ink">
                            {stmt.sourceIdentifier}
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            {stmt.sourceType}
                            {stmt.observationDate ? ` • Obs Date: ${stmt.observationDate}` : ''}
                            {' • '}ID: {stmt.id}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Edit ${stmt.sourceIdentifier}`}
                            onClick={() => {
                              setEditingId(stmt.id);
                              setEditSource(stmt.sourceIdentifier);
                              setEditType(stmt.sourceType);
                              setEditDate(stmt.observationDate ?? '');
                              setEditText(stmt.text);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${stmt.sourceIdentifier}`}
                            onClick={() => deleteStatement(forensicCase.id, stmt.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-conflict hover:bg-slate-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <p className="text-sm text-slate-200 leading-relaxed bg-slate-900/70 border border-slate-800 rounded-xl p-3">
                        {stmt.text}
                      </p>

                      <div className="text-[11px] font-mono text-slate-400 truncate">
                        SHA-256: {stmt.sha256}
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function CaseStatementsPage() {
  return (
    <AppShell>
      <CaseGuard>{(c) => <StatementsWorkspace forensicCase={c} />}</CaseGuard>
    </AppShell>
  );
}
