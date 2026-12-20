import { NextResponse } from 'next/server';
import { handleApiError, jsonError, parseJsonWithLimit } from '@/lib/api-utils';
import { buildCsvFindingsReport, buildJsonReport } from '@/lib/report-generator';
import { reportRequestSchema } from '@/lib/schemas';
import { computeSha256, sanitizeStatementText } from '@/lib/security';
import { ForensicCase } from '@/types/forensic';

export async function POST(req: Request) {
  try {
    const body = await parseJsonWithLimit<unknown>(req, 2 * 1024 * 1024);
    const parsed = reportRequestSchema.parse(body);

    const statements = await Promise.all(
      parsed.caseData.statements.map(async (s) => {
        const clean = sanitizeStatementText(s.text);
        return {
          ...s,
          text: clean,
          sha256: s.sha256 ?? (await computeSha256(clean)),
        };
      })
    );

    const forensicCase: ForensicCase = {
      ...parsed.caseData,
      archived: false,
      statements,
      auditLogs: [],
    };

    const safeCode = forensicCase.caseCode.replace(/[^a-zA-Z0-9_-]/g, '_');

    if (parsed.format === 'csv') {
      const csv = buildCsvFindingsReport(forensicCase);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${safeCode}-findings.csv"`,
        },
      });
    }

    const reportJson = buildJsonReport(forensicCase);
    return new NextResponse(JSON.stringify(reportJson, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${safeCode}-report.json"`,
      },
    });
  } catch (err) {
    if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
      return jsonError('Report request payload exceeds limit', 413);
    }
    return handleApiError(err);
  }
}
