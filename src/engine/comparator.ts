import {
  ComparisonFinding,
  ComparisonOutcome,
  DifferenceSeverity,
  ExtractedClaim,
  InconsistencyCategory,
  Statement,
} from '@/types/forensic';
import { matchClaimsForComparison } from './matcher';
import { formatMinutes24h } from './normalizers';

interface PairEvaluation {
  category: InconsistencyCategory;
  outcome: ComparisonOutcome;
  severity: DifferenceSeverity;
  differenceSummary: string | null;
  explanation: string;
  ruleId: string;
}

function rangesOverlap(a: [number, number], b: [number, number]): boolean {
  return a[0] <= b[1] && b[0] <= a[1];
}

function evaluateTemporal(claimA: ExtractedClaim, claimB: ExtractedClaim): PairEvaluation {
  // Date comparison
  if (claimA.predicate === 'occurred_on_date' && claimB.predicate === 'occurred_on_date') {
    const dateA = claimA.meta?.isoDate ?? claimA.object;
    const dateB = claimB.meta?.isoDate ?? claimB.object;

    if (dateA === dateB) {
      return {
        category: 'Temporal',
        outcome: 'Compatible',
        severity: 'informational',
        differenceSummary: '0 days',
        explanation: `Normalized dates match (${dateA}), even if formatted differently in the original texts.`,
        ruleId: 'RULE-TMP-DATE-01',
      };
    }

    const msA = Date.parse(dateA);
    const msB = Date.parse(dateB);
    const diffDays =
      Number.isFinite(msA) && Number.isFinite(msB)
        ? Math.round(Math.abs(msA - msB) / 86_400_000)
        : null;

    return {
      category: 'Temporal',
      outcome: 'Potential inconsistency',
      severity: diffDays !== null && diffDays >= 2 ? 'high_difference' : 'moderate_difference',
      differenceSummary: diffDays !== null ? `${diffDays} day(s)` : 'Different dates',
      explanation: `Statements report different normalized dates (${dateA} vs ${dateB}) for the same event (${claimA.subject}).`,
      ruleId: 'RULE-TMP-DATE-02',
    };
  }

  // Time comparison (exact vs exact, approximate vs exact, vague vs exact)
  const isVagueA = claimA.predicate === 'occurred_at_vague_time';
  const isVagueB = claimB.predicate === 'occurred_at_vague_time';
  const rangeA = claimA.meta?.timeRangeMinutes;
  const rangeB = claimB.meta?.timeRangeMinutes;
  const minA = claimA.meta?.minutesFromMidnight;
  const minB = claimB.meta?.minutesFromMidnight;

  if (isVagueA || isVagueB) {
    if (rangeA && rangeB && rangesOverlap(rangeA, rangeB)) {
      return {
        category: 'Temporal',
        outcome: 'Compatible',
        severity: 'informational',
        differenceSummary: 'Vague window overlaps reported time',
        explanation: `One statement gives an imprecise time-of-day expression (${claimA.originalValue} vs ${claimB.originalValue}) whose window overlaps the other time.`,
        ruleId: 'RULE-TMP-TIME-03',
      };
    }
    return {
      category: 'Temporal',
      outcome: 'Insufficient information',
      severity: 'minor_difference',
      differenceSummary: 'Imprecise time-of-day expression',
      explanation: `At least one statement uses a vague time-of-day phrase (${claimA.originalValue} vs ${claimB.originalValue}) without a precise clock reading.`,
      ruleId: 'RULE-TMP-TIME-04',
    };
  }

  if (minA === undefined || minB === undefined) {
    return {
      category: 'Temporal',
      outcome: 'Insufficient information',
      severity: 'informational',
      differenceSummary: null,
      explanation: 'One or both temporal claims lack a numeric clock time for comparison.',
      ruleId: 'RULE-TMP-TIME-05',
    };
  }

  const diffMinutes = Math.abs(minA - minB);

  if (diffMinutes === 0) {
    return {
      category: 'Temporal',
      outcome: 'Compatible',
      severity: 'informational',
      differenceSummary: '0 minutes',
      explanation: `Normalized clock times match at ${formatMinutes24h(minA)}.`,
      ruleId: 'RULE-TMP-TIME-01',
    };
  }

  // Handle approximate time windows
  if ((claimA.uncertainty.isApproximate || claimB.uncertainty.isApproximate) && rangeA && rangeB) {
    if (rangesOverlap(rangeA, rangeB)) {
      return {
        category: 'Temporal',
        outcome: 'Compatible',
        severity: 'informational',
        differenceSummary: `${diffMinutes} minute(s) within approximation tolerance`,
        explanation: `Reported times (${formatMinutes24h(minA)} vs ${formatMinutes24h(minB)}) differ by ${diffMinutes} minutes, which falls within the +/- 15-minute window for approximate phrasing (${[...claimA.uncertainty.indicators, ...claimB.uncertainty.indicators].join(', ')}).`,
        ruleId: 'RULE-TMP-TIME-02',
      };
    }
    return {
      category: 'Temporal',
      outcome: 'Possible inconsistency',
      severity: diffMinutes >= 60 ? 'high_difference' : 'moderate_difference',
      differenceSummary: `${diffMinutes} minute(s)`,
      explanation: `Even accounting for approximate language, ${formatMinutes24h(minA)} and ${formatMinutes24h(minB)} differ by ${diffMinutes} minutes.`,
      ruleId: 'RULE-TMP-TIME-06',
    };
  }

  return {
    category: 'Temporal',
    outcome: 'Potential inconsistency',
    severity: diffMinutes >= 60 ? 'high_difference' : diffMinutes >= 15 ? 'moderate_difference' : 'minor_difference',
    differenceSummary: `${diffMinutes} minute(s)`,
    explanation: `Statements report conflicting clock times (${formatMinutes24h(minA)} vs ${formatMinutes24h(minB)}, difference of ${diffMinutes} minutes) for ${claimA.subject}.`,
    ruleId: 'RULE-TMP-TIME-07',
  };
}

