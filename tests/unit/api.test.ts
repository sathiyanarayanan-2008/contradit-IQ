import { describe, expect, it } from 'vitest';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as getCases, POST as createCase } from '@/app/api/cases/route';
import { POST as postAnalyze } from '@/app/api/analyze/route';
import { POST as postExtract } from '@/app/api/extract/route';
import { POST as postCompare } from '@/app/api/compare/route';
import { POST as postAssistant } from '@/app/api/assistant/route';
import { POST as postReview } from '@/app/api/review/route';
import { POST as postReports } from '@/app/api/reports/route';
import { buildDemoCases } from '@/lib/demo-cases';

describe('API Route Handlers Integration', () => {
  it('GET /api/health reports local-demo mode when cloud credentials are absent', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe('ok');
    expect(body.persistence.mode).toBe('local-demo');
    expect(body.persistence.cloudConfigured).toBe(false);
  });

  it('GET and POST /api/cases handle case listing, creation, and Zod 400 validation', async () => {
    const listRes = await getCases();
    expect(listRes.status).toBe(200);
    const listData = await listRes.json();
    expect(Array.isArray(listData.cases)).toBe(true);
    expect(listData.cases.length).toBeGreaterThanOrEqual(3);

    const badRes = await createCase(
      new Request('http://localhost/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'A' }),
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await createCase(
      new Request('http://localhost/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Fictional Audit Case',
          description: 'Created during integration test',
          incidentDate: '2026-12-18',
        }),
      })
    );
    expect(okRes.status).toBe(201);
    const okBody = await okRes.json();
    expect(okBody.case.name).toBe('Fictional Audit Case');
    expect(okBody.case.status).toBe('Draft');
  });

  it('POST /api/extract, /api/compare, /api/analyze, /api/review, /api/assistant, and /api/reports work end-to-end', async () => {
    const demos = await buildDemoCases();
    const case1 = demos[0];

    // Extract (even when useOptionalAi=true without key, safely falls back!)
    const extRes = await postExtract(
      new Request('http://localhost/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statements: case1.statements, useOptionalAi: true }),
      })
    );
    expect(extRes.status).toBe(200);
    const extBody = await extRes.json();
    expect(extBody.claims.length).toBeGreaterThan(0);
    expect(extBody.usedOptionalAi).toBe(false);

    // Compare
    const cmpRes = await postCompare(
      new Request('http://localhost/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: case1.id,
          statements: case1.statements,
          claims: extBody.claims,
        }),
      })
    );
    expect(cmpRes.status).toBe(200);
    const cmpBody = await cmpRes.json();
    expect(cmpBody.findings.length).toBeGreaterThan(0);

    // Analyze
    const anRes = await postAnalyze(
      new Request('http://localhost/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: case1.id,
          statements: case1.statements,
          useOptionalAi: false,
        }),
      })
    );
    expect(anRes.status).toBe(200);
    const anBody = await anRes.json();
    expect(anBody.run.potentialInconsistencyCount).toBe(3);

    // Review
    const revRes = await postReview(
      new Request('http://localhost/api/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: case1.id,
          findingId: anBody.findings[0].id,
          newStatus: 'explained',
          counterExplanation: 'Different observation times',
          notes: 'Verified by integration test',
          reviewerName: 'QA Auditor',
        }),
      })
    );
    expect(revRes.status).toBe(200);
    const revBody = await revRes.json();
    expect(revBody.decision.newStatus).toBe('explained');

    // Assistant
    const astRes = await postAssistant(
      new Request('http://localhost/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: case1.id,
          question: 'Which statements contain different arrival times?',
          caseData: {
            id: case1.id,
            name: case1.name,
            statements: case1.statements,
            claims: anBody.claims,
            findings: anBody.findings,
          },
        }),
      })
    );
    expect(astRes.status).toBe(200);
    const astBody = await astRes.json();
    expect(astBody.sufficientEvidence).toBe(true);
    expect(astBody.citations.length).toBeGreaterThanOrEqual(2);

    // Reports JSON & CSV
    const fullCase = {
      ...case1,
      claims: anBody.claims,
      findings: anBody.findings,
      reviewHistory: [revBody.decision],
      analysisRuns: [anBody.run],
    };

    const jsonRepRes = await postReports(
      new Request('http://localhost/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format: 'json', caseData: fullCase }),
      })
    );
    expect(jsonRepRes.status).toBe(200);
    expect(jsonRepRes.headers.get('content-type')).toContain('application/json');

    const csvRepRes = await postReports(
      new Request('http://localhost/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ format: 'csv', caseData: fullCase }),
      })
    );
    expect(csvRepRes.status).toBe(200);
    expect(csvRepRes.headers.get('content-type')).toContain('text/csv');
    const csvText = await csvRepRes.text();
    expect(csvText).toContain('Finding ID');
    expect(csvText).toContain('Potential inconsistency');
  });
});
