import { caseCreateSchema } from '@/lib/schemas';
import { handleApiError, jsonError, jsonOk, parseJsonWithLimit } from '@/lib/api-utils';
import {
  getMemoryCases,
  getPersistenceInfo,
  getSupabaseServerClient,
  upsertMemoryCase,
} from '@/lib/persistence';
import { ForensicCase } from '@/types/forensic';

export async function GET() {
  try {
    const persistence = getPersistenceInfo();
    const supabase = getSupabaseServerClient();

    if (supabase) {
      const { data, error } = await supabase
        .from('cases')
        .select('*')
        .order('updated_at', { ascending: false });
      if (!error && data) {
        return jsonOk({ persistence, cases: data });
      }
    }

    const cases = await getMemoryCases();
    return jsonOk({ persistence, cases });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req);
    const parsed = caseCreateSchema.parse(body);
    const now = new Date().toISOString();
    const id = `case-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const caseCode = `FICT-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`;

    const newCase: ForensicCase = {
      id,
      caseCode,
      name: parsed.name,
      description: parsed.description,
      status: parsed.status ?? 'Draft',
      incidentDate: parsed.incidentDate,
      archived: false,
      isDemo: false,
      createdAt: now,
      updatedAt: now,
      statements: [],
      claims: [],
      findings: [],
      reviewHistory: [],
      analysisRuns: [],
      auditLogs: [
        {
          id: `audit-${Date.now()}`,
          caseId: id,
          action: 'CASE_CREATED',
          actor: 'Authorized Reviewer',
          details: `Created fictional case "${parsed.name}" (${caseCode}).`,
          timestamp: now,
        },
      ],
    };

    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('cases').insert({
        id: newCase.id,
        case_code: newCase.caseCode,
        name: newCase.name,
        description: newCase.description,
        status: newCase.status,
        incident_date: newCase.incidentDate ?? null,
        archived: false,
        is_demo: false,
      });
      if (error) {
        return jsonError('Failed to save case in Supabase', 500);
      }
    } else {
      await upsertMemoryCase(newCase);
    }

    return jsonOk({ case: newCase, persistence: getPersistenceInfo() }, 201);
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Request payload too large', 413);
    }
    return handleApiError(err);
  }
}
