export interface NormalizedDate {
  isoDate: string;
  display: string;
  ambiguous: boolean;
}

export interface NormalizedTime {
  minutesFromMidnight: number;
  formatted24h: string;
  isApproximate: boolean;
  rangeMinutes: [number, number];
  indicators: string[];
}

export interface NormalizedQuantity {
  value: number;
  canonicalUnit: string;
  baseValue: number;
  baseUnit: string;
  isApproximate: boolean;
  indicators: string[];
}

export const APPROXIMATION_PATTERNS: RegExp[] = [
  /\bapproximately\b/gi,
  /\bapprox\.?\b/gi,
  /\baround\b/gi,
  /\babout\b/gi,
  /\broughly\b/gi,
  /\bnearly\b/gi,
  /\bmaybe\b/gi,
  /\bperhaps\b/gi,
  /\bpossibly\b/gi,
  /\bi think\b/gi,
  /\bi believe\b/gi,
  /\bprobably\b/gi,
  /\bseems\b/gi,
  /\bmight\b/gi,
];

export const NEGATION_PATTERNS: RegExp[] = [
  /\bnot\b/gi,
  /\bnever\b/gi,
  /\bdidn't\b/gi,
  /\bwasn't\b/gi,
  /\bweren't\b/gi,
  /\bisn't\b/gi,
  /\baren't\b/gi,
  /\bcan't\b/gi,
  /\bcannot\b/gi,
  /\bno\b/gi,
  /\bnone\b/gi,
  /\bwithout\b/gi,
  /\bfailed to\b/gi,
];

const MONTHS: Record<string, number> = {
  january: 1,
  jan: 1,
  february: 2,
  feb: 2,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  may: 5,
  june: 6,
  jun: 6,
  july: 7,
  jul: 7,
  august: 8,
  aug: 8,
  september: 9,
  sep: 9,
  sept: 9,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  december: 12,
  dec: 12,
};

const NUMBER_WORDS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
  hundred: 100,
};

export const KNOWN_LOCATION_ALIASES: Record<string, string> = {
  'main hall': 'main_hall',
  'central hall': 'main_hall',
  'main auditorium': 'main_hall',
  'warehouse a': 'warehouse_a',
  'wh-a': 'warehouse_a',
  'depot a': 'warehouse_a',
  'warehouse b': 'warehouse_b',
  'wh-b': 'warehouse_b',
  'depot b': 'warehouse_b',
  'warehouse c': 'warehouse_c',
  'storage room a': 'storage_room_a',
  'storeroom a': 'storage_room_a',
  'storage room b': 'storage_room_b',
  'storeroom b': 'storage_room_b',
  'room b': 'storage_room_b',
  'storage room c': 'storage_room_c',
  'storeroom c': 'storage_room_c',
  'room c': 'storage_room_c',
  'north gate': 'north_gate',
  'gate n': 'north_gate',
  'northern gate': 'north_gate',
  'south gate': 'south_gate',
  'gate s': 'south_gate',
  'southern gate': 'south_gate',
  'loading bay 1': 'loading_bay_1',
  'dock 1': 'loading_bay_1',
  'stage area': 'stage_area',
  'main stage': 'stage_area',
};

