'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ComparisonFinding,
  CounterExplanationType,
  ExtractedClaim,
  FindingReviewStatus,
  ForensicCase,
  PersistenceInfo,
  ReviewDecision,
  SourceType,
  Statement,
  TeamDetails,
} from '@/types/forensic';
import { DEFAULT_TEAM_DETAILS } from '@/lib/constants';
import { buildDemoCaseById, buildDemoCases } from '@/lib/demo-cases';
import {
  loadCasesFromLocalStore,
  loadTeamDetails,
  loadWorkspacePrefs,
  saveCasesToLocalStore,
  saveTeamDetails,
  saveWorkspacePrefs,
  WorkspacePrefs,
} from '@/lib/local-store';
import { computeSha256, detectDuplicateStatement, sanitizeStatementText } from '@/lib/security';

interface WorkspaceContextValue {
  cases: ForensicCase[];
  loading: boolean;
  persistence: PersistenceInfo;
  teamDetails: TeamDetails;
  prefs: WorkspacePrefs;
  refreshHealth: () => Promise<void>;
  getCase: (id: string) => ForensicCase | undefined;
  createCase: (input: {
    name: string;
    description: string;
    incidentDate?: string;
  }) => Promise<ForensicCase>;
  updateCase: (
    id: string,
    patch: Partial<Pick<ForensicCase, 'name' | 'description' | 'incidentDate' | 'status' | 'archived'>>
  ) => Promise<void>;
  deleteCase: (id: string) => Promise<void>;
  loadDemoCase: (demoId?: string) => Promise<ForensicCase>;
  resetAllDemoCases: () => Promise<void>;
  addStatement: (
    caseId: string,
    input: {
      sourceIdentifier: string;
      sourceType: SourceType;
      text: string;
      observationDate?: string;
    }
  ) => Promise<{ ok: boolean; error?: string; statement?: Statement }>;
  updateStatement: (
    caseId: string,
    statementId: string,
    patch: { sourceIdentifier?: string; sourceType?: SourceType; text?: string; observationDate?: string }
  ) => Promise<void>;
  deleteStatement: (caseId: string, statementId: string) => Promise<void>;
  updateClaim: (caseId: string, claimId: string, patch: Partial<ExtractedClaim>) => Promise<void>;
  runAnalysis: (caseId: string, useOptionalAi?: boolean) => Promise<{
    ok: boolean;
    error?: string;
    warnings?: string[];
  }>;
  submitFindingReview: (params: {
    caseId: string;
    findingId: string;
    newStatus: FindingReviewStatus;
    counterExplanation?: CounterExplanationType | null;
    notes: string;
    reviewerName?: string;
  }) => Promise<void>;
  updateTeamDetails: (details: TeamDetails) => Promise<void>;
  updatePrefs: (prefs: WorkspacePrefs) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function CaseWorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [cases, setCases] = useState<ForensicCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamDetails, setTeamDetails] = useState<TeamDetails>(DEFAULT_TEAM_DETAILS);
  const [prefs, setPrefs] = useState<WorkspacePrefs>({
    useOptionalAi: false,
    reviewerName: 'Authorized Reviewer',
  });
  const [persistence, setPersistence] = useState<PersistenceInfo>({
    mode: 'local-demo',
    label: 'Local Demo Mode (Browser IndexedDB / LocalStorage — not cloud-persisted)',
    cloudConfigured: false,
    aiConfigured: false,
  });

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = (await res.json()) as { persistence?: PersistenceInfo };
        if (data.persistence) setPersistence(data.persistence);
      }
    } catch {
      // keep local fallback
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      const [loadedCases, loadedTeam, loadedPrefs] = await Promise.all([
        loadCasesFromLocalStore(),
        loadTeamDetails(),
        loadWorkspacePrefs(),
      ]);
      if (!active) return;
      setCases(loadedCases);
      setTeamDetails(loadedTeam);
      setPrefs(loadedPrefs);
      setLoading(false);
      await refreshHealth();
    })();
    return () => {
      active = false;
    };
  }, [refreshHealth]);

  const persistCases = useCallback(async (next: ForensicCase[]) => {
    setCases(next);
    await saveCasesToLocalStore(next);
  }, []);

  const getCase = useCallback(
    (id: string) => cases.find((c) => c.id === id),
    [cases]
  );

  const createCase = useCallback(
    async (input: { name: string; description: string; incidentDate?: string }) => {
      const now = new Date().toISOString();
      const newCase: ForensicCase = {
        id: `case-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        caseCode: `FICT-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`,
        name: input.name.trim(),
        description: input.description.trim(),
        status: 'Draft',
        incidentDate: input.incidentDate?.trim() || undefined,
        archived: false,
        isDemo: false,
        createdAt: now,
        updatedAt: now,
        statements: [],
        claims: [],
        findings: [],
        reviewHistory: [],
        analysisRuns: [],
        auditLogs: [
          {
            id: `audit-${Date.now()}`,
            caseId: '',
            action: 'CASE_CREATED',
            actor: prefs.reviewerName,
            details: `Created fictional case "${input.name.trim()}".`,
            timestamp: now,
          },
        ],
      };
      newCase.auditLogs[0].caseId = newCase.id;

      // Also notify server API when available
      try {
        await fetch('/api/cases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
      } catch {
        // local mode continues seamlessly
      }

      const next = [newCase, ...cases];
      await persistCases(next);
      return newCase;
    },
    [cases, persistCases, prefs.reviewerName]
  );

  const updateCase = useCallback(
    async (
      id: string,
      patch: Partial<Pick<ForensicCase, 'name' | 'description' | 'incidentDate' | 'status' | 'archived'>>
    ) => {
      const now = new Date().toISOString();
      const next = cases.map((c) =>
        c.id === id
          ? {
              ...c,
              ...patch,
              updatedAt: now,
            }
          : c
      );
      await persistCases(next);
    },
    [cases, persistCases]
  );

  const deleteCase = useCallback(
    async (id: string) => {
      const next = cases.filter((c) => c.id !== id);
      await persistCases(next);
    },
    [cases, persistCases]
  );

  const loadDemoCase = useCallback(
    async (demoId = 'demo-case-1') => {
      const existing = cases.find((c) => c.id === demoId);
      if (existing) return existing;
      const freshDemo =
        (await buildDemoCaseById(demoId)) ?? (await buildDemoCases())[0];
      const next = [freshDemo, ...cases];
      await persistCases(next);
      return freshDemo;
    },
    [cases, persistCases]
  );

  const resetAllDemoCases = useCallback(async () => {
    const freshDemos = await buildDemoCases();
    const customCases = cases.filter((c) => !c.isDemo);
    await persistCases([...freshDemos, ...customCases]);
  }, [cases, persistCases]);

  const addStatement = useCallback(
    async (
      caseId: string,
      input: {
        sourceIdentifier: string;
        sourceType: SourceType;
        text: string;
        observationDate?: string;
      }
    ) => {
      const target = cases.find((c) => c.id === caseId);
      if (!target) return { ok: false, error: 'Case not found.' };

      const cleanText = sanitizeStatementText(input.text);
      if (cleanText.length < 5) {
        return { ok: false, error: 'Statement text must be at least 5 characters.' };
      }

      const dup = detectDuplicateStatement(cleanText, target.statements);
      if (dup) {
        return {
          ok: false,
          error: `Duplicate statement detected: matches "${dup.sourceIdentifier}".`,
        };
      }

      const now = new Date().toISOString();
      const sha256 = await computeSha256(cleanText);
      const statement: Statement = {
        id: `stmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        caseId,
        sourceIdentifier: input.sourceIdentifier.trim(),
        sourceType: input.sourceType,
        text: cleanText,
        observationDate: input.observationDate?.trim() || undefined,
        createdAt: now,
        sha256,
      };

      const next = cases.map((c) => {
        if (c.id !== caseId) return c;
        const nextStatements = [...c.statements, statement];
        return {
          ...c,
          statements: nextStatements,
          status:
            c.status === 'Draft' && nextStatements.length >= 2
              ? ('Ready for Analysis' as const)
              : c.status,
          updatedAt: now,
          auditLogs: [
            {
              id: `audit-${Date.now()}`,
              caseId,
              action: 'STATEMENT_INGESTED',
              actor: prefs.reviewerName,
              details: `Added "${statement.sourceIdentifier}" (SHA-256: ${sha256.slice(0, 12)}...).`,
              timestamp: now,
            },
            ...c.auditLogs,
          ],
        };
      });

      await persistCases(next);
      return { ok: true, statement };
    },
    [cases, persistCases, prefs.reviewerName]
  );

  const updateStatement = useCallback(
    async (
      caseId: string,
      statementId: string,
      patch: {
        sourceIdentifier?: string;
        sourceType?: SourceType;
        text?: string;
        observationDate?: string;
      }
    ) => {
      const now = new Date().toISOString();
      const next = await Promise.all(
        cases.map(async (c) => {
          if (c.id !== caseId) return c;
          const updatedStatements = await Promise.all(
            c.statements.map(async (s) => {
              if (s.id !== statementId) return s;
              const nextText =
                patch.text !== undefined ? sanitizeStatementText(patch.text) : s.text;
              const nextSha =
                patch.text !== undefined ? await computeSha256(nextText) : s.sha256;
              return {
                ...s,
                ...(patch.sourceIdentifier !== undefined
                  ? { sourceIdentifier: patch.sourceIdentifier.trim() }
                  : {}),
                ...(patch.sourceType !== undefined ? { sourceType: patch.sourceType } : {}),
                ...(patch.observationDate !== undefined
                  ? { observationDate: patch.observationDate || undefined }
                  : {}),
                text: nextText,
                sha256: nextSha,
              };
            })
          );
          return {
            ...c,
            statements: updatedStatements,
            claims:
              patch.text !== undefined
                ? c.claims.filter((cl) => cl.statementId !== statementId)
                : c.claims,
            findings:
              patch.text !== undefined
                ? c.findings.filter(
                    (f) => f.statementAId !== statementId && f.statementBId !== statementId
                  )
                : c.findings,
            status: 'Ready for Analysis' as const,
            updatedAt: now,
            auditLogs: [
              {
                id: `audit-${Date.now()}`,
                caseId,
                action: 'STATEMENT_EDITED',
                actor: prefs.reviewerName,
                details: `Edited statement ${statementId}. Re-run analysis to refresh extracted claims and findings.`,
                timestamp: now,
              },
              ...c.auditLogs,
            ],
          };
        })
      );
      await persistCases(next);
    },
    [cases, persistCases, prefs.reviewerName]
  );

  const deleteStatement = useCallback(
    async (caseId: string, statementId: string) => {
      const now = new Date().toISOString();
      const next = cases.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          statements: c.statements.filter((s) => s.id !== statementId),
          claims: c.claims.filter((cl) => cl.statementId !== statementId),
          findings: c.findings.filter(
            (f) => f.statementAId !== statementId && f.statementBId !== statementId
          ),
          updatedAt: now,
        };
      });
      await persistCases(next);
    },
    [cases, persistCases]
  );

  const updateClaim = useCallback(
    async (caseId: string, claimId: string, patch: Partial<ExtractedClaim>) => {
      const now = new Date().toISOString();
      const next = cases.map((c) => {
        if (c.id !== caseId) return c;
        return {
          ...c,
          claims: c.claims.map((cl) =>
            cl.id === claimId
              ? {
                  ...cl,
                  ...patch,
                  extractionMethod: 'Manual reviewer' as const,
                  reviewStatus: 'corrected' as const,
                }
              : cl
          ),
          updatedAt: now,
          auditLogs: [
            {
              id: `audit-${Date.now()}`,
              caseId,
              action: 'CLAIM_CORRECTED',
              actor: prefs.reviewerName,
              details: `Manually updated claim ${claimId}.`,
              timestamp: now,
            },
            ...c.auditLogs,
          ],
        };
      });
      await persistCases(next);
    },
    [cases, persistCases, prefs.reviewerName]
  );

  const runAnalysis = useCallback(
    async (caseId: string, useOptionalAi?: boolean) => {
      const target = cases.find((c) => c.id === caseId);
      if (!target) return { ok: false, error: 'Case not found.' };
      if (target.statements.length === 0) {
        return { ok: false, error: 'Add at least one fictional statement before running analysis.' };
      }

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId,
          statements: target.statements,
          useOptionalAi: useOptionalAi ?? prefs.useOptionalAi,
        }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: err.error || 'Analysis failed.' };
      }

      const data = (await res.json()) as {
        claims: ExtractedClaim[];
        findings: ComparisonFinding[];
        run: ForensicCase['analysisRuns'][number];
        warnings?: string[];
      };

      const now = new Date().toISOString();
      const next = cases.map((c) => {
        if (c.id !== caseId) return c;
        // Preserve prior manual review decisions if finding rule+pair still matches
        const mergedFindings = data.findings.map((f) => {
          const prev = c.findings.find(
            (pf) =>
              pf.ruleId === f.ruleId &&
              pf.statementAId === f.statementAId &&
              pf.statementBId === f.statementBId &&
              pf.normalizedValueA === f.normalizedValueA &&
              pf.normalizedValueB === f.normalizedValueB
          );
          if (!prev) return f;
          return {
            ...f,
            reviewStatus: prev.reviewStatus,
            counterExplanation: prev.counterExplanation,
            reviewerNotes: prev.reviewerNotes,
            reviewedAt: prev.reviewedAt,
            reviewedBy: prev.reviewedBy,
          };
        });

        return {
          ...c,
          status: 'Analysis Completed' as const,
          claims: data.claims,
          findings: mergedFindings,
          analysisRuns: [data.run, ...c.analysisRuns].slice(0, 20),
          updatedAt: now,
          auditLogs: [
            {
              id: `audit-${Date.now()}`,
              caseId,
              action: 'ANALYSIS_EXECUTED',
              actor: prefs.reviewerName,
              details: `Extracted ${data.claims.length} claims and generated ${mergedFindings.length} comparisons (${data.run.potentialInconsistencyCount} potential inconsistencies) in ${data.run.processingTimeMs} ms.`,
              timestamp: now,
            },
            ...c.auditLogs,
          ],
        };
      });

      await persistCases(next);
      return { ok: true, warnings: data.warnings ?? [] };
    },
    [cases, persistCases, prefs.reviewerName, prefs.useOptionalAi]
  );

  const submitFindingReview = useCallback(
    async (params: {
      caseId: string;
      findingId: string;
      newStatus: FindingReviewStatus;
      counterExplanation?: CounterExplanationType | null;
      notes: string;
      reviewerName?: string;
    }) => {
      const reviewer = params.reviewerName?.trim() || prefs.reviewerName;
      const now = new Date().toISOString();

      try {
        await fetch('/api/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            caseId: params.caseId,
            findingId: params.findingId,
            newStatus: params.newStatus,
            counterExplanation: params.counterExplanation ?? null,
            notes: params.notes,
            reviewerName: reviewer,
          }),
        });
      } catch {
        // continue locally
      }

      const next = cases.map((c) => {
        if (c.id !== params.caseId) return c;
        const targetFinding = c.findings.find((f) => f.id === params.findingId);
        const prevStatus = targetFinding?.reviewStatus ?? 'pending_review';

        const decision: ReviewDecision = {
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          caseId: params.caseId,
          findingId: params.findingId,
          previousStatus: prevStatus,
          newStatus: params.newStatus,
          counterExplanation: params.counterExplanation ?? null,
          notes: params.notes,
          reviewerName: reviewer,
          createdAt: now,
        };

        const updatedFindings = c.findings.map((f) =>
          f.id === params.findingId
            ? {
                ...f,
                reviewStatus: params.newStatus,
                counterExplanation: params.counterExplanation ?? null,
                reviewerNotes: params.notes,
                reviewedAt: now,
                reviewedBy: reviewer,
              }
            : f
        );

        const openCount = updatedFindings.filter(
          (f) =>
            (f.outcome === 'Potential inconsistency' ||
              f.outcome === 'Possible inconsistency') &&
            (f.reviewStatus === 'pending_review' ||
              f.reviewStatus === 'accepted_for_review' ||
              f.reviewStatus === 'unresolved')
        ).length;

        const nextStatus =
          updatedFindings.length > 0 && openCount === 0
            ? ('Reviewed' as const)
            : ('Under Human Review' as const);

        return {
          ...c,
          status: nextStatus,
          findings: updatedFindings,
          reviewHistory: [decision, ...c.reviewHistory],
          updatedAt: now,
          auditLogs: [
            {
              id: `audit-${Date.now()}`,
              caseId: params.caseId,
              action: 'FINDING_REVIEWED',
              actor: reviewer,
              details: `Marked finding ${params.findingId} as "${params.newStatus}"${
                params.counterExplanation ? ` (${params.counterExplanation})` : ''
              }.`,
              timestamp: now,
            },
            ...c.auditLogs,
          ],
        };
      });

      await persistCases(next);
    },
    [cases, persistCases, prefs.reviewerName]
  );

  const updateTeamDetails = useCallback(async (details: TeamDetails) => {
    setTeamDetails(details);
    await saveTeamDetails(details);
  }, []);

  const updatePrefs = useCallback(async (nextPrefs: WorkspacePrefs) => {
    setPrefs(nextPrefs);
    await saveWorkspacePrefs(nextPrefs);
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        cases,
        loading,
        persistence,
        teamDetails,
        prefs,
        refreshHealth,
        getCase,
        createCase,
        updateCase,
        deleteCase,
        loadDemoCase,
        resetAllDemoCases,
        addStatement,
        updateStatement,
        deleteStatement,
        updateClaim,
        runAnalysis,
        submitFindingReview,
        updateTeamDetails,
        updatePrefs,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside CaseWorkspaceProvider');
  return ctx;
}
