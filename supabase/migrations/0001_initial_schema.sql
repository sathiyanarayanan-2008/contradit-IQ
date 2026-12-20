-- ContradictIQ AI - Supabase PostgreSQL Schema
-- Fictional-Case Forensic Decision Support Prototype (FOR07)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public.cases (
  id TEXT PRIMARY KEY,
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  case_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (char_length(name) >= 2),
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Draft' CHECK (
    status IN (
      'Draft',
      'Ready for Analysis',
      'Analysis Completed',
      'Under Human Review',
      'Reviewed'
    )
  ),
  incident_date TEXT,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.statements (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  source_identifier TEXT NOT NULL,
  source_type TEXT NOT NULL CHECK (
    source_type IN (
      'Witness Statement',
      'Incident Report',
      'Logistics Log',
      'Organizer Note',
      'Equipment Record',
      'Other Fictional Document'
    )
  ),
  statement_text TEXT NOT NULL,
  observation_date TEXT,
  sha256 TEXT NOT NULL,
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.extracted_claims (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  statement_id TEXT NOT NULL REFERENCES public.statements(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  predicate TEXT NOT NULL,
  object TEXT NOT NULL,
  attribute_type TEXT NOT NULL CHECK (
    attribute_type IN (
      'temporal',
      'spatial',
      'quantitative',
      'entity_attribute',
      'event_sequence',
      'negation',
      'person',
      'action',
      'other'
    )
  ),
  normalized_value TEXT NOT NULL,
  original_value TEXT NOT NULL,
  source_excerpt TEXT NOT NULL,
  start_offset INTEGER NOT NULL CHECK (start_offset >= 0),
  end_offset INTEGER NOT NULL CHECK (end_offset >= start_offset),
  extraction_confidence TEXT NOT NULL CHECK (extraction_confidence IN ('high', 'medium', 'low')),
  extraction_method TEXT NOT NULL CHECK (
    extraction_method IN ('Rule-based parser', 'Optional AI model', 'Manual reviewer')
  ),
  uncertainty JSONB NOT NULL DEFAULT '{}'::jsonb,
  review_status TEXT NOT NULL DEFAULT 'unreviewed' CHECK (
    review_status IN ('unreviewed', 'verified', 'corrected', 'flagged_ambiguous')
  ),
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.comparison_findings (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (
    category IN (
      'Temporal',
      'Spatial',
      'Quantitative',
      'Entity Attribute',
      'Event Sequence',
      'Explicit Negation'
    )
  ),
  outcome TEXT NOT NULL CHECK (
    outcome IN (
      'Potential inconsistency',
      'Possible inconsistency',
      'Compatible',
      'Insufficient information',
      'Unrelated claims'
    )
  ),
  severity TEXT NOT NULL CHECK (
    severity IN ('high_difference', 'moderate_difference', 'minor_difference', 'informational')
  ),
  claim_a_id TEXT NOT NULL REFERENCES public.extracted_claims(id) ON DELETE CASCADE,
  claim_b_id TEXT NOT NULL REFERENCES public.extracted_claims(id) ON DELETE CASCADE,
  statement_a_id TEXT NOT NULL REFERENCES public.statements(id) ON DELETE CASCADE,
  statement_b_id TEXT NOT NULL REFERENCES public.statements(id) ON DELETE CASCADE,
  excerpt_a TEXT NOT NULL,
  excerpt_b TEXT NOT NULL,
  normalized_value_a TEXT NOT NULL,
  normalized_value_b TEXT NOT NULL,
  difference_summary TEXT,
  explanation TEXT NOT NULL,
  rule_id TEXT NOT NULL,
  uncertainty_indicators JSONB NOT NULL DEFAULT '[]'::jsonb,
  review_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (
    review_status IN (
      'pending_review',
      'accepted_for_review',
      'explained',
      'false_positive',
      'unresolved'
    )
  ),
  counter_explanation TEXT,
  reviewer_notes TEXT NOT NULL DEFAULT '',
  reviewed_at TIMESTAMPTZ,
  reviewed_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.review_decisions (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  finding_id TEXT NOT NULL REFERENCES public.comparison_findings(id) ON DELETE CASCADE,
  previous_status TEXT NOT NULL,
  new_status TEXT NOT NULL CHECK (
    new_status IN (
      'pending_review',
      'accepted_for_review',
      'explained',
      'false_positive',
      'unresolved'
    )
  ),
  counter_explanation TEXT,
  notes TEXT NOT NULL DEFAULT '',
  reviewer_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.analysis_runs (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL,
  processing_time_ms NUMERIC NOT NULL,
  statement_count INTEGER NOT NULL,
  claim_count INTEGER NOT NULL,
  finding_count INTEGER NOT NULL,
  potential_inconsistency_count INTEGER NOT NULL,
  possible_inconsistency_count INTEGER NOT NULL,
  compatible_count INTEGER NOT NULL,
  insufficient_info_count INTEGER NOT NULL,
  used_optional_ai BOOLEAN NOT NULL DEFAULT FALSE,
  engine_version TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  actor TEXT NOT NULL,
  details TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_cases_owner_status ON public.cases(owner_id, status);
CREATE INDEX IF NOT EXISTS idx_statements_case_id ON public.statements(case_id);
CREATE INDEX IF NOT EXISTS idx_claims_case_stmt ON public.extracted_claims(case_id, statement_id);
CREATE INDEX IF NOT EXISTS idx_findings_case_outcome ON public.comparison_findings(case_id, outcome);
CREATE INDEX IF NOT EXISTS idx_reviews_finding_id ON public.review_decisions(finding_id);
CREATE INDEX IF NOT EXISTS idx_runs_case_id ON public.analysis_runs(case_id);
CREATE INDEX IF NOT EXISTS idx_audit_case_id ON public.audit_logs(case_id);

-- Updated-at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_cases_updated_at ON public.cases;
CREATE TRIGGER trg_cases_updated_at
  BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_statements_updated_at ON public.statements;
CREATE TRIGGER trg_statements_updated_at
  BEFORE UPDATE ON public.statements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_claims_updated_at ON public.extracted_claims;
CREATE TRIGGER trg_claims_updated_at
  BEFORE UPDATE ON public.extracted_claims
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_findings_updated_at ON public.comparison_findings;
CREATE TRIGGER trg_findings_updated_at
  BEFORE UPDATE ON public.comparison_findings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row-Level Security Policies
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.statements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extracted_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comparison_findings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analysis_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Owner or public fictional demo cases are readable by authenticated owner
CREATE POLICY cases_owner_select ON public.cases
  FOR SELECT USING (is_demo = TRUE OR auth.uid() = owner_id);

CREATE POLICY cases_owner_insert ON public.cases
  FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY cases_owner_update ON public.cases
  FOR UPDATE USING (auth.uid() = owner_id);

CREATE POLICY cases_owner_delete ON public.cases
  FOR DELETE USING (auth.uid() = owner_id);

CREATE POLICY statements_case_access ON public.statements
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      WHERE c.id = case_id AND (c.is_demo = TRUE OR c.owner_id = auth.uid())
    )
  );

CREATE POLICY claims_case_access ON public.extracted_claims
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      WHERE c.id = case_id AND (c.is_demo = TRUE OR c.owner_id = auth.uid())
    )
  );

CREATE POLICY findings_case_access ON public.comparison_findings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      WHERE c.id = case_id AND (c.is_demo = TRUE OR c.owner_id = auth.uid())
    )
  );

CREATE POLICY reviews_case_access ON public.review_decisions
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      WHERE c.id = case_id AND (c.is_demo = TRUE OR c.owner_id = auth.uid())
    )
  );

CREATE POLICY runs_case_access ON public.analysis_runs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      WHERE c.id = case_id AND (c.is_demo = TRUE OR c.owner_id = auth.uid())
    )
  );

CREATE POLICY audit_case_access ON public.audit_logs
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.cases c
      WHERE c.id = case_id AND (c.is_demo = TRUE OR c.owner_id = auth.uid())
    )
  );
