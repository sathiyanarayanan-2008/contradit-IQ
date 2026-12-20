import { casePatchSchema } from '@/lib/schemas';
import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import {
  deleteMemoryCase,
  getMemoryCases,
  getPersistenceInfo,
  getSupabaseServerClient,
  upsertMemoryCase,
} from '@/lib/persistence';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.from('cases').select('*').eq('id', id).single();
      if (!error && data) {
        return jsonOk({ case: data, persistence: getPersistenceInfo() });
      }
    }
    const list = await getMemoryCases();
    const found = list.find((c) => c.id === id);
    if (!found) return jsonError('Case not found', 404);
    return jsonOk({ case: found, persistence: getPersistenceInfo() });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await parseJsonWithLimit<unknown>(req);
    const parsed = casePatchSchema.parse(body);

    const list = await getMemoryCases();
    const existing = list.find((c) => c.id === id);
    const updated = existing
      ? {
          ...existing,
          ...parsed,
          updatedAt: new Date().toISOString(),
        }
      : null;

    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('cases')
        .update({
          ...(parsed.name !== undefined ? { name: parsed.name } : {}),
          ...(parsed.description !== undefined ? { description: parsed.description } : {}),
          ...(parsed.incidentDate !== undefined ? { incident_date: parsed.incidentDate } : {}),
          ...(parsed.status !== undefined ? { status: parsed.status } : {}),
          ...(parsed.archived !== undefined ? { archived: parsed.archived } : {}),
        })
        .eq('id', id)
        .select()
        .single();
      if (error || !data) return jsonError('Case not found or update failed', 404);
      return jsonOk({ case: data });
    }

    if (!updated) return jsonError('Case not found', 404);
    await upsertMemoryCase(updated);
    return jsonOk({ case: updated });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Request payload too large', 413);
    }
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('cases').delete().eq('id', id);
      if (error) return jsonError('Failed to delete case', 500);
      return jsonOk({ deleted: true, id });
    }
    const deleted = await deleteMemoryCase(id);
    if (!deleted) return jsonError('Case not found', 404);
    return jsonOk({ deleted: true, id });
  } catch (err) {
    return handleApiError(err);
  }
}
