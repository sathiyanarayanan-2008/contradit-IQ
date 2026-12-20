import { APP_NAME, FORENSIC_DISCLAIMER, NON_VALIDATION_NOTICE } from './constants';
import { ForensicCase } from '@/types/forensic';

export function buildJsonReport(caseData: ForensicCase) {
  return {
    project: APP_NAME,
    disclaimer: FORENSIC_DISCLAIMER,
    nonValidationNotice: NON_VALIDATION_NOTICE,
    generatedAt: new Date().toISOString(),
    case: {
      id: caseData.id,
      caseCode: caseData.caseCode,
      name: caseData.name,
      description: caseData.description,
      status: caseData.status,
      incidentDate: caseData.incidentDate ?? null,
      createdAt: caseData.createdAt,
      updatedAt: caseData.updatedAt,
    },
    statementsAnalyzed: caseData.statements.map((s) => ({
      id: s.id,
      sourceIdentifier: s.sourceIdentifier,
      sourceType: s.sourceType,
      observationDate: s.observationDate ?? null,
      sha256: s.sha256,
      text: s.text,
    })),
    extractedClaims: caseData.claims,
    findings: caseData.findings,
    reviewDecisions: caseData.reviewHistory,
    analysisRuns: caseData.analysisRuns,
    methodology:
      'Deterministic rule-based tokenization, date/time/quantity/location normalization, explicit event matching to avoid unrelated comparisons, and transparent rule-ID flagging. Human review is required for all flagged items.',
    knownLimitations: [
      'Designed exclusively for fictional demonstration cases; not validated forensic software.',
      'Complex nested clauses or idiomatic phrasing outside deterministic patterns may require optional AI extraction or manual claim entry.',
      'Location alias matching applies only to explicitly mapped synonyms.',
      'Approximate time tolerance defaults to +/- 15 minutes and represents a heuristic review window, not a statistical probability.',
    ],
  };
}

function csvEscape(val: unknown): string {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvFindingsReport(caseData: ForensicCase): string {
  const headers = [
    'Project',
    'Case Code',
    'Case Name',
    'Finding ID',
    'Category',
    'Outcome',
    'Severity (Claim Difference)',
    'Rule ID',
    'Statement A Source',
    'Excerpt A',
    'Normalized A',
    'Statement B Source',
    'Excerpt B',
    'Normalized B',
    'Difference Summary',
    'Explanation',
    'Review Status',
    'Counter Explanation',
    'Reviewer Notes',
    'Generated At',
    'Disclaimer',
  ];

  const now = new Date().toISOString();
  const rows = caseData.findings.map((f) =>
    [
      APP_NAME,
      caseData.caseCode,
      caseData.name,
      f.id,
      f.category,
      f.outcome,
      f.severity,
      f.ruleId,
      f.statementASource,
      f.excerptA,
      f.normalizedValueA,
      f.statementBSource,
      f.excerptB,
      f.normalizedValueB,
      f.differenceSummary ?? '',
      f.explanation,
      f.reviewStatus,
      f.counterExplanation ?? '',
      f.reviewerNotes ?? '',
      now,
      FORENSIC_DISCLAIMER,
    ]
      .map(csvEscape)
      .join(',')
  );

  return [headers.map(csvEscape).join(','), ...rows].join('\n');
}
