import {
  AttributeType,
  ClaimMetadata,
  ExtractedClaim,
  ExtractionMethod,
  Statement,
} from '@/types/forensic';
import {
  detectUncertaintyIndicators,
  KNOWN_LOCATION_ALIASES,
  normalizeDateString,
  normalizeLocation,
  normalizeQuantityExpression,
  normalizeTimeString,
} from './normalizers';

interface TextSegment {
  text: string;
  startOffset: number;
  endOffset: number;
}

const STOPWORDS = new Set([
  'the',
  'a',
  'an',
  'same',
  'that',
  'this',
  'these',
  'those',
  'some',
  'extra',
  'separately',
  'meanwhile',
  'also',
  'then',
  'later',
  'earlier',
  'i',
  'we',
  'he',
  'she',
  'they',
  'it',
  'there',
]);

const EVENT_VERB_CANONICAL: Record<string, string> = {
  arrived: 'arrival',
  arrive: 'arrival',
  reached: 'arrival',
  reach: 'arrival',
  delivered: 'delivery',
  deliver: 'delivery',
  departed: 'departure',
  depart: 'departure',
  left: 'departure',
  leave: 'departure',
  placed: 'placement',
  place: 'placement',
  stored: 'placement',
  store: 'placement',
  moved: 'movement',
  move: 'movement',
  transferred: 'transfer',
  transfer: 'transfer',
  saw: 'observation',
  see: 'observation',
  observed: 'observation',
  spotted: 'observation',
  noticed: 'observation',
  found: 'observation',
  opened: 'opening',
  open: 'opening',
  started: 'start',
  start: 'start',
  began: 'start',
  begin: 'start',
  ended: 'end',
  end: 'end',
  finished: 'end',
  closed: 'closing',
  close: 'closing',
  served: 'service',
  serve: 'service',
  arranged: 'setup',
  arrange: 'setup',
  prepared: 'setup',
  happened: 'occurrence',
  occurred: 'occurrence',
  occur: 'occurrence',
  carried: 'transport',
  carry: 'transport',
  loaded: 'loading',
  unloaded: 'unloading',
  inspected: 'inspection',
  checked: 'inspection',
  signed: 'signing',
  sign: 'signing',
  entered: 'entry',
  enter: 'entry',
  exited: 'exit',
  exit: 'exit',
  locked: 'locking',
  lock: 'locking',
  unlocked: 'unlocking',
  unlock: 'unlocking',
  attended: 'attendance',
  attend: 'attendance',
};

const KNOWN_SUBJECTS = [
  'community workshop registration',
  'workshop registration',
  'evening cleanup',
  'morning briefing',
  'registration',
  'delivery',
  'shipment',
  'vehicle',
  'truck',
  'van',
  'equipment',
  'projector',
  'refreshments',
  'inspection',
  'unloading',
  'loading',
  'cleanup',
  'chairs',
  'banners',
  'boxes',
  'crates',
  'packages',
  'gate',
  'door',
  'seal',
  'badge',
  'bag',
  'laptop',
  'cabinet',
  'alarm',
  'manifest',
  'generator',
];