function evaluateSpatial(claimA: ExtractedClaim, claimB: ExtractedClaim): PairEvaluation {
  const locA = claimA.meta?.canonicalLocation ?? claimA.normalizedValue;
  const locB = claimB.meta?.canonicalLocation ?? claimB.normalizedValue;

  if (!locA || !locB) {
    return {
      category: 'Spatial',
      outcome: 'Insufficient information',
      severity: 'informational',
      differenceSummary: null,
      explanation: 'One or both statements lack a normalized location reference.',
      ruleId: 'RULE-SPA-03',
    };
  }

  if (locA === locB) {
    return {
      category: 'Spatial',
      outcome: 'Compatible',
      severity: 'informational',
      differenceSummary: 'Same normalized location',
      explanation: `Normalized locations match (${claimA.originalValue} and ${claimB.originalValue} both map to "${locA.replace(/_/g, ' ')}").`,
      ruleId: 'RULE-SPA-02',
    };
  }

  const uncertain = claimA.uncertainty.isApproximate || claimB.uncertainty.isApproximate;
  return {
    category: 'Spatial',
    outcome: uncertain ? 'Possible inconsistency' : 'Potential inconsistency',
    severity: 'high_difference',
    differenceSummary: `"${claimA.originalValue}" vs "${claimB.originalValue}"`,
    explanation: `Statements place ${claimA.subject} at different normalized locations (${claimA.originalValue} vs ${claimB.originalValue}).`,
    ruleId: 'RULE-SPA-01',
  };
}

