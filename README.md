# ContradictIQ AI

**Intelligent Cross-Statement Contradiction Detection Platform**  
**Hackathon:** DECODEP HACKDAY 2.0 | **Track:** ForensicTech | **Problem Statement ID:** `FOR07` (*Contradiction Hunter - Cross-Statement Fact Checker*)

> **DEMONSTRATION ONLY - FICTIONAL CASES**  
> **Disclaimer:** Potential inconsistencies are indicators for human review, not proof of deception or wrongdoing. This application is not validated forensic software and is not intended for real investigations or legal determinations.

---

## Problem Description (FOR07)

Incident reports, logistics logs, and fictional witness statements frequently contain inconsistent dates, times, locations, quantities, or event sequences written in varying formats. Manual comparison is slow, error-prone, and susceptible to false alarms when approximate expressions (*"around 4:00 PM"*), date format differences (`2026-11-10` vs `10 November 2026`), or location aliases (*"Main Hall"* vs *"Central Hall"*) appear across documents.

## Proposed Solution

**ContradictIQ AI** is an explainable, human-in-the-loop forensic decision-support workspace built as a single unified Next.js App Router application. It extracts structured factual claims with exact substring offsets, aligns related events before comparison, surfaces potential inconsistencies side by side with original source excerpts, and retains full human review decisions.

---

## Core Features

1. **Case Management System (`/cases`, `/cases/[id]`)** — Create, edit, search, filter, archive, and delete fictional cases; one-click **Load Demo Case** with zero pre-populated fake findings.
2. **Statement Ingestion Engine (`/cases/[id]/statements`)** — Paste text or upload `.txt`, `.json`, and `.csv` files with MIME/extension/size checks, input sanitization, duplicate detection, and SHA-256 verification.
3. **Intelligent Fact Extraction (`/cases/[id]/analysis`)** — Deterministic extraction of dates, times, vague time windows, quantities/units, locations, event sequences, negations, entity attributes, and fictional identifiers with exact `startOffset`/`endOffset` substrings and manual claim editing.
4. **Contradiction Detection Engine** — Event-matched comparison across 6 categories (`Temporal`, `Spatial`, `Quantitative`, `Entity Attribute`, `Event Sequence`, `Explicit Negation`) with transparent rule IDs and false-positive prevention.
5. **Side-by-Side Comparison & Review Workspace (`/cases/[id]/compare`)** — Synchronized excerpt highlighting, keyword search, Counter-Explanation Mode, and retained review history.
6. **Interactive Timeline & Evidence Relationship Graph (`/cases/[id]/timeline`, `/cases/[id]/graph`)** — Chronological timeline with explicit unplaced events and an interactive `@xyflow/react` node/edge graph.
7. **Explainable AI Investigation Assistant (`/cases/[id]/assistant`)** — Deterministic case-scoped query engine returning verified Statement IDs, exact excerpts, and linked claim/finding IDs.
8. **Analytics & Report Generator (`/dashboard`, `/cases/[id]/report`)** — Live Recharts analytics and JSON, CSV, and print-friendly PDF report exports.

### Additional Novelty Features
- **Contradiction Heatmap:** Statement-vs-statement matrix showing actual flagged finding counts per pair.
- **Counter-Explanation Mode:** Structured non-deceptive explanations (e.g., *Different observation times*, *Approximate recollection*, *Unit conversion*).
- **Missing Information Detector:** Flags imprecise time-of-day phrases, missing dates/locations, and unquantified items.
- **Evidence Integrity:** SHA-256 text digests verified locally via Web Crypto (does not claim blockchain or legal chain-of-custody certification).

---

## Technology Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons, `@xyflow/react`, Recharts
- **Backend:** Next.js API Route Handlers, Zod validation, modular TypeScript NLP/comparison engine
- **Persistence:** Optional Supabase PostgreSQL (7 tables + RLS) or explicit **Local Demo Mode** via browser IndexedDB / LocalStorage
- **Optional AI:** Server-side Gemini API support with strict substring citation verification (core engine runs fully offline without any paid AI API)
- **Testing:** Vitest, Playwright, ESLint, TypeScript (`tsc --noEmit`)

---

## Architecture Diagram

```mermaid
flowchart LR
  User["Authorized Reviewer"] --> UI["Next.js App Router UI"]
  UI --> Store["Local Demo Mode (IndexedDB / LocalStorage)"]
  UI --> API["Next.js API Routes (/api/*)"]
  API --> Norm["Normalizers & Offset Extractor"]
  Norm --> Match["Event & Entity Matcher"]
  Match --> Comp["Rule-Based Comparator"]
  API -. "Optional (GEMINI_API_KEY)" .-> AI["Gemini Substring-Verified Extractor"]
  API -. "Optional (Supabase Env)" .-> PG["Supabase PostgreSQL + RLS"]
```

---

## Installation & Local Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (`.env.example`)

All environment variables are optional. Without them, ContradictIQ AI runs in **Local Demo Mode** using browser IndexedDB/LocalStorage and the deterministic NLP engine.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Database Setup (Optional Supabase Cloud Persistence)

1. Create a Supabase project.
2. Run [supabase/migrations/0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql) in the Supabase SQL Editor.
3. Optionally seed the 3 fictional demo cases using [supabase/seed.sql](supabase/seed.sql).
4. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.

---

## Testing & Actual Benchmark Results

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint
npm test            # Vitest unit tests
npm run benchmark   # Synthetic benchmark against runFullCaseAnalysis
npm run build       # Production build
npm run test:e2e    # Playwright E2E workflow
```

### Verified Benchmark Output (8 Labeled Fictional Cases)

Executed via `npm run benchmark` against the deterministic engine:
- **Total Cases:** 8 (5 positive multi-category cases, 3 negative false-positive-prevention cases)
- **True Positives:** 7
- **False Positives:** 0
- **False Negatives:** 0
- **Precision:** `1.0`
- **Recall:** `1.0`
- **F1 Score:** `1.0`
- **Average Processing Time:** `1.84 ms` per case

> *Note: Performance on synthetic fictional test cases does not establish real-world forensic accuracy.*

---

## Deployment (GitHub & Vercel)

1. Initialize and push to an authorized repository:
   ```bash
   git init
   git add .
   git commit -m "feat: implement ContradictIQ AI for DECODEP HACKDAY 2.0 (FOR07)"
   git branch -M main
   git remote add origin <your-authorized-github-repo-url>
   git push -u origin main
   ```
2. Import the repository in **Vercel** (Framework Preset: **Next.js** — configured via `vercel.json`).
3. Add optional environment variables if using Supabase or Gemini; leave blank for Local Demo Mode.
4. Deploy and verify `/api/health`, `/cases/demo-case-1`, and report exports. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for full details.

---

## Team Details (Editable in `/settings`)

- **Team Name:** Team Hackers
- **Institution:** Easwari Engineering College
- **Department / Year:** Information Technology — Second Year
- **Team Leader:** Sathiya Narayanan V S
- **Team Members:** Varnika Sri S, Gokul J, Sindhiya Sridharan
- **Target Submission:** December 20, 2026, 10:00 AM IST *(subject to official announcement)*

---

## Additional Documentation

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- [FINAL_TEST_REPORT.md](FINAL_TEST_REPORT.md)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/ALGORITHM.md](docs/ALGORITHM.md)
- [docs/TESTING.md](docs/TESTING.md)
- [docs/SECURITY.md](docs/SECURITY.md)
- [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md)
- [docs/SUBMISSION.md](docs/SUBMISSION.md)