function splitIntoSegments(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  // Split on sentence boundaries (. ! ? ;) or newlines while keeping exact offsets
  const sentenceRegex = /[^.!?\n;]+[.!?\n;]?/g;
  let match: RegExpExecArray | null;

  while ((match = sentenceRegex.exec(text)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const leadingSpaces = raw.length - raw.trimStart().length;
    const segStart = match.index + leadingSpaces;
    const segEnd = segStart + trimmed.length;

    // Further split clauses on ", and " or " and " when both sides contain verbs/facts
    const clauseSplitRegex = /\s+(?:and|while|whereas)\s+|,\s+(?:and\s+)?/gi;
    let lastIdx = 0;
    let clauseMatch: RegExpExecArray | null;
    const subParts: TextSegment[] = [];

    while ((clauseMatch = clauseSplitRegex.exec(trimmed)) !== null) {
      const partRaw = trimmed.slice(lastIdx, clauseMatch.index);
      const partTrimmed = partRaw.trim();
      if (partTrimmed.length >= 4) {
        const lPad = partRaw.length - partRaw.trimStart().length;
        subParts.push({
          text: partTrimmed,
          startOffset: segStart + lastIdx + lPad,
          endOffset: segStart + lastIdx + lPad + partTrimmed.length,
        });
      }
      lastIdx = clauseMatch.index + clauseMatch[0].length;
    }

    const tailRaw = trimmed.slice(lastIdx);
    const tailTrimmed = tailRaw.trim();
    if (tailTrimmed.length >= 4) {
      const lPad = tailRaw.length - tailRaw.trimStart().length;
      subParts.push({
        text: tailTrimmed,
        startOffset: segStart + lastIdx + lPad,
        endOffset: segStart + lastIdx + lPad + tailTrimmed.length,
      });
    }

    if (subParts.length > 0) {
      segments.push(...subParts);
    } else {
      segments.push({ text: trimmed, startOffset: segStart, endOffset: segEnd });
    }
  }

  return segments;
}

function normalizeTokenList(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

export function inferSubjectAndEvent(clause: string): {
  subject: string;
  eventAction: string;
  eventId: string;
} {
  const lower = clause.toLowerCase();

  // Check known multi-word subjects first (longest match)
  let subject = '';
  for (const candidate of KNOWN_SUBJECTS) {
    if (lower.includes(candidate)) {
      subject = candidate;
      break;
    }
  }

  // Fallback: extract noun phrase before main verb
  if (!subject) {
    const preVerb =
      /^(?:separately,\s*)?(?:the\s+|a\s+|an\s+)?(?:same\s+)?([a-z][a-z0-9\s-]{1,40}?)\s+(?:was|were|is|are|had|have|arrived|departed|left|opened|started|began|ended|closed|carried|occurred|happened|contained|showed|wore)\b/i.exec(
        clause.trim()
      );
    if (preVerb) {
      const tokens = normalizeTokenList(preVerb[1]);
      if (tokens.length > 0) {
        subject = tokens.slice(-2).join(' ');
      }
    }
  }

  // Special case: "I saw the equipment ..." -> subject is equipment
  const obsMatch =
    /\b(?:i|we|witness|clerk|technician|guard|officer)\s+(?:saw|observed|noticed|spotted|found)\s+(?:the\s+|same\s+)?([a-z][a-z0-9\s-]{1,30}?)(?:\s+(?:in|at|on|near|with|was|were)\b|$)/i.exec(
      clause
    );
  if (obsMatch && !subject) {
    const tokens = normalizeTokenList(obsMatch[1]);
    if (tokens.length > 0) subject = tokens.join(' ');
  }

  if (!subject) {
    const tokens = normalizeTokenList(clause);
    subject = tokens.slice(0, 2).join(' ') || 'unspecified_entity';
  }

  // Canonicalize "community workshop registration" -> "registration" for cross-statement matching
  if (subject.includes('registration')) {
    subject = 'registration';
  }

  // Find action verb
  let eventAction = 'state';
  for (const [verb, canonical] of Object.entries(EVENT_VERB_CANONICAL)) {
    const regex = new RegExp(`\\b${verb}\\b`, 'i');
    if (regex.test(lower)) {
      eventAction = canonical;
      break;
    }
  }

  // Treat "saw equipment in X" and "equipment was placed in X" as comparable equipment location observations
  let eventGroupAction = eventAction;
  if (subject === 'equipment' && (eventAction === 'observation' || eventAction === 'placement')) {
    eventGroupAction = 'location_state';
  }
  if (subject === 'registration' && (eventAction === 'opening' || eventAction === 'occurrence')) {
    eventGroupAction = 'registration_event';
  }

  const normalizedSubject = subject.replace(/\s+/g, '_');
  const eventId = `evt:${normalizedSubject}:${eventGroupAction}`;

  return {
    subject,
    eventAction: eventGroupAction,
    eventId,
  };
}

function buildClaim(params: {
  id: string;
  statement: Statement;
  eventId: string;
  subject: string;
  predicate: string;
  object: string;
  attributeType: AttributeType;
  normalizedValue: string;
  originalValue: string;
  startOffset: number;
  endOffset: number;
  confidence: 'high' | 'medium' | 'low';
  method?: ExtractionMethod;
  contextText: string;
  meta?: ClaimMetadata;
}): ExtractedClaim {
  const safeStart = Math.max(0, Math.min(params.startOffset, params.statement.text.length));
  const safeEnd = Math.max(safeStart, Math.min(params.endOffset, params.statement.text.length));
  const exactExcerpt = params.statement.text.slice(safeStart, safeEnd);
  const uncertainty = detectUncertaintyIndicators(params.contextText);

  return {
    id: params.id,
    statementId: params.statement.id,
    eventId: params.eventId,
    subject: params.subject,
    predicate: params.predicate,
    object: params.object,
    attributeType: params.attributeType,
    normalizedValue: params.normalizedValue,
    originalValue: params.originalValue,
    sourceExcerpt: exactExcerpt,
    startOffset: safeStart,
    endOffset: safeEnd,
    extractionConfidence: uncertainty.isApproximate && params.confidence === 'high' ? 'medium' : params.confidence,
    extractionMethod: params.method ?? 'Rule-based parser',
    uncertainty,
    reviewStatus: uncertainty.isApproximate ? 'flagged_ambiguous' : 'unreviewed',
    meta: params.meta,
  };
}

function extractDatesFromSegment(
  seg: TextSegment,
  statement: Statement,
  eventInfo: ReturnType<typeof inferSubjectAndEvent>,
  nextId: () => string
): ExtractedClaim[] {
  const claims: ExtractedClaim[] = [];
  const datePatterns = [
    /\b\d{4}-\d{1,2}-\d{1,2}\b/g,
    /\b\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec),?\s+\d{4}\b/gi,
    /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}\b/gi,
    /\b\d{1,2}\/\d{1,2}\/\d{4}\b/g,
  ];

  const seenRanges = new Set<string>();
  for (const pat of datePatterns) {
    pat.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = pat.exec(seg.text)) !== null) {
      const key = `${m.index}:${m[0].length}`;
      if (seenRanges.has(key)) continue;
      seenRanges.add(key);

      const parsed = normalizeDateString(m[0]);
      if (!parsed) continue;

      claims.push(
        buildClaim({
          id: nextId(),
          statement,
          eventId: eventInfo.eventId,
          subject: eventInfo.subject,
          predicate: 'occurred_on_date',
          object: parsed.isoDate,
          attributeType: 'temporal',
          normalizedValue: `date:${parsed.isoDate}`,
          originalValue: m[0],
          startOffset: seg.startOffset,
          endOffset: seg.endOffset,
          confidence: parsed.ambiguous ? 'medium' : 'high',
          contextText: seg.text,
          meta: {
            isoDate: parsed.isoDate,
            eventAction: eventInfo.eventAction,
          },
        })
      );
    }
  }

  return claims;
}

