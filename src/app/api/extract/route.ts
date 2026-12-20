import { extractClaimsFromStatements } from '@/engine/extractor';
import { runOptionalGeminiExtraction } from '@/engine/optional-ai';
import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import { extractRequestSchema } from '@/lib/schemas';
import { checkRateLimit, computeSha256, sanitizeStatementText } from '@/lib/security';
import { Statement } from '@/types/forensic';

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req);
    const parsed = extractRequestSchema.parse(body);

    const statements: Statement[] = await Promise.all(
      parsed.statements.map(async (s) => {
        const cleanText = sanitizeStatementText(s.text);
        return {
          ...s,
          text: cleanText,
          sha256: s.sha256 ?? (await computeSha256(cleanText)),
        };
      })
    );

    const deterministicClaims = extractClaimsFromStatements(statements);
    let claims = [...deterministicClaims];
    const warnings: string[] = [];
    let usedAi = false;

    if (parsed.useOptionalAi) {
      const ip = req.headers.get('x-forwarded-for') ?? 'local';
      const rl = checkRateLimit(`extract-ai:${ip}`, 15, 60_000);
      if (!rl.allowed) {
        warnings.push('AI endpoint rate limit reached; returned deterministic extraction only.');
      } else {
        const aiResult = await runOptionalGeminiExtraction(statements, deterministicClaims);
        if (aiResult.warning) warnings.push(aiResult.warning);
        if (aiResult.rejectedCount > 0) {
          warnings.push(
            `Rejected ${aiResult.rejectedCount} unverified AI claim(s) that lacked exact source substring matches.`
          );
        }
        claims = [...deterministicClaims, ...aiResult.claims];
        usedAi = aiResult.usedAi;
      }
    }

    return jsonOk({
      claims,
      usedOptionalAi: usedAi,
      warnings,
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Request payload exceeds size limit', 413);
    }
    return handleApiError(err);
  }
}