const UNIT_CANONICAL: Record<string, { canonical: string; baseUnit: string; factor: number }> = {
  box: { canonical: 'box', baseUnit: 'box', factor: 1 },
  boxes: { canonical: 'box', baseUnit: 'box', factor: 1 },
  crate: { canonical: 'crate', baseUnit: 'crate', factor: 1 },
  crates: { canonical: 'crate', baseUnit: 'crate', factor: 1 },
  package: { canonical: 'package', baseUnit: 'package', factor: 1 },
  packages: { canonical: 'package', baseUnit: 'package', factor: 1 },
  chair: { canonical: 'chair', baseUnit: 'chair', factor: 1 },
  chairs: { canonical: 'chair', baseUnit: 'chair', factor: 1 },
  banner: { canonical: 'banner', baseUnit: 'banner', factor: 1 },
  banners: { canonical: 'banner', baseUnit: 'banner', factor: 1 },
  item: { canonical: 'item', baseUnit: 'item', factor: 1 },
  items: { canonical: 'item', baseUnit: 'item', factor: 1 },
  unit: { canonical: 'unit', baseUnit: 'unit', factor: 1 },
  units: { canonical: 'unit', baseUnit: 'unit', factor: 1 },
  bag: { canonical: 'bag', baseUnit: 'bag', factor: 1 },
  bags: { canonical: 'bag', baseUnit: 'bag', factor: 1 },
  file: { canonical: 'file', baseUnit: 'file', factor: 1 },
  files: { canonical: 'file', baseUnit: 'file', factor: 1 },
  laptop: { canonical: 'laptop', baseUnit: 'laptop', factor: 1 },
  laptops: { canonical: 'laptop', baseUnit: 'laptop', factor: 1 },
  person: { canonical: 'person', baseUnit: 'person', factor: 1 },
  people: { canonical: 'person', baseUnit: 'person', factor: 1 },
  attendee: { canonical: 'attendee', baseUnit: 'attendee', factor: 1 },
  attendees: { canonical: 'attendee', baseUnit: 'attendee', factor: 1 },
  kg: { canonical: 'kg', baseUnit: 'g', factor: 1000 },
  kilogram: { canonical: 'kg', baseUnit: 'g', factor: 1000 },
  kilograms: { canonical: 'kg', baseUnit: 'g', factor: 1000 },
  g: { canonical: 'g', baseUnit: 'g', factor: 1 },
  gram: { canonical: 'g', baseUnit: 'g', factor: 1 },
  grams: { canonical: 'g', baseUnit: 'g', factor: 1 },
  km: { canonical: 'km', baseUnit: 'm', factor: 1000 },
  kilometer: { canonical: 'km', baseUnit: 'm', factor: 1000 },
  kilometers: { canonical: 'km', baseUnit: 'm', factor: 1000 },
  m: { canonical: 'm', baseUnit: 'm', factor: 1 },
  meter: { canonical: 'm', baseUnit: 'm', factor: 1 },
  meters: { canonical: 'm', baseUnit: 'm', factor: 1 },
  hour: { canonical: 'hour', baseUnit: 'minute', factor: 60 },
  hours: { canonical: 'hour', baseUnit: 'minute', factor: 60 },
  hr: { canonical: 'hour', baseUnit: 'minute', factor: 60 },
  hrs: { canonical: 'hour', baseUnit: 'minute', factor: 60 },
  minute: { canonical: 'minute', baseUnit: 'minute', factor: 1 },
  minutes: { canonical: 'minute', baseUnit: 'minute', factor: 1 },
  min: { canonical: 'minute', baseUnit: 'minute', factor: 1 },
  mins: { canonical: 'minute', baseUnit: 'minute', factor: 1 },
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function detectUncertaintyIndicators(text: string): {
  isApproximate: boolean;
  isNegated: boolean;
  indicators: string[];
} {
  const found = new Set<string>();
  let isApproximate = false;
  let isNegated = false;

  for (const pat of APPROXIMATION_PATTERNS) {
    pat.lastIndex = 0;
    const matches = text.match(pat);
    if (matches) {
      isApproximate = true;
      for (const m of matches) found.add(m.toLowerCase());
    }
  }

  for (const pat of NEGATION_PATTERNS) {
    pat.lastIndex = 0;
    const matches = text.match(pat);
    if (matches) {
      isNegated = true;
      for (const m of matches) found.add(m.toLowerCase());
    }
  }

  return {
    isApproximate,
    isNegated,
    indicators: Array.from(found),
  };
}

export function normalizeDateString(raw: string): NormalizedDate | null {
  const trimmed = raw.trim();

  // 1. YYYY-MM-DD
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const iso = `${year}-${pad2(month)}-${pad2(day)}`;
      return { isoDate: iso, display: iso, ambiguous: false };
    }
  }

  // 2. DD Month YYYY (e.g., 15 December 2026)
  m = /^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/.exec(trimmed);
  if (m) {
    const day = Number(m[1]);
    const month = MONTHS[m[2].toLowerCase()];
    const year = Number(m[3]);
    if (month && day >= 1 && day <= 31) {
      const iso = `${year}-${pad2(month)}-${pad2(day)}`;
      return { isoDate: iso, display: iso, ambiguous: false };
    }
  }

  // 3. Month DD, YYYY (e.g., December 15, 2026)
  m = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(trimmed);
  if (m) {
    const month = MONTHS[m[1].toLowerCase()];
    const day = Number(m[2]);
    const year = Number(m[3]);
    if (month && day >= 1 && day <= 31) {
      const iso = `${year}-${pad2(month)}-${pad2(day)}`;
      return { isoDate: iso, display: iso, ambiguous: false };
    }
  }

  // 4. DD/MM/YYYY or MM/DD/YYYY
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const year = Number(m[3]);
    if (a > 12 && a <= 31 && b >= 1 && b <= 12) {
      const iso = `${year}-${pad2(b)}-${pad2(a)}`;
      return { isoDate: iso, display: iso, ambiguous: false };
    }
    if (b > 12 && b <= 31 && a >= 1 && a <= 12) {
      const iso = `${year}-${pad2(a)}-${pad2(b)}`;
      return { isoDate: iso, display: iso, ambiguous: false };
    }
    if (a >= 1 && a <= 12 && b >= 1 && b <= 12) {
      // Assume DD/MM/YYYY in Indian/ISO convention, but mark ambiguous
      const iso = `${year}-${pad2(b)}-${pad2(a)}`;
      return { isoDate: iso, display: `${iso} (ambiguous DD/MM)`, ambiguous: true };
    }
  }

  return null;
}