function extractTimesFromSegment(
  seg: TextSegment,
  statement: Statement,
  eventInfo: ReturnType<typeof inferSubjectAndEvent>,
  nextId: () => string
): ExtractedClaim[] {
  const claims: ExtractedClaim[] = [];
  const timePatterns = [
    /\b\d{1,2}(?::\d{2})?\s*(?:a\.?m\.?|p\.?m\.?)\b/gi,
    /\b(?:[01]?\d|2[0-3]):[0-5]\d\b(?!\s*(?:a\.?m\.?|p\.?m\.?))/gi,
  ];

  const matchedOffsets: Array<[number, number]> = [];

  for (const pat of timePatterns) {
    pat.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = pat.exec(seg.text)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      if (matchedOffsets.some(([s, e]) => start >= s && end <= e)) continue;
      matchedOffsets.push([start, end]);

      const contextStart = Math.max(0, start - 32);
      const contextWindow = seg.text.slice(contextStart, Math.min(seg.text.length, end + 15));
      const parsed = normalizeTimeString(m[0], contextWindow);
      if (!parsed) continue;

      claims.push(
        buildClaim({
          id: nextId(),
          statement,
          eventId: eventInfo.eventId,
          subject: eventInfo.subject,
          predicate: 'occurred_at_time',
          object: parsed.formatted24h,
          attributeType: 'temporal',
          normalizedValue: `time:${parsed.formatted24h}`,
          originalValue: m[0],
          startOffset: seg.startOffset,
          endOffset: seg.endOffset,
          confidence: parsed.isApproximate ? 'medium' : 'high',
          contextText: contextWindow,
          meta: {
            minutesFromMidnight: parsed.minutesFromMidnight,
            timeRangeMinutes: parsed.rangeMinutes,
            eventAction: eventInfo.eventAction,
          },
        })
      );
    }
  }

  // Vague time-of-day fallback when no explicit clock time was extracted
  if (claims.length === 0) {
    const vagueRegex = /\b(?:in the\s+)?(morning|afternoon|evening|night|noon|midnight)\b/i;
    const vagueMatch = vagueRegex.exec(seg.text);
    if (vagueMatch) {
      const period = vagueMatch[1].toLowerCase();
      const rangeMap: Record<string, [number, number]> = {
        morning: [360, 720],
        noon: [705, 735],
        afternoon: [720, 1020],
        evening: [1020, 1260],
        night: [1260, 1439],
        midnight: [0, 30],
      };
      const range = rangeMap[period] ?? [0, 1439];
      claims.push(
        buildClaim({
          id: nextId(),
          statement,
          eventId: eventInfo.eventId,
          subject: eventInfo.subject,
          predicate: 'occurred_at_vague_time',
          object: period,
          attributeType: 'temporal',
          normalizedValue: `vague_time:${period}`,
          originalValue: vagueMatch[0],
          startOffset: seg.startOffset,
          endOffset: seg.endOffset,
          confidence: 'low',
          contextText: `approximately ${seg.text}`,
          meta: {
            timeRangeMinutes: range,
            eventAction: eventInfo.eventAction,
            missingFields: ['exact_clock_time'],
          },
        })
      );
    }
  }

  return claims;
}

