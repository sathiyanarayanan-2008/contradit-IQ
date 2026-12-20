# ContradictIQ AI — Extraction & Contradiction Detection Methodology

## 1. Normalization (`src/engine/normalizers.ts`)

- **Dates**: Normalizes ISO (`2026-12-15`), `DD Month YYYY` (`15 December 2026`), `Month DD, YYYY` (`December 15, 2026`), and `DD/MM/YYYY` into canonical `YYYY-MM-DD` strings. Ambiguous `DD/MM` vs `MM/DD` inputs (`<= 12`) are marked `ambiguous: true`.
- **Times**: Normalizes 12-hour (`10:30 AM`, `4:00 PM`) and 24-hour (`16:00`) clock expressions into `minutesFromMidnight` and `HH:MM` 24-hour strings.
- **Approximation Windows**: Expressions near uncertainty markers (`approximately`, `around`, `about`, `roughly`, `nearly`, `maybe`, `I think`) receive a transparent `+/- 15 minute` heuristic review window (`timeRangeMinutes`).
- **Quantities & Units**: Normalizes numeric digits and number words (`forty`, `twenty-five`) and converts compatible units (`1 kg` -> `1000 g`, `1 hour` -> `60 minute`, `1 km` -> `1000 m`).
- **Location Aliases**: Maps only explicitly registered aliases (e.g., `Main Hall` <-> `Central Hall` -> `main_hall`, `North Gate` <-> `Gate N` -> `north_gate`). Unknown locations are never guessed as aliases.

## 2. Grounded Fact Extraction (`src/engine/extractor.ts`)

Each statement is segmented into sentences and clauses while preserving exact character offsets:
- Invariant: `statement.text.slice(claim.startOffset, claim.endOffset) === claim.sourceExcerpt`
- Every claim records `extractionMethod` (`Rule-based parser`, `Optional AI model`, or `Manual reviewer`) and `uncertainty` flags.

## 3. Event & Entity Matching (`src/engine/matcher.ts`)

Claims are **never** compared merely because their values differ. `matchClaimsForComparison` requires:
1. Different source statements (`claimA.statementId !== claimB.statementId`).
2. Matching `attributeType` and compatible predicate class (dates only with dates, times with times).
3. Shared `eventId` or canonicalized subject + compatible action (e.g., `equipment` placement vs `saw equipment`, `registration` opening vs occurrence).
4. Identical unordered event pairs for `event_sequence`, and identical `(subject, attributeKey)` for `negation` and `entity_attribute`.

## 4. Comparison Rules (`src/engine/comparator.ts`)

| Category | Rule IDs | Outcome Logic |
| --- | --- | --- |
| Temporal (Date) | `RULE-TMP-DATE-01..02` | Exact ISO match -> `Compatible`; differing ISO dates -> `Potential inconsistency` |
| Temporal (Time) | `RULE-TMP-TIME-01..07` | 0 min diff -> `Compatible`; overlapping approximate +/- 15 min window -> `Compatible`; vague time-of-day overlap -> `Compatible` or `Insufficient information`; non-overlapping clock times -> `Potential` / `Possible inconsistency` |
| Spatial | `RULE-SPA-01..03` | Identical canonical location -> `Compatible`; differing locations -> `Potential` (or `Possible` if approximate) |
| Quantitative | `RULE-QTY-01..04` | Identical base unit & value -> `Compatible`; <= 10% difference with approximation -> `Possible inconsistency`; differing exact counts -> `Potential inconsistency` |
| Event Sequence | `RULE-SEQ-01..03` | Same `before`->`after` order -> `Compatible`; inverted order -> `Potential inconsistency` |
| Explicit Negation | `RULE-NEG-01..03` | Same polarity -> `Compatible`; `affirmed` vs `negated` -> `Potential inconsistency` |
| Entity Attribute | `RULE-ATT-01..02` | Same attribute value -> `Compatible`; differing values -> `Potential inconsistency` |

## 5. Known Limitations

- Heuristic +/- 15-minute windows and 10% approximate quantity tolerances are deterministic review aids, **not** calibrated statistical probabilities.
- Complex nested subordinate clauses, pronouns across multi-paragraph discourse, or domain idioms outside the rule patterns may not be linked automatically and should be reviewed or manually corrected in the Analysis workspace.
