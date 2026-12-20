import { z } from 'zod';
import { CASE_STATUSES, MAX_STATEMENT_BYTES, SOURCE_TYPES } from './constants';

export const caseCreateSchema = z.object({
  name: z.string().trim().min(2, 'Case name must be at least 2 characters').max(140),
  description: z.string().trim().max(2000).default(''),
  incidentDate: z.string().trim().max(40).optional(),
  status: z.enum(CASE_STATUSES).optional(),
});

export const casePatchSchema = z.object({
  name: z.string().trim().min(2).max(140).optional(),
  description: z.string().trim().max(2000).optional(),
  incidentDate: z.string().trim().max(40).optional(),
  status: z.enum(CASE_STATUSES).optional(),
  archived: z.boolean().optional(),
});

export const statementCreateSchema = z.object({
  caseId: z.string().trim().min(1),
  sourceIdentifier: z.string().trim().min(1, 'Source identifier is required').max(120),
  sourceType: z.enum(SOURCE_TYPES).default('Witness Statement'),
  text: z
    .string()
    .trim()
    .min(5, 'Statement text must be at least 5 characters')
    .refine(
      (val) => Buffer.byteLength(val, 'utf8') <= MAX_STATEMENT_BYTES,
      `Statement text cannot exceed ${MAX_STATEMENT_BYTES} bytes`
    ),
  observationDate: z.string().trim().max(40).optional(),
});

export const statementInputSchema = z.object({
  id: z.string().trim().min(1),
  caseId: z.string().trim().min(1),
  sourceIdentifier: z.string().trim().min(1).max(120),
  sourceType: z.enum(SOURCE_TYPES),
  text: z.string().trim().min(1).max(100_000),
  observationDate: z.string().optional(),
  createdAt: z.string(),
  sha256: z.string().optional(),
});

export const extractRequestSchema = z.object({
  statements: z.array(statementInputSchema).min(1).max(50),
  useOptionalAi: z.boolean().optional().default(false),
});

export const analyzeRequestSchema = z.object({
  caseId: z.string().trim().min(1),
  statements: z.array(statementInputSchema).min(1).max(50),
  useOptionalAi: z.boolean().optional().default(false),
});

export const claimSchema = z.object({
  id: z.string().min(1),
  statementId: z.string().min(1),
  eventId: z.string().min(1),
  subject: z.string(),
  predicate: z.string(),
  object: z.string(),
  attributeType: z.enum([
    'temporal',
    'spatial',
    'quantitative',
    'entity_attribute',
    'event_sequence',
    'negation',
    'person',
    'action',
    'other',
  ]),
  normalizedValue: z.string(),
  originalValue: z.string(),
  sourceExcerpt: z.string(),
  startOffset: z.number().int().nonnegative(),
  endOffset: z.number().int().nonnegative(),
  extractionConfidence: z.enum(['high', 'medium', 'low']),
  extractionMethod: z.enum(['Rule-based parser', 'Optional AI model', 'Manual reviewer']),
  uncertainty: z.object({
    isApproximate: z.boolean(),
    isNegated: z.boolean(),
    indicators: z.array(z.string()),
  }),
  reviewStatus: z.enum(['unreviewed', 'verified', 'corrected', 'flagged_ambiguous']),
  meta: z.record(z.unknown()).optional(),
});

export const compareRequestSchema = z.object({
  caseId: z.string().min(1),
  statements: z.array(statementInputSchema).min(1).max(50),
  claims: z.array(claimSchema).min(1).max(500),
});

export const reviewRequestSchema = z.object({
  caseId: z.string().min(1),
  findingId: z.string().min(1),
  newStatus: z.enum([
    'pending_review',
    'accepted_for_review',
    'explained',
    'false_positive',
    'unresolved',
  ]),
  counterExplanation: z
    .enum([
      'Different observation times',
      'Ambiguous wording',
      'Approximate recollection',
      'Different event references',
      'Unit conversion',
      'Incomplete information',
      'Other plausible explanation',
    ])
    .nullable()
    .optional(),
  notes: z.string().trim().max(2000).default(''),
  reviewerName: z.string().trim().min(1).max(80).default('Authorized Reviewer'),
});

export const assistantRequestSchema = z.object({
  caseId: z.string().min(1),
  question: z.string().trim().min(2).max(600),
  useOptionalAi: z.boolean().optional().default(false),
  caseData: z
    .object({
      id: z.string(),
      name: z.string(),
      statements: z.array(statementInputSchema),
      claims: z.array(claimSchema).default([]),
      findings: z.array(z.any()).default([]),
    })
    .optional(),
});

export const reportRequestSchema = z.object({
  format: z.enum(['json', 'csv']).default('json'),
  caseData: z.object({
    id: z.string(),
    caseCode: z.string(),
    name: z.string(),
    description: z.string(),
    status: z.enum(CASE_STATUSES),
    incidentDate: z.string().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
    statements: z.array(statementInputSchema),
    claims: z.array(z.any()),
    findings: z.array(z.any()),
    reviewHistory: z.array(z.any()).default([]),
    analysisRuns: z.array(z.any()).default([]),
  }),
});