function extractLocationsFromSegment(
  seg: TextSegment,
  statement: Statement,
  eventInfo: ReturnType<typeof inferSubjectAndEvent>,
  nextId: () => string
): ExtractedClaim[] {
  const claims: ExtractedClaim[] = [];
  const seenCanon = new Set<string>();

  // 1. Check explicit known alias substrings first
  const lower = seg.text.toLowerCase();
  for (const alias of Object.keys(KNOWN_LOCATION_ALIASES)) {
    const idx = lower.indexOf(alias);
    if (idx !== -1) {
      const orig = seg.text.slice(idx, idx + alias.length);
      const norm = normalizeLocation(orig);
      if (!seenCanon.has(norm.canonical)) {
        seenCanon.add(norm.canonical);
        claims.push(
          buildClaim({
            id: nextId(),
            statement,
            eventId: eventInfo.eventId,
            subject: eventInfo.subject,
            predicate: 'located_at',
            object: norm.display,
            attributeType: 'spatial',
            normalizedValue: `loc:${norm.canonical}`,
            originalValue: orig,
            startOffset: seg.startOffset,
            endOffset: seg.endOffset,
            confidence: 'high',
            contextText: seg.text,
            meta: {
              canonicalLocation: norm.canonical,
              eventAction: eventInfo.eventAction,
            },
          })
        );
      }
    }
  }

  // 2. Pattern-based location extraction: "at/in/to/near/inside <Proper/Location Phrase>"
  const locRegex =
    /\b(?:at|in|inside|near|to|from)\s+(?:the\s+)?([A-Z][A-Za-z0-9-]*(?:\s+[A-Z0-9][A-Za-z0-9-]*){0,3}|(?:stage area|loading bay \d+|storage room [a-z0-9]+|room [a-z0-9]+|warehouse [a-z0-9]+|hall [a-z0-9]+|gate [a-z0-9]+))/g;
  let m: RegExpExecArray | null;
  while ((m = locRegex.exec(seg.text)) !== null) {
    const candidate = m[1].trim();
    // Skip month names or time phrases
    if (
      /^(January|February|March|April|May|June|July|August|September|October|November|December|AM|PM|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)$/i.test(
        candidate
      )
    ) {
      continue;
    }
    const norm = normalizeLocation(candidate);
    if (!norm.canonical || seenCanon.has(norm.canonical)) continue;
    seenCanon.add(norm.canonical);
    claims.push(
      buildClaim({
        id: nextId(),
        statement,
        eventId: eventInfo.eventId,
        subject: eventInfo.subject,
        predicate: 'located_at',
        object: norm.display,
        attributeType: 'spatial',
        normalizedValue: `loc:${norm.canonical}`,
        originalValue: candidate,
        startOffset: seg.startOffset,
        endOffset: seg.endOffset,
        confidence: norm.usedKnownAlias ? 'high' : 'medium',
        contextText: seg.text,
        meta: {
          canonicalLocation: norm.canonical,
          eventAction: eventInfo.eventAction,
        },
      })
    );
  }

  return claims;
}

