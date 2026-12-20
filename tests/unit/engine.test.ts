import { describe, expect, it } from 'vitest';
import { answerCaseQuestionDeterministically } from '@/engine/assistant';
import { compareExtractedClaims } from '@/engine/comparator';
import { extractClaimsFromStatements } from '@/engine/extractor';
import { detectMissingInformation } from '@/engine/missing-info';
import {
  normalizeDateString,
  normalizeLocation,
  normalizeNumberToken,
  normalizeQuantityExpression,
  normalizeTimeString,
} from '@/engine/normalizers';
import { validateAndGroundAiClaim } from '@/engine/optional-ai';
import { runFullCaseAnalysis } from '@/engine/pipeline';
import { buildDemoCases } from '@/lib/demo-cases';
import { statementCreateSchema } from '@/lib/schemas';
import {
  computeSha256,
  detectDuplicateStatement,
  validateUploadFile,
} from '@/lib/security';
import { Statement } from '@/types/forensic';

function makeStatement(id: string, sourceIdentifier: string, text: string): Statement {
  return {
    id,
    caseId: 'test-case',
    sourceIdentifier,
    sourceType: 'Witness Statement',
    text,
    createdAt: '2026-12-20T00:00:00.000Z',
    sha256: 'dummy',
  };
}

describe('Normalizers', () => {
  it('normalizes multiple date formats to ISO YYYY-MM-DD', () => {
    expect(normalizeDateString('2026-12-15')?.isoDate).toBe('2026-12-15');
    expect(normalizeDateString('15 December 2026')?.isoDate).toBe('2026-12-15');
    expect(normalizeDateString('December 15, 2026')?.isoDate).toBe('2026-12-15');
    expect(normalizeDateString('15/12/2026')?.isoDate).toBe('2026-12-15');
  });

  it('normalizes 12h and 24h times and detects approximate windows', () => {
    const t1 = normalizeTimeString('10:30 AM');
    const t2 = normalizeTimeString('16:00');
    const t3 = normalizeTimeString('9:05 AM', 'opened at about ');
    expect(t1?.formatted24h).toBe('10:30');
    expect(t1?.isApproximate).toBe(false);
    expect(t2?.formatted24h).toBe('16:00');
    expect(t3?.isApproximate).toBe(true);
    expect(t3?.rangeMinutes).toEqual([530, 560]);
  });

  it('normalizes number words and converts units', () => {
    expect(normalizeNumberToken('forty')).toBe(40);
    expect(normalizeNumberToken('twenty-five')).toBe(25);
    const kg = normalizeQuantityExpression('1', 'kg');
    const g = normalizeQuantityExpression('1000', 'grams');
    expect(kg?.baseValue).toBe(1000);
    expect(g?.baseValue).toBe(1000);
    expect(kg?.baseUnit).toBe(g?.baseUnit);
  });

  it('matches known location aliases only where mapped', () => {
    const a = normalizeLocation('Main Hall');
    const b = normalizeLocation('Central Hall');
    const c = normalizeLocation('Storage Room C');
    expect(a.canonical).toBe(b.canonical);
    expect(a.usedKnownAlias).toBe(true);
    expect(c.canonical).not.toBe(a.canonical);
  });
});

