import { ExtractedClaim } from '@/types/forensic';

const SUBJECT_SYNONYM_GROUPS: Record<string, string> = {
  vehicle: 'transport_vehicle',
  truck: 'transport_vehicle',
  van: 'transport_vehicle',
  delivery: 'delivery_event',
  shipment: 'delivery_event',
  registration: 'registration',
  'community workshop registration': 'registration',
  'workshop registration': 'registration',
  equipment: 'equipment',
  projector: 'projector',
  chairs: 'chairs',
  chair: 'chairs',
};

export function canonicalizeSubject(subject: string): string {
  const lower = subject.trim().toLowerCase();
  return SUBJECT_SYNONYM_GROUPS[lower] ?? lower.replace(/\s+/g, '_');
}

export interface MatchDecision {
  comparable: boolean;
  reason: string;
}

export function matchClaimsForComparison(
  claimA: ExtractedClaim,
  claimB: ExtractedClaim
): MatchDecision {
  if (claimA.statementId === claimB.statementId) {
    return { comparable: false, reason: 'Same source statement.' };
  }

  if (claimA.attributeType !== claimB.attributeType) {
    return { comparable: false, reason: 'Different attribute categories.' };
  }

  // Temporal claims must share the same predicate class (date vs date, time vs time/vague_time)
  if (claimA.attributeType === 'temporal') {
    const isDateA = claimA.predicate === 'occurred_on_date';
    const isDateB = claimB.predicate === 'occurred_on_date';
    if (isDateA !== isDateB) {
      return { comparable: false, reason: 'Cannot compare a calendar date directly against a clock time.' };
    }
  }

  // Event sequence claims match when the unordered pair of sequenced events matches
  if (claimA.attributeType === 'event_sequence') {
    const pairA = [claimA.meta?.sequenceBefore, claimA.meta?.sequenceAfter].filter(Boolean).sort().join('|');
    const pairB = [claimB.meta?.sequenceBefore, claimB.meta?.sequenceAfter].filter(Boolean).sort().join('|');
    if (pairA && pairB && pairA === pairB) {
      return { comparable: true, reason: `Matched event sequence pair (${pairA}).` };
    }
    return { comparable: false, reason: 'Different event sequence pairs.' };
  }

  // Negation / state claims match on subject + attributeKey
  if (claimA.attributeType === 'negation') {
    const subjA = canonicalizeSubject(claimA.subject);
    const subjB = canonicalizeSubject(claimB.subject);
    const keyA = claimA.meta?.attributeKey ?? '';
    const keyB = claimB.meta?.attributeKey ?? '';
    if (subjA === subjB && keyA === keyB) {
      return { comparable: true, reason: `Matched entity state (${subjA}:${keyA}).` };
    }
    return { comparable: false, reason: 'Different entity state subjects or predicates.' };
  }

  // Entity attribute claims match on subject + attributeKey
  if (claimA.attributeType === 'entity_attribute') {
    const subjA = canonicalizeSubject(claimA.subject);
    const subjB = canonicalizeSubject(claimB.subject);
    const keyA = claimA.meta?.attributeKey ?? '';
    const keyB = claimB.meta?.attributeKey ?? '';
    if (subjA === subjB && keyA === keyB) {
      return { comparable: true, reason: `Matched entity attribute (${subjA}:${keyA}).` };
    }
    return { comparable: false, reason: 'Different entity attributes.' };
  }

  // Quantitative claims match when counted item/base unit matches AND event or subject aligns
  if (claimA.attributeType === 'quantitative') {
    const unitA = claimA.meta?.unit ?? '';
    const unitB = claimB.meta?.unit ?? '';
    const itemA = claimA.meta?.countedItem ?? '';
    const itemB = claimB.meta?.countedItem ?? '';
    if (unitA !== unitB || (itemA && itemB && itemA !== itemB)) {
      return { comparable: false, reason: 'Different counted objects or incompatible units.' };
    }
    const subjA = canonicalizeSubject(claimA.subject);
    const subjB = canonicalizeSubject(claimB.subject);
    if (claimA.eventId === claimB.eventId || subjA === subjB) {
      return { comparable: true, reason: `Matched counted object (${itemA || unitA}) for ${subjA}.` };
    }
    return { comparable: false, reason: 'Quantities belong to distinct subjects/events.' };
  }

  // Temporal & Spatial claims: require exact eventId or canonical subject + compatible action
  if (claimA.eventId === claimB.eventId) {
    return { comparable: true, reason: `Matched event identifier (${claimA.eventId}).` };
  }

  const subjA = canonicalizeSubject(claimA.subject);
  const subjB = canonicalizeSubject(claimB.subject);
  const actA = claimA.meta?.eventAction ?? '';
  const actB = claimB.meta?.eventAction ?? '';

  if (subjA === subjB && subjA !== 'unspecified_entity') {
    if (actA === actB || actA === 'occurrence' || actB === 'occurrence' || actA === 'state' || actB === 'state') {
      return { comparable: true, reason: `Matched subject (${subjA}) across compatible event actions.` };
    }
  }

  return {
    comparable: false,
    reason: `Distinct events (${claimA.eventId} vs ${claimB.eventId}); skipped to avoid false positives.`,
  };
}