function extractQuantitiesFromSegment(
  seg: TextSegment,
  statement: Statement,
  eventInfo: ReturnType<typeof inferSubjectAndEvent>,
  nextId: () => string
): ExtractedClaim[] {
  const claims: ExtractedClaim[] = [];
  const qtyRegex =
    /\b(\d+(?:,\d{3})*(?:\.\d+)?|zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty(?:[-\s](?:one|two|three|four|five|six|seven|eight|nine))?|thirty(?:[-\s](?:one|two|three|four|five|six|seven|eight|nine))?|forty(?:[-\s](?:one|two|three|four|five|six|seven|eight|nine))?|fifty|sixty|seventy|eighty|ninety)\s+(boxes|box|crates|crate|packages|package|chairs|chair|banners|banner|items|item|units|unit|bags|bag|files|file|laptops|laptop|people|person|attendees|attendee|kilograms|kilogram|kg|grams|gram|g|kilometers|kilometer|km|meters|meter|m|hours|hour|hrs|hr|minutes|minute|mins|min)\b/gi;

  let m: RegExpExecArray | null;
  while ((m = qtyRegex.exec(seg.text)) !== null) {
    const contextStart = Math.max(0, m.index - 24);
    const contextWindow = seg.text.slice(contextStart, m.index + m[0].length);
    const parsed = normalizeQuantityExpression(m[1], m[2], contextWindow);
    if (!parsed) continue;

    claims.push(
      buildClaim({
        id: nextId(),
        statement,
        eventId: eventInfo.eventId,
        subject: eventInfo.subject,
        predicate: 'has_quantity',
        object: `${parsed.value} ${parsed.canonicalUnit}`,
        attributeType: 'quantitative',
        normalizedValue: `qty:${parsed.baseValue}:${parsed.baseUnit}`,
        originalValue: m[0],
        startOffset: seg.startOffset,
        endOffset: seg.endOffset,
        confidence: parsed.isApproximate ? 'medium' : 'high',
        contextText: contextWindow,
        meta: {
          numericValue: parsed.baseValue,
          unit: parsed.baseUnit,
          countedItem: parsed.canonicalUnit,
          eventAction: eventInfo.eventAction,
        },
      })
    );
  }

  return claims;
}

function extractSequencesFromSegment(
  seg: TextSegment,
  statement: Statement,
  eventInfo: ReturnType<typeof inferSubjectAndEvent>,
  nextId: () => string
): ExtractedClaim[] {
  const claims: ExtractedClaim[] = [];

  // Pattern 1: "<A> happened/occurred/took place before/after <B>"
  const seqPattern =
    /\b(?:the\s+)?([a-z][a-z0-9\s-]{2,28}?)\s+(?:happened|occurred|took place|was done|completed|started)\s+(before|prior to|after|following)\s+(?:the\s+)?([a-z][a-z0-9\s-]{2,28})\b/i;
  let m = seqPattern.exec(seg.text);
  if (m) {
    const actionA = normalizeTokenList(m[1]).join('_') || m[1].trim().toLowerCase();
    const relation = m[2].toLowerCase();
    const actionB = normalizeTokenList(m[3]).join('_') || m[3].trim().toLowerCase();
    const isBefore = relation === 'before' || relation === 'prior to';
    const beforeEv = isBefore ? actionA : actionB;
    const afterEv = isBefore ? actionB : actionA;
    const sortedPair = [beforeEv, afterEv].sort().join('__');

    claims.push(
      buildClaim({
        id: nextId(),
        statement,
        eventId: `seq:${sortedPair}`,
        subject: `${beforeEv} / ${afterEv}`,
        predicate: 'precedes',
        object: `${beforeEv} before ${afterEv}`,
        attributeType: 'event_sequence',
        normalizedValue: `seq:${beforeEv}<${afterEv}`,
        originalValue: m[0],
        startOffset: seg.startOffset,
        endOffset: seg.endOffset,
        confidence: 'high',
        contextText: seg.text,
        meta: {
          sequenceBefore: beforeEv,
          sequenceAfter: afterEv,
        },
      })
    );
    return claims;
  }

  // Pattern 2: "before <B>, <A>" or "after <B>, <A>"
  const leadSeq =
    /^(before|prior to|after|following)\s+(?:the\s+)?([a-z][a-z0-9\s-]{2,24}),\s+(?:the\s+)?([a-z][a-z0-9\s-]{2,30})/i;
  m = leadSeq.exec(seg.text);
  if (m) {
    const relation = m[1].toLowerCase();
    const ev1 = normalizeTokenList(m[2]).join('_');
    const ev2 = normalizeTokenList(m[3]).slice(0, 2).join('_');
    if (ev1 && ev2) {
      const isBefore = relation === 'before' || relation === 'prior to';
      const beforeEv = isBefore ? ev2 : ev1;
      const afterEv = isBefore ? ev1 : ev2;
      const sortedPair = [beforeEv, afterEv].sort().join('__');

      claims.push(
        buildClaim({
          id: nextId(),
          statement,
          eventId: `seq:${sortedPair}`,
          subject: `${beforeEv} / ${afterEv}`,
          predicate: 'precedes',
          object: `${beforeEv} before ${afterEv}`,
          attributeType: 'event_sequence',
          normalizedValue: `seq:${beforeEv}<${afterEv}`,
          originalValue: m[0],
          startOffset: seg.startOffset,
          endOffset: seg.endOffset,
          confidence: 'medium',
          contextText: seg.text,
          meta: {
            sequenceBefore: beforeEv,
            sequenceAfter: afterEv,
          },
        })
      );
    }
  }

  return claims;
}