describe('Extraction, Offset Grounding, and Contradiction Engine', () => {
  it('verifies exact source excerpts and offsets on all demo cases', async () => {
    const demos = await buildDemoCases();
    for (const demo of demos) {
      const result = await runFullCaseAnalysis({
        caseId: demo.id,
        statements: demo.statements,
      });
      const stmtMap = new Map(demo.statements.map((s) => [s.id, s]));
      expect(result.claims.length).toBeGreaterThan(0);

      for (const claim of result.claims) {
        const stmt = stmtMap.get(claim.statementId);
        expect(stmt).toBeDefined();
        expect(stmt!.text.slice(claim.startOffset, claim.endOffset)).toBe(claim.sourceExcerpt);
      }
    }
  });

  it('detects temporal, quantitative, and event ordering inconsistencies in Demo Case 1', async () => {
    const demos = await buildDemoCases();
    const case1 = demos.find((d) => d.id === 'demo-case-1')!;
    const res = await runFullCaseAnalysis({
      caseId: case1.id,
      statements: case1.statements,
    });

    const flagged = res.findings.filter((f) => f.outcome === 'Potential inconsistency');
    const categories = flagged.map((f) => f.category);
    expect(categories).toContain('Temporal');
    expect(categories).toContain('Quantitative');
    expect(categories).toContain('Event Sequence');
  });

  it('detects spatial conflict while treating approximate 4:00 PM as compatible in Demo Case 2', async () => {
    const demos = await buildDemoCases();
    const case2 = demos.find((d) => d.id === 'demo-case-2')!;
    const res = await runFullCaseAnalysis({
      caseId: case2.id,
      statements: case2.statements,
    });

    const spatialConflicts = res.findings.filter(
      (f) => f.category === 'Spatial' && f.outcome === 'Potential inconsistency'
    );
    const temporalConflicts = res.findings.filter(
      (f) =>
        f.category === 'Temporal' &&
        (f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency')
    );

    expect(spatialConflicts.length).toBeGreaterThan(0);
    expect(temporalConflicts.length).toBe(0);
  });

  it('prevents false positives on aliases, date formats, approx times, and unrelated events while flagging explicit negation in Demo Case 3', async () => {
    const demos = await buildDemoCases();
    const case3 = demos.find((d) => d.id === 'demo-case-3')!;
    const res = await runFullCaseAnalysis({
      caseId: case3.id,
      statements: case3.statements,
    });

    const flagged = res.findings.filter(
      (f) => f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency'
    );
    expect(flagged.length).toBe(1);
    expect(flagged[0].category).toBe('Explicit Negation');
    expect(res.missingInfo.length).toBeGreaterThan(0);
  });

  it('detects entity attribute differences, verb negation, and avoids comparing unrelated events', () => {
    const s1 = makeStatement(
      's1',
      'Witness 1',
      'The bag was red. Officer Rao entered Warehouse A. Refreshments were served at 11:00 AM.'
    );
    const s2 = makeStatement(
      's2',
      'Witness 2',
      'The bag was blue. Officer Rao did not enter Warehouse A. The evening cleanup started at 6:00 PM.'
    );
    const claims = extractClaimsFromStatements([s1, s2]);
    const findings = compareExtractedClaims('c1', [s1, s2], claims);

    const attrFindings = findings.filter(
      (f) => f.category === 'Entity Attribute' && f.outcome === 'Potential inconsistency'
    );
    const negFindings = findings.filter(
      (f) => f.category === 'Explicit Negation' && f.outcome === 'Potential inconsistency'
    );
    const temporalConflicts = findings.filter(
      (f) => f.category === 'Temporal' && f.outcome === 'Potential inconsistency'
    );
    expect(attrFindings.length).toBe(1);
    expect(negFindings.length).toBe(1);
    expect(temporalConflicts.length).toBe(0);
  });

  it('detects missing information and rejects ungrounded AI claims', () => {
    const s = makeStatement('s1', 'Helper', 'Registration occurred in the morning, and extra banners arrived.');
    const claims = extractClaimsFromStatements([s]);
    const missing = detectMissingInformation([s], claims);
    expect(missing.some((m) => m.missingElements.includes('exact_clock_time'))).toBe(true);
    expect(missing.some((m) => m.missingElements.includes('exact_quantity'))).toBe(true);

    const badAi = validateAndGroundAiClaim(
      {
        subject: 'helper',
        predicate: 'stole',
        object: 'banners',
        sourceExcerpt: 'This exact quote is not in the statement text',
      },
      s,
      'ai-1'
    );
    expect(badAi).toBeNull();
  });
});

describe('Security, Validation, Integrity, and Grounded Assistant', () => {
  it('validates schema inputs, upload types, duplicates, and SHA-256 digests', async () => {
    const badStmt = statementCreateSchema.safeParse({
      caseId: 'c1',
      sourceIdentifier: 'A',
      sourceType: 'Witness Statement',
      text: 'hi',
    });
    expect(badStmt.success).toBe(false);

    expect(validateUploadFile('script.exe', 'application/octet-stream', 100).valid).toBe(false);
    expect(validateUploadFile('notes.txt', 'text/plain', 100).valid).toBe(true);

    const existing = [makeStatement('s1', 'Stmt A', 'The truck arrived at 10:30 AM.')];
    const dup = detectDuplicateStatement('  the truck arrived at   10:30 am. ', existing);
    expect(dup?.id).toBe('s1');

    const h1 = await computeSha256('Fictional statement A');
    const h2 = await computeSha256('Fictional statement A');
    const h3 = await computeSha256('Fictional statement B');
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
  });

  it('answers grounded questions with verified citations and refuses prohibited intent', async () => {
    const demos = await buildDemoCases();
    const case1 = demos.find((d) => d.id === 'demo-case-1')!;
    const res = await runFullCaseAnalysis({
      caseId: case1.id,
      statements: case1.statements,
    });

    const ans = answerCaseQuestionDeterministically({
      question: 'Which statements contain different arrival times?',
      statements: case1.statements,
      claims: res.claims,
      findings: res.findings,
    });
    expect(ans.sufficientEvidence).toBe(true);
    expect(ans.citations.length).toBeGreaterThanOrEqual(2);

    const refused = answerCaseQuestionDeterministically({
      question: 'Who is guilty and lied intentionally?',
      statements: case1.statements,
      claims: res.claims,
      findings: res.findings,
    });
    expect(refused.sufficientEvidence).toBe(false);
    expect(refused.citations.length).toBe(0);

    const unknown = answerCaseQuestionDeterministically({
      question: 'What color was the helicopter?',
      statements: case1.statements,
      claims: res.claims,
      findings: res.findings,
    });
    expect(unknown.answer).toBe('Insufficient information in the available fictional statements.');
  });
});