function evaluateQuantitative(claimA: ExtractedClaim, claimB: ExtractedClaim): PairEvaluation {
  const valA = claimA.meta?.numericValue;
  const valB = claimB.meta?.numericValue;
  const unit = claimA.meta?.unit ?? 'unit';

  if (valA === undefined || valB === undefined) {
    return {
      category: 'Quantitative',
      outcome: 'Insufficient information',
      severity: 'informational',
      differenceSummary: null,
      explanation: 'Missing numeric value for one or both quantitative claims.',
      ruleId: 'RULE-QTY-03',
    };
  }

  const diff = Math.abs(valA - valB);
  if (diff === 0) {
    return {
      category: 'Quantitative',
      outcome: 'Compatible',
      severity: 'informational',
      differenceSummary: `0 ${unit}`,
      explanation: `Normalized quantities match (${valA} ${unit}), accounting for number format or unit conversion.`,
      ruleId: 'RULE-QTY-02',
    };
  }

  // Approximate tolerance of 10% or >= 1 for approximate quantities
  const isApprox = claimA.uncertainty.isApproximate || claimB.uncertainty.isApproximate;
  const maxVal = Math.max(valA, valB, 1);
  if (isApprox && diff / maxVal <= 0.1) {
    return {
      category: 'Quantitative',
      outcome: 'Possible inconsistency',
      severity: 'minor_difference',
      differenceSummary: `${diff} ${unit} (approximate phrasing)`,
      explanation: `Quantities differ (${valA} vs ${valB} ${unit}), though at least one statement uses approximate phrasing.`,
      ruleId: 'RULE-QTY-04',
    };
  }

  return {
    category: 'Quantitative',
    outcome: isApprox ? 'Possible inconsistency' : 'Potential inconsistency',
    severity: diff / maxVal >= 0.25 ? 'high_difference' : 'moderate_difference',
    differenceSummary: `${diff} ${unit}`,
    explanation: `Statements report different counts for ${claimA.meta?.countedItem ?? unit}: ${valA} vs ${valB} (difference of ${diff}).`,
    ruleId: 'RULE-QTY-01',
  };
}

function evaluateSequence(claimA: ExtractedClaim, claimB: ExtractedClaim): PairEvaluation {
  const beforeA = claimA.meta?.sequenceBefore;
  const afterA = claimA.meta?.sequenceAfter;
  const beforeB = claimB.meta?.sequenceBefore;
  const afterB = claimB.meta?.sequenceAfter;

  if (!beforeA || !afterA || !beforeB || !afterB) {
    return {
      category: 'Event Sequence',
      outcome: 'Insufficient information',
      severity: 'informational',
      differenceSummary: null,
      explanation: 'Incomplete event ordering endpoints.',
      ruleId: 'RULE-SEQ-03',
    };
  }

  if (beforeA === beforeB && afterA === afterB) {
    return {
      category: 'Event Sequence',
      outcome: 'Compatible',
      severity: 'informational',
      differenceSummary: 'Same chronological order',
      explanation: `Both statements agree that ${beforeA.replace(/_/g, ' ')} preceded ${afterA.replace(/_/g, ' ')}.`,
      ruleId: 'RULE-SEQ-02',
    };
  }

  return {
    category: 'Event Sequence',
    outcome: 'Potential inconsistency',
    severity: 'high_difference',
    differenceSummary: `${beforeA}→${afterA} vs ${beforeB}→${afterB}`,
    explanation: `Statements specify inverted ordering: one states "${beforeA.replace(/_/g, ' ')} before ${afterA.replace(/_/g, ' ')}" while the other states "${beforeB.replace(/_/g, ' ')} before ${afterB.replace(/_/g, ' ')}".`,
    ruleId: 'RULE-SEQ-01',
  };
}

function evaluateNegation(claimA: ExtractedClaim, claimB: ExtractedClaim): PairEvaluation {
  const polA = claimA.meta?.polarity;
  const polB = claimB.meta?.polarity;

  if (!polA || !polB) {
    return {
      category: 'Explicit Negation',
      outcome: 'Insufficient information',
      severity: 'informational',
      differenceSummary: null,
      explanation: 'Unable to determine affirmation/negation polarity.',
      ruleId: 'RULE-NEG-03',
    };
  }

  if (polA === polB) {
    return {
      category: 'Explicit Negation',
      outcome: 'Compatible',
      severity: 'informational',
      differenceSummary: `Both ${polA}`,
      explanation: `Both statements agree on the state of ${claimA.subject} (${claimA.object}: ${polA}).`,
      ruleId: 'RULE-NEG-02',
    };
  }

  return {
    category: 'Explicit Negation',
    outcome: 'Potential inconsistency',
    severity: 'high_difference',
    differenceSummary: 'Affirmed vs explicitly negated',
    explanation: `One statement affirms that ${claimA.subject} was ${claimA.object}, whereas the other explicitly negates it.`,
    ruleId: 'RULE-NEG-01',
  };
}

