import { runFullCaseAnalysis } from '@/engine/pipeline';
import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import { analyzeRequestSchema } from '@/lib/schemas';
import { checkRateLimit, computeSha256, sanitizeStatementText } from '@/lib/security';
import { Statement } from '@/types/forensic';

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req, 1024 * 1024);
    const parsed = analyzeRequestSchema.parse(body);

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

    let useOptionalAi = parsed.useOptionalAi;
    const rateWarnings: string[] = [];
    if (useOptionalAi) {
      const ip = req.headers.get('x-forwarded-for') ?? 'local';
      const rl = checkRateLimit(`analyze-ai:${ip}`, 15, 60_000);
      if (!rl.allowed) {
        useOptionalAi = false;
        rateWarnings.push('Optional AI rate limit reached; executed deterministic analysis only.');
      }
    }

    const result = await runFullCaseAnalysis({
      caseId: parsed.caseId,
      statements,
      useOptionalAi,
    });

    return jsonOk({
      ...result,
      warnings: [...rateWarnings, ...result.warnings],
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Analysis payload exceeds 1 MB limit', 413);
    }
    return handleApiError(err);
  }
}
