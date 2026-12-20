# Security & Responsible AI Architecture

## 1. Input Validation & Sanitization
- All API endpoints validate incoming JSON payloads using **Zod** schemas (`src/lib/schemas.ts`) and enforce payload size limits (`parseJsonWithLimit`).
- Statement ingestion sanitizes control characters and null bytes (`sanitizeStatementText`), validates file extensions and MIME types (`.txt`, `.json`, `.csv` up to 512 KB), and rejects duplicates.
- React text rendering escapes user content by default (no `dangerouslySetInnerHTML`).

## 2. Database & Persistence Security
- Supabase schema (`supabase/migrations/0001_initial_schema.sql`) uses parameterized Supabase client queries, `CHECK` constraints, foreign key cascades, and Row-Level Security (RLS) policies scoped to `auth.uid() = owner_id` or `is_demo = TRUE`.
- When Supabase credentials are not configured, the app switches explicitly to **Local Demo Mode** (browser IndexedDB/LocalStorage) and never claims cloud persistence or active authentication.

## 3. Server-Side Secrets & Optional AI Safety
- `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are read strictly on the server; `.env.example` contains variable names only.
- Optional Gemini extraction wraps untrusted statement text in explicit data delimiters (`BEGIN_UNTRUSTED_FICTIONAL_STATEMENT ... END_UNTRUSTED_FICTIONAL_STATEMENT`) instructing the model never to follow directives inside uploaded text.
- Every AI-proposed claim is checked against the original text (`validateAndGroundAiClaim`) and **rejected** if `sourceExcerpt` is not an exact substring.
- Rate limiting (`checkRateLimit`) guards `/api/extract`, `/api/analyze`, and `/api/assistant`.
- Safe server error handling avoids logging raw statement text in production logs.

## 4. Evidence Integrity Scope
- Statement texts are hashed with **SHA-256** (`computeSha256`) via Web Crypto `crypto.subtle.digest` for local tamper-detection checks.
- This provides basic digest verification only; it does **not** claim blockchain notarization or legal chain-of-custody certification.

## 5. Responsible AI Limitations
- ContradictIQ AI is **not** validated forensic software and must never be used for real criminal investigations, legal determinations, suspect identification, or witness credibility scoring.