export function formatMinutes24h(minutes: number): string {
  const clamped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function normalizeTimeString(
  raw: string,
  contextAround = ''
): NormalizedTime | null {
  const cleaned = raw.trim().toLowerCase();
  const uncertainty = detectUncertaintyIndicators(`${contextAround} ${cleaned}`);

  // 12-hour format: 10:30 AM, 4 PM, 9:05am
  let m = /^(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)$/i.exec(cleaned);
  if (m) {
    let hour = Number(m[1]);
    const minute = m[2] ? Number(m[2]) : 0;
    const period = m[3].replace(/\./g, '').toLowerCase();
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
    if (period === 'pm' && hour !== 12) hour += 12;
    if (period === 'am' && hour === 12) hour = 0;
    const total = hour * 60 + minute;
    const delta = uncertainty.isApproximate ? 15 : 0;
    return {
      minutesFromMidnight: total,
      formatted24h: formatMinutes24h(total),
      isApproximate: uncertainty.isApproximate,
      rangeMinutes: [Math.max(0, total - delta), Math.min(1439, total + delta)],
      indicators: uncertainty.indicators,
    };
  }

  // 24-hour format: 16:00, 09:30
  m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(cleaned);
  if (m) {
    const hour = Number(m[1]);
    const minute = Number(m[2]);
    const total = hour * 60 + minute;
    const delta = uncertainty.isApproximate ? 15 : 0;
    return {
      minutesFromMidnight: total,
      formatted24h: formatMinutes24h(total),
      isApproximate: uncertainty.isApproximate,
      rangeMinutes: [Math.max(0, total - delta), Math.min(1439, total + delta)],
      indicators: uncertainty.indicators,
    };
  }

  return null;
}

export function normalizeNumberToken(token: string): number | null {
  const cleaned = token.trim().toLowerCase().replace(/,/g, '');
  if (/^\d+(?:\.\d+)?$/.test(cleaned)) {
    return Number(cleaned);
  }
  if (cleaned in NUMBER_WORDS) {
    return NUMBER_WORDS[cleaned];
  }
  // Hyphenated or space-separated two-word number like "twenty-five" or "twenty five"
  const parts = cleaned.split(/[\s-]+/).filter(Boolean);
  if (parts.length === 2 && parts[0] in NUMBER_WORDS && parts[1] in NUMBER_WORDS) {
    if (parts[1] === 'hundred') {
      return NUMBER_WORDS[parts[0]] * 100;
    }
    return NUMBER_WORDS[parts[0]] + NUMBER_WORDS[parts[1]];
  }
  return null;
}

export function normalizeQuantityExpression(
  numberToken: string,
  unitToken: string,
  contextAround = ''
): NormalizedQuantity | null {
  const numeric = normalizeNumberToken(numberToken);
  if (numeric === null || Number.isNaN(numeric)) return null;

  const lowerUnit = unitToken.trim().toLowerCase();
  const mapped = UNIT_CANONICAL[lowerUnit] ?? {
    canonical: lowerUnit.replace(/s$/, ''),
    baseUnit: lowerUnit.replace(/s$/, ''),
    factor: 1,
  };

  const uncertainty = detectUncertaintyIndicators(contextAround);
  return {
    value: numeric,
    canonicalUnit: mapped.canonical,
    baseValue: numeric * mapped.factor,
    baseUnit: mapped.baseUnit,
    isApproximate: uncertainty.isApproximate,
    indicators: uncertainty.indicators,
  };
}

export function normalizeLocation(raw: string): {
  canonical: string;
  display: string;
  usedKnownAlias: boolean;
} {
  const cleaned = raw
    .trim()
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/[.,;!?]+$/, '')
    .replace(/\s+/g, ' ');
  const lower = cleaned.toLowerCase();

  if (lower in KNOWN_LOCATION_ALIASES) {
    return {
      canonical: KNOWN_LOCATION_ALIASES[lower],
      display: KNOWN_LOCATION_ALIASES[lower].replace(/_/g, ' '),
      usedKnownAlias: true,
    };
  }

  return {
    canonical: lower.replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''),
    display: cleaned,
    usedKnownAlias: false,
  };
}
