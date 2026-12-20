# ContradictIQ AI — GitHub & Vercel Deployment Guide

## 1. Pre-Deployment Verification Checklist
- [x] Production build succeeds (`npm run build`)
- [x] TypeScript (`npm run typecheck`), ESLint (`npm run lint`), and unit/API tests (`npm test`) pass
- [x] `.gitignore` excludes `node_modules`, `.next`, `.env*`, `.vercel`, and test artifacts
- [x] `.env.example` contains variable names only (zero secrets committed)
- [x] Core analysis and Local Demo Mode operate with zero cloud/AI credentials

## 2. Environment Variables (Optional)

**No environment variables are required** to deploy ContradictIQ AI in **Local Demo Mode** (uses browser IndexedDB/LocalStorage and the deterministic NLP engine).

| Variable | Required? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL for cloud PostgreSQL persistence |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional | Server-only Supabase service role key (never expose client-side) |
| `GEMINI_API_KEY` | Optional | Server-only Google Gemini API key for optional secondary claim extraction |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash` |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical deployed URL (e.g. `https://your-app.vercel.app`) |

## 3. GitHub Push Instructions

```bash
git branch -M main
git remote add origin <your-authorized-github-repo-url>
git push -u origin main
```

## 4. Vercel Deployment Instructions

### Option A: Vercel Dashboard (Recommended)
1. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
2. Import your authorized GitHub repository (`contradit-IQ`).
3. Confirm **Framework Preset: Next.js** (reads [vercel.json](file:///c:/Users/Administrator/Desktop/contradit-IQ/vercel.json)).
4. Leave Environment Variables empty for Local Demo Mode, or add the optional Supabase/Gemini variables from Section 2.
5. Click **Deploy**.

### Option B: Vercel CLI
```bash
npm i -g vercel
vercel login
vercel --prod
```

## 5. Post-Deployment Verification Steps

Once Vercel provides the live URL (`https://<your-deployment>.vercel.app`), verify:
1. `GET https://<your-deployment>.vercel.app/api/health` returns `200 OK` with `"status": "ok"` and accurate `"persistence.mode"`.
2. Landing page (`/`) renders the `"DEMONSTRATION ONLY - FICTIONAL CASES"` badge and disclaimer.
3. Click **Load Demo Case** -> `/cases/demo-case-1` -> **Analysis** -> **Run Extraction & Comparison** -> verify `10` claims and `3` potential inconsistencies (`Temporal`, `Quantitative`, `Event Sequence`).
4. Open **Compare** (`/cases/demo-case-1/compare`), verify side-by-side highlighted excerpts, and record a Counter-Explanation review decision.
5. Open **Timeline**, **Evidence Graph**, **AI Assistant**, and **Report** (test JSON & CSV downloads).