function extractNegationAndAttributesFromSegment(
  seg: TextSegment,
  statement: Statement,
  eventInfo: ReturnType<typeof inferSubjectAndEvent>,
  nextId: () => string
): ExtractedClaim[] {
  const claims: ExtractedClaim[] = [];

  // 1. State/Negation assertions: "<Subject> was/were [not] <state>"
  const stateRegex =
    /\b(?:the\s+)?([a-z][a-z0-9\s-]{1,25}?)\s+(was|were|is|are)\s+(not\s+)?(working(?:\s+properly)?|functional|operational|damaged|broken|locked|unlocked|open|closed|sealed|present|missing|empty|full|available|cancelled|canceled|completed)\b/i;
  const stateMatch = stateRegex.exec(seg.text);
  if (stateMatch) {
    const subjTokens = normalizeTokenList(stateMatch[1]);
    const subj = subjTokens.slice(-2).join('_') || eventInfo.subject.replace(/\s+/g, '_');
    const isNegated = Boolean(stateMatch[3]);
    const rawState = stateMatch[4].toLowerCase().replace(/\s+/g, '_');

    claims.push(
      buildClaim({
        id: nextId(),
        statement,
        eventId: `state:${subj}:${rawState}`,
        subject: subj.replace(/_/g, ' '),
        predicate: isNegated ? 'is_not_in_state' : 'is_in_state',
        object: rawState.replace(/_/g, ' '),
        attributeType: 'negation',
        normalizedValue: `polarity:${subj}:${rawState}:${isNegated ? 'negated' : 'affirmed'}`,
        originalValue: stateMatch[0],
        startOffset: seg.startOffset,
        endOffset: seg.endOffset,
        confidence: 'high',
        contextText: seg.text,
        meta: {
          polarity: isNegated ? 'negated' : 'affirmed',
          attributeKey: rawState,
        },
      })
    );
  }

  // 1b. Action-verb negation vs affirmation: "<Subject> [did not / didn't / never] <action>"
  const actionPolarityRegex =
    /^(?:the\s+)?([a-z][a-z0-9\s-]{1,28}?)\s+(?:(did not|didn't|never)\s+)?(arrive|arrived|enter|entered|exit|exited|attend|attended|sign|signed|lock|locked|deliver|delivered)\b/i;
  const actionMatch = actionPolarityRegex.exec(seg.text);
  if (actionMatch && !stateMatch) {
    const subjTokens = normalizeTokenList(actionMatch[1]);
    const subj = subjTokens.slice(-2).join('_') || eventInfo.subject.replace(/\s+/g, '_');
    const isNegated = Boolean(actionMatch[2]);
    const verbCanon = EVENT_VERB_CANONICAL[actionMatch[3].toLowerCase()] ?? actionMatch[3].toLowerCase();

    if (subj && subj !== 'unspecified_entity') {
      claims.push(
        buildClaim({
          id: nextId(),
          statement,
          eventId: `action:${subj}:${verbCanon}`,
          subject: subj.replace(/_/g, ' '),
          predicate: isNegated ? 'did_not_perform' : 'performed',
          object: verbCanon,
          attributeType: 'negation',
          normalizedValue: `polarity:${subj}:${verbCanon}:${isNegated ? 'negated' : 'affirmed'}`,
          originalValue: actionMatch[0],
          startOffset: seg.startOffset,
          endOffset: seg.endOffset,
          confidence: 'medium',
          contextText: seg.text,
          meta: {
            polarity: isNegated ? 'negated' : 'affirmed',
            attributeKey: verbCanon,
          },
        })
      );
    }
  }

  // 2. Color / physical attribute descriptions: "<Subject> was/had <color/material> <noun?>"
  const attrRegex =
    /\b(?:the\s+)?([a-z][a-z0-9\s-]{1,25}?)\s+(?:was|were|had|wore)\s+(?:a\s+|an\s+)?(red|blue|green|black|white|yellow|silver|grey|gray|brown|orange|metal|wooden|plastic|glass|heavy|light|large|small)\b(?:\s+([a-z]+))?/i;
  const attrMatch = attrRegex.exec(seg.text);
  if (attrMatch) {
    const subj = normalizeTokenList(attrMatch[1]).slice(-2).join('_') || eventInfo.subject.replace(/\s+/g, '_');
    const attrVal = attrMatch[2].toLowerCase();
    const noun = attrMatch[3] ? attrMatch[3].toLowerCase() : 'appearance';
    const attrKey = noun === 'appearance' ? 'color_or_material' : noun;

    claims.push(
      buildClaim({
        id: nextId(),
        statement,
        eventId: `attr:${subj}:${attrKey}`,
        subject: subj.replace(/_/g, ' '),
        predicate: `has_${attrKey}`,
        object: attrVal,
        attributeType: 'entity_attribute',
        normalizedValue: `attr:${subj}:${attrKey}:${attrVal}`,
        originalValue: attrMatch[0],
        startOffset: seg.startOffset,
        endOffset: seg.endOffset,
        confidence: 'high',
        contextText: seg.text,
        meta: {
          attributeKey: attrKey,
          attributeValue: attrVal,
        },
      })
    );
  }

  // 3. Fictional person / role identifiers: "Officer X", "Supervisor X", "Witness X", "Clerk X", "Technician X"
  const personRegex =
    /\b(Officer|Supervisor|Witness|Clerk|Technician|Coordinator|Manager|Inspector|Driver|Organizer|Helper)\s+([A-Z][a-zA-Z0-9-]*)\b/g;
  let pm: RegExpExecArray | null;
  while ((pm = personRegex.exec(seg.text)) !== null) {
    const fullPerson = `${pm[1]} ${pm[2]}`;
    claims.push(
      buildClaim({
        id: nextId(),
        statement,
        eventId: eventInfo.eventId,
        subject: fullPerson,
        predicate: 'mentioned_identifier',
        object: eventInfo.subject,
        attributeType: 'person',
        normalizedValue: `person:${fullPerson.toLowerCase().replace(/\s+/g, '_')}`,
        originalValue: fullPerson,
        startOffset: seg.startOffset,
        endOffset: seg.endOffset,
        confidence: 'high',
        contextText: seg.text,
      })
    );
  }

  return claims;
}

export function extractClaimsFromStatement(statement: Statement): ExtractedClaim[] {
  const segments = splitIntoSegments(statement.text);
  const claims: ExtractedClaim[] = [];
  let seq = 1;
  const nextId = () => `${statement.id}-clm-${seq++}`;

  for (const seg of segments) {
    const eventInfo = inferSubjectAndEvent(seg.text);

    const dateClaims = extractDatesFromSegment(seg, statement, eventInfo, nextId);
    const timeClaims = extractTimesFromSegment(seg, statement, eventInfo, nextId);
    const locClaims = extractLocationsFromSegment(seg, statement, eventInfo, nextId);
    const qtyClaims = extractQuantitiesFromSegment(seg, statement, eventInfo, nextId);
    const seqClaims = extractSequencesFromSegment(seg, statement, eventInfo, nextId);
    const attrNegClaims = extractNegationAndAttributesFromSegment(seg, statement, eventInfo, nextId);

    claims.push(
      ...dateClaims,
      ...timeClaims,
      ...locClaims,
      ...qtyClaims,
      ...seqClaims,
      ...attrNegClaims
    );
  }

  return claims;
}

export function extractClaimsFromStatements(statements: Statement[]): ExtractedClaim[] {
  return statements.flatMap((s) => extractClaimsFromStatement(s));
}
