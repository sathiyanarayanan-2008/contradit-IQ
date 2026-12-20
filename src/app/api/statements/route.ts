import { statementCreateSchema } from '@/lib/schemas';
import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import { computeSha256, detectDuplicateStatement, sanitizeStatementText } from '@/lib/security';
import { getMemoryCases, getSupabaseServerClient, upsertMemoryCase } from '@/lib/persistence';
import { Statement } from '@/types/forensic';

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req);
    const parsed = statementCreateSchema.parse(body);
    const sanitizedText = sanitizeStatementText(parsed.text);
    const sha256 = await computeSha256(sanitizedText);
    const now = new Date().toISOString();

    const statement: Statement = {
      id: `stmt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      caseId: parsed.caseId,
      sourceIdentifier: parsed.sourceIdentifier,
      sourceType: parsed.sourceType,
      text: sanitizedText,
      observationDate: parsed.observationDate,
      createdAt: now,
      sha256,
    };

    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('statements').insert({
        id: statement.id,
        case_id: statement.caseId,
        source_identifier: statement.sourceIdentifier,
        source_type: statement.sourceType,
        statement_text: statement.text,
        observation_date: statement.observationDate ?? null,
        sha256: statement.sha256,
      });
      if (error) return jsonError('Failed to save statement in Supabase', 500);
      return jsonOk({ statement }, 201);
    }

    const list = await getMemoryCases();
    const targetCase = list.find((c) => c.id === parsed.caseId);
    if (targetCase) {
      const dup = detectDuplicateStatement(sanitizedText, targetCase.statements);
      if (dup) {
        return jsonError(
          `Duplicate statement detected (matches "${dup.sourceIdentifier}").`,
          409
        );
      }
      targetCase.statements.push(statement);
      targetCase.updatedAt = now;
      if (targetCase.status === 'Draft' && targetCase.statements.length >= 2) {
        targetCase.status = 'Ready for Analysis';
      }
      await upsertMemoryCase(targetCase);
    }

    return jsonOk({ statement }, 201);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Statement payload exceeds size limit', 413);
    }
    return handleApiError(err);
  }
}
