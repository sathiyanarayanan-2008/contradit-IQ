# ContradictIQ AI — Hackathon Submission Content (FOR07)

**Hackathon:** DECODEP HACKDAY 2.0  
**Track:** ForensicTech  
**Problem Statement ID:** FOR07 — *Contradiction Hunter - Cross-Statement Fact Checker*  
**Team:** Team Hackers (Easwari Engineering College, Information Technology, Second Year)  
**Leader:** Sathiya Narayanan V S | **Members:** Varnika Sri S, Gokul J, Sindhiya Sridharan

---

## Slide 1: Problem Statement
- **Official FOR07 Challenge:** Reports may contain inconsistent dates, locations, quantities, or sequences that require careful comparison.
- **Why Manual Comparison Fails:**
  - Reviewers must cross-check dozens of statements written in inconsistent date, time, unit, and phrasing formats.
  - Approximate language (*"around 4:00 PM"*) and location synonyms (*"Main Hall"* vs *"Central Hall"*) create false alarms or missed discrepancies.
  - Manual review lacks structured audit trails linking flagged differences back to exact verbatim excerpts.

## Slide 2: Proposed Solution — ContradictIQ AI
- **Implemented Today:**
  - An explainable forensic intelligence workspace built on Next.js App Router + TypeScript.
  - Extracts structured factual claims with exact character offsets and source excerpts.
  - Aligns shared events and entities before comparing Temporal, Spatial, Quantitative, Entity Attribute, Event Sequence, and Explicit Negation claims.
  - Presents side-by-side highlighted statements, Counter-Explanation Mode, interactive Timeline, React Flow Evidence Graph, grounded Assistant, and JSON/CSV/PDF reports.
  - Strictly a human decision-support platform—never scores honesty or determines guilt.

## Slide 3: Target Users
- **Forensic Education & Research Teams:** Teaching structured statement analysis and bias-free evidence review using fictional cases.
- **Authorized Case-Review Professionals:** Accelerating cross-document consistency checks with traceable citations.
- **Investigative Training Organizations:** Running scenario-based discrepancy drills with transparent review logs.
- **Compliance & Audit Review Teams:** Comparing incident logs, operational reports, and inventory records.

## Slide 4: Technical Approach
1. **Data Ingestion:** Manual paste and `.txt`/`.json`/`.csv` upload with Zod validation, sanitization, duplicate detection, and SHA-256 hashing.
2. **Structured Claim Extraction:** Deterministic regex/tokenization normalizer (dates, 12h/24h times, number words/units, location aliases, negations, sequences) + optional substring-verified Gemini extraction.
3. **Event Matching:** Matches shared events/subjects and compatible predicates first to prevent comparing unrelated events.
4. **Contradiction Comparison:** Transparent rule IDs producing `Potential inconsistency`, `Possible inconsistency`, `Compatible`, or `Insufficient information`.
5. **Source Evidence & Human Review:** Side-by-side excerpt highlighting, Counter-Explanation Mode, retained review history, and dual-mode persistence (Supabase PostgreSQL or Local Demo Mode).

## Slide 5: Market and Business Potential
- **Institutional Software Licensing:** Annual seat or department licenses for academic forensic labs and training academies.
- **Training Platform Subscriptions:** Hosted sandbox workspaces with curated fictional case packs for investigative coursework.
- **Enterprise Compliance Review Workflows:** Internal audit, logistics discrepancy review, and incident-report quality assurance.
- **Potential Integrations:** Case management exports (JSON/CSV), Supabase/PostgreSQL enterprise storage, and document ingestion pipelines. *(Note: No speculative market-size figures are claimed.)*

## Slide 6: Scalability and Future Scope
- **Implemented Foundation:** Modular TypeScript engine, stateless API routes, Supabase PostgreSQL schema with RLS, and local IndexedDB demo mode.
- **Future Proposals (Not Yet Implemented):**
  - Scaling to larger multi-hundred-document collections with background job queues.
  - Multilingual statement extraction and cross-lingual entity alignment.
  - Improved discourse-level event coreference resolution across multi-paragraph narratives.
  - Institutional SSO/RBAC integrations and formal validation on authorized benchmark datasets.

## Slide 7: If We Had More Time
- **Future Enhancements (Proposed):**
  - Fine-tuned NLP/coreference models evaluated against human-annotated corpora.
  - Verified OCR ingestion pipeline for authorized scanned documents (PDF/images).
  - Formal multi-rater evaluation with independent forensic domain experts.
  - Fine-grained organization-level role-based access control and external audit-trail export.
