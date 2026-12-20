import { ENGINE_VERSION } from '@/lib/constants';
import {
  AnalysisRun,
  ComparisonFinding,
  ExtractedClaim,
  MissingInfoItem,
  Statement,
} from '@/types/forensic';
import { compareExtractedClaims } from './comparator';
import { extractClaimsFromStatements } from './extractor';
import { detectMissingInformation } from './missing-info';
import { runOptionalGeminiExtraction } from './optional-ai';

export interface CaseAnalysisResult {
  claims: ExtractedClaim[];
  findings: ComparisonFinding[];
  missingInfo: MissingInfoItem[];
  run: AnalysisRun;
  warnings: string[];
}

export async function runFullCaseAnalysis(params: {
  caseId: string;
  statements: Statement[];
  useOptionalAi?: boolean;
}): Promise<CaseAnalysisResult> {
  const startedAt = new Date();
  const t0 = performance.now();
  const warnings: string[] = [];

  const deterministicClaims = extractClaimsFromStatements(params.statements);
  let allClaims = [...deterministicClaims];
  let usedOptionalAi = false;

  if (params.useOptionalAi) {
    const aiRes = await runOptionalGeminiExtraction(params.statements, deterministicClaims);
    if (aiRes.warning) warnings.push(aiRes.warning);
    if (aiRes.rejectedCount > 0) {
      warnings.push(
        `Rejected ${aiRes.rejectedCount} AI-proposed claim(s) that could not be verified as exact substrings of the source statements.`
      );
    }
    if (aiRes.claims.length > 0) {
      allClaims = [...deterministicClaims, ...aiRes.claims];
    }
    usedOptionalAi = aiRes.usedAi;
  }

  const findings = compareExtractedClaims(params.caseId, params.statements, allClaims);
  const missingInfo = detectMissingInformation(params.statements, allClaims);

  const t1 = performance.now();
  const completedAt = new Date();

  const run: AnalysisRun = {
    id: `run-${Date.now()}`,
    caseId: params.caseId,
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    processingTimeMs: Math.max(1, Math.round((t1 - t0) * 100) / 100),
    statementCount: params.statements.length,
    claimCount: allClaims.length,
    findingCount: findings.length,
    potentialInconsistencyCount: findings.filter((f) => f.outcome === 'Potential inconsistency')
      .length,
    possibleInconsistencyCount: findings.filter((f) => f.outcome === 'Possible inconsistency')
      .length,
    compatibleCount: findings.filter((f) => f.outcome === 'Compatible').length,
    insufficientInfoCount: findings.filter((f) => f.outcome === 'Insufficient information')
      .length,
    usedOptionalAi,
    engineVersion: ENGINE_VERSION,
  };

  return {
    claims: allClaims,
    findings,
    missingInfo,
    run,
    warnings,
  };
}
