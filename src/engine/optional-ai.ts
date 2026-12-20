import { ExtractedClaim, Statement } from '@/types/forensic';
import { wrapUntrustedDocumentForAi } from '@/lib/security';

export interface OptionalAiValidationResult {
  claims: ExtractedClaim[];
  rejectedCount: number;
  usedAi: boolean;
  warning?: string;
}

interface RawGeminiClaim {
  eventId?: string;
  subject?: string;
  predicate?: string;
  object?: string;
  attributeType?: ExtractedClaim['attributeType'];
  normalizedValue?: string;
  originalValue?: string;
  sourceExcerpt?: string;
  isApproximate?: boolean;
  isNegated?: boolean;
}

export function validateAndGroundAiClaim(
  raw: RawGeminiClaim,
  statement: Statement,
  id: string
): ExtractedClaim | null {
  if (!raw.sourceExcerpt || typeof raw.sourceExcerpt !== 'string') return null;
  const excerpt = raw.sourceExcerpt.trim();
  if (excerpt.length < 3) return null;

  // Critical grounding check: excerpt MUST appear verbatim in statement.text
  const startOffset = statement.text.indexOf(excerpt);
  if (startOffset === -1) {
    return null;
  }

  const endOffset = startOffset + excerpt.length;
  const verifiedSlice = statement.text.slice(startOffset, endOffset);
  if (verifiedSlice !== excerpt) {
    return null;
  }

  const allowedTypes: ExtractedClaim['attributeType'][] = [
    'temporal',
    'spatial',
    'quantitative',
    'entity_attribute',
    'event_sequence',
    'negation',
    'person',
    'action',
    'other',
  ];
  const attributeType = allowedTypes.includes(raw.attributeType as ExtractedClaim['attributeType'])
    ? (raw.attributeType as ExtractedClaim['attributeType'])
    : 'other';

  return {
    id,
    statementId: statement.id,
    eventId: String(raw.eventId || `evt:${raw.subject || 'ai'}:extracted`).slice(0, 64),
    subject: String(raw.subject || 'unspecified').slice(0, 80),
    predicate: String(raw.predicate || 'states').slice(0, 80),
    object: String(raw.object || excerpt).slice(0, 140),
    attributeType,
    normalizedValue: String(raw.normalizedValue || raw.object || excerpt).slice(0, 140),
    originalValue: String(raw.originalValue || excerpt).slice(0, 140),
    sourceExcerpt: verifiedSlice,
    startOffset,
    endOffset,
    extractionConfidence: 'medium',
    extractionMethod: 'Optional AI model',
    uncertainty: {
      isApproximate: Boolean(raw.isApproximate),
      isNegated: Boolean(raw.isNegated),
      indicators: raw.isApproximate ? ['ai-flagged-approximate'] : [],
    },
    reviewStatus: 'unreviewed',
  };
}

export async function runOptionalGeminiExtraction(
  statements: Statement[],
  existingClaims: ExtractedClaim[]
): Promise<OptionalAiValidationResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      claims: [],
      rejectedCount: 0,
      usedAi: false,
      warning: 'GEMINI_API_KEY is not configured; using deterministic parser only.',
    };
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const accepted: ExtractedClaim[] = [];
  let rejectedCount = 0;

  try {
    for (const stmt of statements.slice(0, 10)) {
      const prompt = [
        'Extract only factual claims explicitly present in the fictional statement below.',
        'Return a strict JSON array of objects with keys: eventId, subject, predicate, object, attributeType (temporal|spatial|quantitative|entity_attribute|event_sequence|negation|person|action|other), normalizedValue, originalValue, sourceExcerpt, isApproximate, isNegated.',
        'RULE: sourceExcerpt MUST be an exact character-for-character substring of the statement text. Do not invent facts or judge credibility.',
        wrapUntrustedDocumentForAi(stmt.id, stmt.text),
      ].join('\n\n');

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(12_000),
        }
      );

      if (!response.ok) {
        return {
          claims: accepted,
          rejectedCount,
          usedAi: false,
          warning: `Optional Gemini API returned HTTP ${response.status}; deterministic claims retained.`,
        };
      }

      const payload = (await response.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]';
      const parsed = JSON.parse(rawText);
      if (!Array.isArray(parsed)) continue;

      let seq = 1;
      for (const item of parsed) {
        const validated = validateAndGroundAiClaim(
          item as RawGeminiClaim,
          stmt,
          `${stmt.id}-ai-${seq++}`
        );
        if (!validated) {
          rejectedCount += 1;
          continue;
        }
        // Deduplicate against deterministic claims covering exact same excerpt & type
        const duplicate = existingClaims.some(
          (c) =>
            c.statementId === validated.statementId &&
            c.attributeType === validated.attributeType &&
            c.normalizedValue === validated.normalizedValue
        );
        if (!duplicate) {
          accepted.push(validated);
        }
      }
    }

    return {
      claims: accepted,
      rejectedCount,
      usedAi: true,
    };
  } catch {
    return {
      claims: accepted,
      rejectedCount,
      usedAi: false,
      warning: 'Optional Gemini extraction unavailable or timed out; deterministic parser completed normally.',
    };
  }
}
