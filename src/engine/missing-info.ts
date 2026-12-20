import { ExtractedClaim, MissingInfoItem, Statement } from '@/types/forensic';

export function detectMissingInformation(
  statements: Statement[],
  claims: ExtractedClaim[]
): MissingInfoItem[] {
  const items: MissingInfoItem[] = [];
  let seq = 1;

  for (const stmt of statements) {
    const stmtClaims = claims.filter((c) => c.statementId === stmt.id);
    const hasExactTime = stmtClaims.some(
      (c) => c.attributeType === 'temporal' && c.predicate === 'occurred_at_time'
    );
    const hasVagueTime = stmtClaims.some(
      (c) => c.attributeType === 'temporal' && c.predicate === 'occurred_at_vague_time'
    );
    const hasDate = stmtClaims.some(
      (c) => c.attributeType === 'temporal' && c.predicate === 'occurred_on_date'
    );
    const hasLocation = stmtClaims.some((c) => c.attributeType === 'spatial');

    if (stmtClaims.length === 0) {
      items.push({
        id: `miss-${stmt.id}-${seq++}`,
        statementId: stmt.id,
        sourceIdentifier: stmt.sourceIdentifier,
        missingElements: ['structured_claims'],
        excerpt: stmt.text.slice(0, 140),
        reason: 'No structured temporal, spatial, quantitative, or sequence claims could be extracted.',
      });
      continue;
    }

    if (hasVagueTime && !hasExactTime) {
      const vagueClaim = stmtClaims.find((c) => c.predicate === 'occurred_at_vague_time');
      items.push({
        id: `miss-${stmt.id}-${seq++}`,
        statementId: stmt.id,
        sourceIdentifier: stmt.sourceIdentifier,
        claimId: vagueClaim?.id,
        missingElements: ['exact_clock_time'],
        excerpt: vagueClaim?.sourceExcerpt ?? stmt.text.slice(0, 140),
        reason: `Statement uses imprecise time phrasing ("${vagueClaim?.originalValue ?? 'vague time'}") without a clock timestamp.`,
      });
    } else if (!hasExactTime && !hasVagueTime) {
      items.push({
        id: `miss-${stmt.id}-${seq++}`,
        statementId: stmt.id,
        sourceIdentifier: stmt.sourceIdentifier,
        missingElements: ['time_reference'],
        excerpt: stmt.text.slice(0, 140),
        reason: 'Statement does not specify a time of occurrence.',
      });
    }

    if (!hasDate && !stmt.observationDate) {
      items.push({
        id: `miss-${stmt.id}-${seq++}`,
        statementId: stmt.id,
        sourceIdentifier: stmt.sourceIdentifier,
        missingElements: ['calendar_date'],
        excerpt: stmt.text.slice(0, 140),
        reason: 'No calendar date in statement text or observation metadata.',
      });
    }

    if (!hasLocation) {
      items.push({
        id: `miss-${stmt.id}-${seq++}`,
        statementId: stmt.id,
        sourceIdentifier: stmt.sourceIdentifier,
        missingElements: ['location_reference'],
        excerpt: stmt.text.slice(0, 140),
        reason: 'No spatial location extracted from this statement.',
      });
    }

    // Check for unquantified plural objects (e.g. "extra banners were delivered")
    const unquantifiedMatch = /\b(extra|some|several|many|few)\s+(boxes|crates|packages|chairs|banners|items|bags|files|laptops)\b/i.exec(
      stmt.text
    );
    if (unquantifiedMatch) {
      items.push({
        id: `miss-${stmt.id}-${seq++}`,
        statementId: stmt.id,
        sourceIdentifier: stmt.sourceIdentifier,
        missingElements: ['exact_quantity'],
        excerpt: unquantifiedMatch[0],
        reason: `Quantity is described indefinitely ("${unquantifiedMatch[0]}") without a numeric count.`,
      });
    }
  }

  return items;
}
