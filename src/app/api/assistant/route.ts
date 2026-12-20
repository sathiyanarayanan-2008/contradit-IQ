import { answerCaseQuestionDeterministically } from '@/engine/assistant';
import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import { getMemoryCases } from '@/lib/persistence';
import { assistantRequestSchema } from '@/lib/schemas';
import { checkRateLimit, computeSha256, sanitizeStatementText } from '@/lib/security';
import { ComparisonFinding, ExtractedClaim, Statement } from '@/types/forensic';

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req, 1024 * 1024);
    const parsed = assistantRequestSchema.parse(body);

    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    const rl = checkRateLimit(`assistant:${ip}`, 30, 60_000);
    if (!rl.allowed) {
      return jsonError('Assistant query rate limit exceeded. Please wait briefly.', 429);
    }

    let statements: Statement[] = [];
    let claims: ExtractedClaim[] = [];
    let findings: ComparisonFinding[] = [];

    if (parsed.caseData) {
      statements = await Promise.all(
        parsed.caseData.statements.map(async (s) => {
          const clean = sanitizeStatementText(s.text);
          return {
            ...s,
            text: clean,
            sha256: s.sha256 ?? (await computeSha256(clean)),
          };
        })
      );
      claims = parsed.caseData.claims as ExtractedClaim[];
      findings = parsed.caseData.findings as ComparisonFinding[];
    } else {
      const mem = await getMemoryCases();
      const found = mem.find((c) => c.id === parsed.caseId);
      if (found) {
        statements = found.statements;
        claims = found.claims;
        findings = found.findings;
      }
    }

    const result = answerCaseQuestionDeterministically({
      question: parsed.question,
      statements,
      claims,
      findings,
    });

    // Validate all citations reference exact substrings of existing statements
    const stmtMap = new Map(statements.map((s) => [s.id, s]));
    result.citations = result.citations.filter((cit) => {
      const stmt = stmtMap.get(cit.statementId);
      return Boolean(stmt && cit.excerpt && stmt.text.includes(cit.excerpt));
    });

    return jsonOk(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Assistant request exceeds payload limit', 413);
    }
    return handleApiError(err);
  }
}