function evaluateEntityAttribute(claimA: ExtractedClaim, claimB: ExtractedClaim): PairEvaluation {
  const valA = claimA.meta?.attributeValue ?? claimA.object;
  const valB = claimB.meta?.attributeValue ?? claimB.object;

  if (valA === valB) {
    return {
      category: 'Entity Attribute',
      outcome: 'Compatible',
      severity: 'informational',
      differenceSummary: `Both "${valA}"`,
      explanation: `Both statements describe ${claimA.subject} (${claimA.meta?.attributeKey ?? 'attribute'}) identically as "${valA}".`,
      ruleId: 'RULE-ATT-02',
    };
  }

  return {
    category: 'Entity Attribute',
    outcome: 'Potential inconsistency',
    severity: 'moderate_difference',
    differenceSummary: `"${valA}" vs "${valB}"`,
    explanation: `Statements provide incompatible attribute descriptions for ${claimA.subject} (${claimA.meta?.attributeKey ?? 'attribute'}): "${valA}" vs "${valB}".`,
    ruleId: 'RULE-ATT-01',
  };
}

export function compareExtractedClaims(
  caseId: string,
  statements: Statement[],
  claims: ExtractedClaim[]
): ComparisonFinding[] {
  const statementMap = new Map(statements.map((s) => [s.id, s]));
  const findings: ComparisonFinding[] = [];
  const seenPairs = new Set<string>();
  let idx = 1;

  for (let i = 0; i < claims.length; i++) {
    for (let j = i + 1; j < claims.length; j++) {
      const claimA = claims[i];
      const claimB = claims[j];

      const pairKey = [claimA.id, claimB.id].sort().join('::');
      if (seenPairs.has(pairKey)) continue;

      const match = matchClaimsForComparison(claimA, claimB);
      if (!match.comparable) continue;
      seenPairs.add(pairKey);

      let evaluation: PairEvaluation | null = null;
      switch (claimA.attributeType) {
        case 'temporal':
          evaluation = evaluateTemporal(claimA, claimB);
          break;
        case 'spatial':
          evaluation = evaluateSpatial(claimA, claimB);
          break;
        case 'quantitative':
          evaluation = evaluateQuantitative(claimA, claimB);
          break;
        case 'event_sequence':
          evaluation = evaluateSequence(claimA, claimB);
          break;
        case 'negation':
          evaluation = evaluateNegation(claimA, claimB);
          break;
        case 'entity_attribute':
          evaluation = evaluateEntityAttribute(claimA, claimB);
          break;
        default:
          evaluation = null;
      }

      if (!evaluation) continue;

      const stmtA = statementMap.get(claimA.statementId);
      const stmtB = statementMap.get(claimB.statementId);
      if (!stmtA || !stmtB) continue;

      const uncertaintyIndicators = Array.from(
        new Set([...claimA.uncertainty.indicators, ...claimB.uncertainty.indicators])
      );

      findings.push({
        id: `${caseId}-fnd-${idx++}`,
        caseId,
        category: evaluation.category,
        outcome: evaluation.outcome,
        severity: evaluation.severity,
        claimA,
        claimB,
        statementAId: stmtA.id,
        statementBId: stmtB.id,
        statementASource: stmtA.sourceIdentifier,
        statementBSource: stmtB.sourceIdentifier,
        excerptA: claimA.sourceExcerpt,
        excerptB: claimB.sourceExcerpt,
        normalizedValueA: claimA.normalizedValue,
        normalizedValueB: claimB.normalizedValue,
        differenceSummary: evaluation.differenceSummary,
        explanation: `${evaluation.explanation} [Matching: ${match.reason}]`,
        ruleId: evaluation.ruleId,
        uncertaintyIndicators,
        reviewStatus:
          evaluation.outcome === 'Potential inconsistency' ||
          evaluation.outcome === 'Possible inconsistency'
            ? 'pending_review'
            : 'explained',
        counterExplanation: null,
        reviewerNotes: '',
      });
    }
  }

  // Sort: Potential inconsistencies first, then Possible, Insufficient, Compatible
  const order: Record<ComparisonOutcome, number> = {
    'Potential inconsistency': 0,
    'Possible inconsistency': 1,
    'Insufficient information': 2,
    Compatible: 3,
    'Unrelated claims': 4,
  };

  return findings.sort((a, b) => order[a.outcome] - order[b.outcome]);
}
