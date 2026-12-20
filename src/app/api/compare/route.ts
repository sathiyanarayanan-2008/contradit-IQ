import { compareExtractedClaims } from '@/engine/comparator';
import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import { compareRequestSchema } from '@/lib/schemas';
import { computeSha256, sanitizeStatementText } from '@/lib/security';
import { ExtractedClaim, Statement } from '@/types/forensic';

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req, 1024 * 1024);
    const parsed = compareRequestSchema.parse(body);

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

    const findings = compareExtractedClaims(
      parsed.caseId,
      statements,
      parsed.claims as ExtractedClaim[]
    );

    return jsonOk({ findings });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Comparison payload exceeds size limit', 413);
    }
    return handleApiError(err);
  }
}
