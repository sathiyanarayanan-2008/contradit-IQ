import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import { reviewRequestSchema } from '@/lib/schemas';
import { getSupabaseServerClient } from '@/lib/persistence';
import { ReviewDecision } from '@/types/forensic';

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req);
    const parsed = reviewRequestSchema.parse(body);
    const now = new Date().toISOString();

    const decision: ReviewDecision = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      caseId: parsed.caseId,
      findingId: parsed.findingId,
      previousStatus: 'pending_review',
      newStatus: parsed.newStatus,
      counterExplanation: parsed.counterExplanation ?? null,
      notes: parsed.notes,
      reviewerName: parsed.reviewerName,
      createdAt: now,
    };

    const supabase = getSupabaseServerClient();
    if (supabase) {
      await supabase
        .from('comparison_findings')
        .update({
          review_status: parsed.newStatus,
          counter_explanation: parsed.counterExplanation ?? null,
          reviewer_notes: parsed.notes,
          reviewed_at: now,
          reviewed_by: parsed.reviewerName,
        })
        .eq('id', parsed.findingId);

      await supabase.from('review_decisions').insert({
        id: decision.id,
        case_id: decision.caseId,
        finding_id: decision.findingId,
        previous_status: decision.previousStatus,
        new_status: decision.newStatus,
        counter_explanation: decision.counterExplanation,
        notes: decision.notes,
        reviewer_name: decision.reviewerName,
      });
    }

    return jsonOk({ decision });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Review payload too large', 413);
    }
    return handleApiError(err);
  }
}
