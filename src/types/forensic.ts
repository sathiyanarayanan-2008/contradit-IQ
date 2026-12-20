export type CaseStatus =
  | 'Draft'
  | 'Ready for Analysis'
  | 'Analysis Completed'
  | 'Under Human Review'
  | 'Reviewed';

export type SourceType =
  | 'Witness Statement'
  | 'Incident Report'
  | 'Logistics Log'
  | 'Organizer Note'
  | 'Equipment Record'
  | 'Other Fictional Document';

export type AttributeType =
  | 'temporal'
  | 'spatial'
  | 'quantitative'
  | 'entity_attribute'
  | 'event_sequence'
  | 'negation'
  | 'person'
  | 'action'
  | 'other';

export type ExtractionMethod =
  | 'Rule-based parser'
  | 'Optional AI model'
  | 'Manual reviewer';

export type ClaimReviewStatus =
  | 'unreviewed'
  | 'verified'
  | 'corrected'
  | 'flagged_ambiguous';

export interface ClaimUncertainty {
  isApproximate: boolean;
  isNegated: boolean;
  indicators: string[];
}

export interface ClaimMetadata {
  isoDate?: string;
  minutesFromMidnight?: number;
  timeRangeMinutes?: [number, number];
  canonicalLocation?: string;
  numericValue?: number;
  unit?: string;
  countedItem?: string;
  sequenceBefore?: string;
  sequenceAfter?: string;
  eventAction?: string;
  polarity?: 'affirmed' | 'negated';
  attributeKey?: string;
  attributeValue?: string;
  missingFields?: string[];
}

export interface ExtractedClaim {
  id: string;
  statementId: string;
  eventId: string;
  subject: string;
  predicate: string;
  object: string;
  attributeType: AttributeType;
  normalizedValue: string;
  originalValue: string;
  sourceExcerpt: string;
  startOffset: number;
  endOffset: number;
  extractionConfidence: 'high' | 'medium' | 'low';
  extractionMethod: ExtractionMethod;
  uncertainty: ClaimUncertainty;
  reviewStatus: ClaimReviewStatus;
  meta?: ClaimMetadata;
}

export type InconsistencyCategory =
  | 'Temporal'
  | 'Spatial'
  | 'Quantitative'
  | 'Entity Attribute'
  | 'Event Sequence'
  | 'Explicit Negation';

export type ComparisonOutcome =
  | 'Potential inconsistency'
  | 'Possible inconsistency'
  | 'Compatible'
  | 'Insufficient information'
  | 'Unrelated claims';

export type DifferenceSeverity =
  | 'high_difference'
  | 'moderate_difference'
  | 'minor_difference'
  | 'informational';

export type FindingReviewStatus =
  | 'pending_review'
  | 'accepted_for_review'
  | 'explained'
  | 'false_positive'
  | 'unresolved';

export type CounterExplanationType =
  | 'Different observation times'
  | 'Ambiguous wording'
  | 'Approximate recollection'
  | 'Different event references'
  | 'Unit conversion'
  | 'Incomplete information'
  | 'Other plausible explanation';

export interface ComparisonFinding {
  id: string;
  caseId: string;
  category: InconsistencyCategory;
  outcome: ComparisonOutcome;
  severity: DifferenceSeverity;
  claimA: ExtractedClaim;
  claimB: ExtractedClaim;
  statementAId: string;
  statementBId: string;
  statementASource: string;
  statementBSource: string;
  excerptA: string;
  excerptB: string;
  normalizedValueA: string;
  normalizedValueB: string;
  differenceSummary: string | null;
  explanation: string;
  ruleId: string;
  uncertaintyIndicators: string[];
  reviewStatus: FindingReviewStatus;
  counterExplanation?: CounterExplanationType | null;
  reviewerNotes?: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface ReviewDecision {
  id: string;
  caseId: string;
  findingId: string;
  previousStatus: FindingReviewStatus;
  newStatus: FindingReviewStatus;
  counterExplanation?: CounterExplanationType | null;
  notes: string;
  reviewerName: string;
  createdAt: string;
}

export interface AnalysisRun {
  id: string;
  caseId: string;
  startedAt: string;
  completedAt: string;
  processingTimeMs: number;
  statementCount: number;
  claimCount: number;
  findingCount: number;
  potentialInconsistencyCount: number;
  possibleInconsistencyCount: number;
  compatibleCount: number;
  insufficientInfoCount: number;
  usedOptionalAi: boolean;
  engineVersion: string;
}

export interface AuditLogEntry {
  id: string;
  caseId: string;
  action: string;
  actor: string;
  details: string;
  timestamp: string;
}

export interface Statement {
  id: string;
  caseId: string;
  sourceIdentifier: string;
  sourceType: SourceType;
  text: string;
  observationDate?: string;
  createdAt: string;
  sha256: string;
  archived?: boolean;
}

export interface ForensicCase {
  id: string;
  caseCode: string;
  name: string;
  description: string;
  status: CaseStatus;
  incidentDate?: string;
  archived: boolean;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
  statements: Statement[];
  claims: ExtractedClaim[];
  findings: ComparisonFinding[];
  reviewHistory: ReviewDecision[];
  analysisRuns: AnalysisRun[];
  auditLogs: AuditLogEntry[];
}

export interface TeamDetails {
  hackathonName: string;
  track: string;
  problemStatementId: string;
  problemTitle: string;
  teamName: string;
  institution: string;
  department: string;
  year: string;
  teamLeader: string;
  members: string[];
  targetSubmission: string;
}

export interface MissingInfoItem {
  id: string;
  statementId: string;
  sourceIdentifier: string;
  claimId?: string;
  missingElements: string[];
  excerpt: string;
  reason: string;
}

export interface AssistantCitation {
  statementId: string;
  sourceIdentifier: string;
  excerpt: string;
  linkedId: string;
  linkedType: 'claim' | 'finding' | 'statement';
}

export interface AssistantResponse {
  answer: string;
  mode: 'deterministic' | 'gemini-verified';
  sufficientEvidence: boolean;
  citations: AssistantCitation[];
  warnings?: string[];
}

export interface PersistenceInfo {
  mode: 'supabase' | 'local-demo';
  label: string;
  cloudConfigured: boolean;
  aiConfigured: boolean;
}
