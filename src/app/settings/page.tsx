'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2, Database, RotateCcw, Save, Sparkles, Users } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { TeamDetails } from '@/types/forensic';

export default function SettingsPage() {
  const {
    teamDetails,
    updateTeamDetails,
    prefs,
    updatePrefs,
    persistence,
    resetAllDemoCases,
  } = useWorkspace();

  const [form, setForm] = useState<TeamDetails>(teamDetails);
  const [membersText, setMembersText] = useState(teamDetails.members.join(', '));
  const [reviewerName, setReviewerName] = useState(prefs.reviewerName);
  const [useOptionalAi, setUseOptionalAi] = useState(prefs.useOptionalAi);
  const [savedBanner, setSavedBanner] = useState('');

  useEffect(() => {
    setForm(teamDetails);
    setMembersText(teamDetails.members.join(', '));
  }, [teamDetails]);

  useEffect(() => {
    setReviewerName(prefs.reviewerName);
    setUseOptionalAi(prefs.useOptionalAi);
  }, [prefs]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const members = membersText
      .split(',')
      .map((m) => m.trim())
      .filter(Boolean);
    await updateTeamDetails({ ...form, members });
    await updatePrefs({
      reviewerName: reviewerName.trim() || 'Authorized Reviewer',
      useOptionalAi,
    });
    setSavedBanner('Settings saved to local workspace storage.');
    setTimeout(() => setSavedBanner(''), 3500);
  }

  return (
    <AppShell>
      <div className="max-w-4xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">Workspace & Team Settings</h1>
          <p className="text-sm text-slate-300 mt-1">
            Configure reviewer preferences, optional server-side AI extraction, and editable
            hackathon team registration details.
          </p>
        </div>

        {savedBanner && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-4 py-3 text-sm text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-consistent" aria-hidden="true" />
            {savedBanner}
          </div>
        )}

        {/* Persistence & Optional AI Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-card rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Database className="h-4 w-4 text-accent" aria-hidden="true" />
              Persistence Mode
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{persistence.label}</p>
            <p className="text-[11px] text-slate-400">
              {persistence.cloudConfigured
                ? 'Supabase URL and key detected on the server.'
                : 'No Supabase credentials detected. All case data stays in your browser IndexedDB/LocalStorage.'}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              Optional Gemini Integration
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Server key status:{' '}
              <span className="font-semibold text-cyan-300">
                {persistence.aiConfigured ? 'Configured on server' : 'Not configured (Deterministic-only mode)'}
              </span>
            </p>
            <p className="text-[11px] text-slate-400">
              Core fact extraction, contradiction detection, and evidence-grounded Q&amp;A operate
              deterministically without any paid AI API.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="glass-panel rounded-2xl p-6 space-y-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-ink">Analysis & Reviewer Preferences</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reviewer-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Default Reviewer Name
                </label>
                <input
                  id="reviewer-name"
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useOptionalAi}
                    onChange={(e) => setUseOptionalAi(e.target.checked)}
                    className="rounded border-slate-600 bg-slate-900 text-primary focus:ring-accent"
                  />
                  Enable optional server-side Gemini extraction when available
                </label>
              </div>
            </div>
          </div>

          <hr className="border-slate-800" />

          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-accent" aria-hidden="true" />
              <h2 className="text-base font-semibold text-ink">
                Editable Hackathon & Team Registration Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="team-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Team Name
                </label>
                <input
                  id="team-name"
                  value={form.teamName}
                  onChange={(e) => setForm({ ...form, teamName: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="team-leader" className="block text-xs font-medium text-slate-300 mb-1">
                  Team Leader
                </label>
                <input
                  id="team-leader"
                  value={form.teamLeader}
                  onChange={(e) => setForm({ ...form, teamLeader: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="team-inst" className="block text-xs font-medium text-slate-300 mb-1">
                  Institution
                </label>
                <input
                  id="team-inst"
                  value={form.institution}
                  onChange={(e) => setForm({ ...form, institution: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="team-dept" className="block text-xs font-medium text-slate-300 mb-1">
                  Department & Year
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    id="team-dept"
                    aria-label="Department"
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-ink"
                  />
                  <input
                    aria-label="Year"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-ink"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="team-members" className="block text-xs font-medium text-slate-300 mb-1">
                  Team Members (comma-separated)
                </label>
                <input
                  id="team-members"
                  value={membersText}
                  onChange={(e) => setMembersText(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="hack-name" className="block text-xs font-medium text-slate-300 mb-1">
                  Hackathon & Problem ID
                </label>
                <input
                  id="hack-name"
                  value={form.hackathonName}
                  onChange={(e) => setForm({ ...form, hackathonName: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label htmlFor="target-sub" className="block text-xs font-medium text-slate-300 mb-1">
                  Target Submission
                </label>
                <input
                  id="target-sub"
                  value={form.targetSubmission}
                  onChange={(e) => setForm({ ...form, targetSubmission: e.target.value })}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3.5 py-2 text-sm text-ink"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary hover:bg-indigo-500 text-white text-sm font-semibold shadow-glow"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Settings
            </button>

            <button
              type="button"
              onClick={async () => {
                await resetAllDemoCases();
                setSavedBanner('Demo cases reset to clean unanalyzed state.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reset Demo Cases
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
