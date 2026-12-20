# Testing & Benchmark Documentation

> **Disclaimer:** Performance on synthetic fictional test cases does not establish real-world forensic accuracy.

## 1. Automated Unit Tests (Vitest)

Location: [tests/unit/engine.test.ts](file:///c:/Users/Administrator/Desktop/contradit-IQ/tests/unit/engine.test.ts)

Covered areas:
- Date normalization (`YYYY-MM-DD`, `DD Month YYYY`, `Month DD, YYYY`, `DD/MM/YYYY`)
- Time normalization (12-hour AM/PM, 24-hour, approximate `+/- 15 min` windows)
- Number word normalization & unit conversion (`1 kg` vs `1000 grams`)
- Known location alias matching (`Main Hall` <-> `Central Hall`) and distinct room differentiation
- Temporal, Spatial, Quantitative, Entity Attribute, Event Sequence, and Explicit Negation comparisons
- False-positive prevention on unrelated events (`refreshments` vs `evening cleanup`)
- Missing information detection (vague time phrases and unquantified items)
- Exact source excerpt & offset grounding invariant (`text.slice(startOffset, endOffset) === sourceExcerpt`)
- Rejection of ungrounded AI-generated claims (`validateAndGroundAiClaim`)
- Zod input validation, file extension/MIME validation, duplicate statement detection, SHA-256 verification
- Grounded assistant queries, citation verification, and refusal of guilt/credibility queries

Command:
```bash
npm test
```

## 2. Synthetic Benchmark Suite

Location: [src/engine/benchmark.ts](file:///c:/Users/Administrator/Desktop/contradit-IQ/src/engine/benchmark.ts) & [scripts/run-benchmark.ts](file:///c:/Users/Administrator/Desktop/contradit-IQ/scripts/run-benchmark.ts)

Evaluates 8 labeled fictional scenarios (5 positive contradiction cases across all 6 categories, 3 negative false-positive-prevention cases) against the real analysis pipeline (`runFullCaseAnalysis`).

Command:
```bash
npm run benchmark
```

## 3. End-to-End Tests (Playwright)

Location: [tests/e2e/investigation.spec.ts](file:///c:/Users/Administrator/Desktop/contradit-IQ/tests/e2e/investigation.spec.ts)

Verifies the complete workflow against the production server:
1. Landing page & persistent disclaimers
2. Loading Demo Case 1
3. Statement ingestion view + invalid short-statement error handling
4. Running extraction & comparison engine
5. Side-by-side comparison workspace + highlighted excerpts
6. Human review with Counter-Explanation Mode
7. Event timeline view
8. React Flow Evidence Relationship Graph
9. Grounded AI Assistant query & verified citations
10. Report view & export controls

Command:
```bash
npx playwright install chromium
npm run test:e2e
```
