import { SOURCE_TYPES } from './constants';
import { sanitizeStatementText, SupportedUploadKind } from './security';
import { SourceType } from '@/types/forensic';

export interface ParsedUploadedStatement {
  sourceIdentifier: string;
  sourceType: SourceType;
  text: string;
  observationDate?: string;
}

function normalizeSourceType(raw?: string): SourceType {
  if (!raw) return 'Witness Statement';
  const match = SOURCE_TYPES.find((t) => t.toLowerCase() === raw.trim().toLowerCase());
  return match ?? 'Other Fictional Document';
}

function parseCsvRow(line: string): string[] {
  const cols: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cols.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

export function parseUploadedFileContent(
  kind: SupportedUploadKind,
  fileName: string,
  rawContent: string
): { statements: ParsedUploadedStatement[]; error?: string } {
  const cleanRaw = sanitizeStatementText(rawContent);
  if (!cleanRaw) {
    return { statements: [], error: 'Uploaded file contains no readable text.' };
  }

  if (kind === 'txt') {
    const baseName = fileName.replace(/\.[^.]+$/, '');
    return {
      statements: [
        {
          sourceIdentifier: baseName || 'Uploaded TXT Statement',
          sourceType: 'Witness Statement',
          text: cleanRaw,
        },
      ],
    };
  }

  if (kind === 'json') {
    try {
      const parsed = JSON.parse(cleanRaw);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.statements)
          ? parsed.statements
          : [parsed];
      const results: ParsedUploadedStatement[] = [];
      for (let i = 0; i < arr.length; i++) {
        const item = arr[i];
        if (!item || typeof item !== 'object') continue;
        const text = sanitizeStatementText(
          String(item.text ?? item.statement ?? item.content ?? '')
        );
        if (text.length < 5) continue;
        results.push({
          sourceIdentifier: String(
            item.sourceIdentifier ?? item.source ?? item.author ?? `JSON Entry ${i + 1}`
          ).slice(0, 120),
          sourceType: normalizeSourceType(item.sourceType ?? item.type),
          text,
          observationDate: item.observationDate ? String(item.observationDate) : undefined,
        });
      }
      if (results.length === 0) {
        return {
          statements: [],
          error:
            'JSON file did not contain valid statement objects with a "text" or "statement" field (minimum 5 characters).',
        };
      }
      return { statements: results };
    } catch {
      return { statements: [], error: 'Invalid JSON syntax in uploaded file.' };
    }
  }

  // CSV
  const lines = cleanRaw.split('\n').filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return {
      statements: [],
      error: 'CSV file must include a header row and at least one statement row.',
    };
  }
  const headers = parseCsvRow(lines[0]).map((h) => h.toLowerCase());
  const textIdx = headers.findIndex((h) =>
    ['text', 'statement', 'statement_text', 'content'].includes(h)
  );
  if (textIdx === -1) {
    return {
      statements: [],
      error: 'CSV header must contain a "text" or "statement" column.',
    };
  }
  const sourceIdx = headers.findIndex((h) =>
    ['source', 'sourceidentifier', 'source_identifier', 'author', 'witness'].includes(h)
  );
  const typeIdx = headers.findIndex((h) => ['type', 'sourcetype', 'source_type'].includes(h));
  const dateIdx = headers.findIndex((h) =>
    ['date', 'observationdate', 'observation_date'].includes(h)
  );

  const results: ParsedUploadedStatement[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cols = parseCsvRow(lines[r]);
    const text = sanitizeStatementText(cols[textIdx] ?? '');
    if (text.length < 5) continue;
    results.push({
      sourceIdentifier:
        (sourceIdx >= 0 ? cols[sourceIdx] : '') || `CSV Statement ${r}`,
      sourceType: normalizeSourceType(typeIdx >= 0 ? cols[typeIdx] : undefined),
      text,
      observationDate: dateIdx >= 0 && cols[dateIdx] ? cols[dateIdx] : undefined,
    });
  }

  if (results.length === 0) {
    return { statements: [], error: 'No valid statement rows found in CSV file.' };
  }
  return { statements: results };
}
