# ContradictIQ AI — System Architecture

> **DEMONSTRATION ONLY - FICTIONAL CASES**
> Potential inconsistencies are indicators for human review, not proof of deception or wrongdoing.

## High-Level Architecture

ContradictIQ AI is built as a single unified **Next.js App Router** full-stack application (`TypeScript`, `React 19`, `Tailwind CSS`) with server-side API route handlers, a modular deterministic NLP/comparison engine, and dual-mode persistence (Supabase PostgreSQL when configured, or an explicitly labeled browser IndexedDB/LocalStorage Local Demo Mode).

```mermaid
flowchart TB
  UI["Next.js App Router UI (13 Routes)"]
  Ctx["CaseWorkspaceContext + Local Demo Store (IndexedDB / LocalStorage)"]
  API["Next.js API Route Handlers (/api/cases, /api/statements, /api/extract, /api/analyze, /api/compare, /api/review, /api/assistant, /api/reports, /api/health)"]
  Engine["Deterministic NLP & Contradiction Engine (normalizers -> extractor -> matcher -> comparator -> missing-info -> assistant)"]
  OptAI["Optional Server-Side Gemini Extractor (Substring-Validated & Rate-Limited)"]
  DB["Optional Supabase PostgreSQL (7 Tables + RLS)"]

  UI --> Ctx
  Ctx --> API
  API --> Engine
  API -. "Optional when GEMINI_API_KEY is set" .-> OptAI
  OptAI -. "Strict substring check rejects ungrounded claims" .-> Engine
  API -. "When NEXT_PUBLIC_SUPABASE_URL + key set" .-> DB
```

## Module Breakdown

1. **Case Management (`src/app/cases/`, `src/app/api/cases/`)**: CRUD, search, status transitions (`Draft` -> `Ready for Analysis` -> `Analysis Completed` -> `Under Human Review` -> `Reviewed`), archiving, and one-click fictional demo loading.
2. **Statement Ingestion (`src/app/cases/[id]/statements/`, `src/lib/file-parser.ts`)**: Manual paste + `.txt`, `.json`, `.csv` ingestion, MIME/extension/size checks, sanitization, duplicate detection, and SHA-256 hashing.
3. **Fact Extraction (`src/engine/extractor.ts`, `src/engine/normalizers.ts`)**: Deterministic rule-based extraction of dates, times, vague time windows, quantities/units, locations, event ordering, negations, entity attributes, and fictional identifiers with exact character offsets.
4. **Contradiction Detection (`src/engine/matcher.ts`, `src/engine/comparator.ts`)**: Event-first alignment followed by 6 inconsistency categories (`Temporal`, `Spatial`, `Quantitative`, `Entity Attribute`, `Event Sequence`, `Explicit Negation`).
5. **Side-by-Side Comparison & Review (`src/app/cases/[id]/compare/`)**: Synchronized excerpt highlighting, algorithmic rule explanations, Counter-Explanation Mode, and retained review history.
6. **Timeline & Evidence Graph (`src/app/cases/[id]/timeline/`, `src/app/cases/[id]/graph/`)**: Chronological + unplaced timeline and interactive `@xyflow/react` node/edge graph.
7. **Grounded Assistant (`src/engine/assistant.ts`, `src/app/cases/[id]/assistant/`)**: Deterministic case-scoped query engine returning verified Statement IDs, exact excerpts, and linked claim/finding IDs.
8. **Analytics & Reports (`src/app/dashboard/`, `src/app/cases/[id]/report/`, `src/lib/report-generator.ts`)**: Live Recharts analytics and JSON, CSV, and print-ready PDF exports.
