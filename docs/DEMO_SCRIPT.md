# ContradictIQ AI — Live Demo Walkthrough Script

**Target Duration:** 3–4 minutes  
**Dataset:** Fictional Demo Cases (`CASE 1`, `CASE 2`, `CASE 3`)

## Step 1: Landing Page & Guardrails (`/`)
- Point out the persistent **"DEMONSTRATION ONLY - FICTIONAL CASES"** badge and disclaimer: *"Potential inconsistencies are indicators for human review, not proof of deception or wrongdoing."*
- Highlight Problem Statement ID **FOR07** and click **"Load Demo Case"**.

## Step 2: Case Overview & Statement Ingestion (`/cases/demo-case-1`)
- Show Case 1 (*Warehouse Delivery Discrepancy*) with Statement A (Dock Log) and Statement B (Receiving Clerk).
- Emphasize that findings start empty—nothing is pre-populated.
- Click **"Run Contradiction Analysis"**.

## Step 3: Structured Extraction (`/cases/demo-case-1/analysis`)
- Show the extracted claims table: `10:30 AM` vs `11:15 AM`, `12 boxes` vs `15 boxes`, and `inspection before unloading` vs `unloading before inspection`.
- Point out exact `sourceExcerpt`, character offsets, and rule-based extraction method.

## Step 4: Side-by-Side Comparison & Counter-Explanation Mode (`/cases/demo-case-1/compare`)
- Show Statement A on the left and Statement B on the right with highlighted excerpts.
- Inspect the rule ID (`RULE-TMP-TIME-07`, `RULE-QTY-01`, `RULE-SEQ-01`), normalized values, and algorithmic explanation.
- Select a plausible non-deceptive counter-explanation (e.g., *"Different observation times"*) and click **"Mark as Explained"**, showing the retained review history.

## Step 5: Timeline, Graph & Assistant
- Open **Timeline** to show chronological placement (and unplaced events in Case 3 without fabricated timestamps).
- Open **Evidence Graph** (`@xyflow/react`) and click a red inconsistency node to inspect linked claims.
- Open **AI Assistant** and ask: *"Which statements contain different arrival times?"* — point out the exact Statement IDs and verified excerpts, then test a prohibited question (*"Who lied?"*) to show ethical refusal.

## Step 6: False-Positive Prevention (`demo-case-3`) & Report Export
- Switch to **Community Event Schedule** (`demo-case-3`) and run analysis to demonstrate that date format differences (`2026-11-10` vs `10 November 2026`), approximate times (`9:00 AM` vs `about 9:05 AM`), known hall aliases (`Main Hall` vs `Central Hall`), and unrelated events (`refreshments` vs `evening cleanup`) do **not** trigger false positives—only the projector negation is flagged.
- Open **Report** to preview and export JSON/CSV or Print-friendly PDF.
