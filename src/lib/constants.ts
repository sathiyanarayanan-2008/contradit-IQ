import { CounterExplanationType, TeamDetails } from '@/types/forensic';

export const APP_NAME = 'ContradictIQ AI';
export const APP_SUBTITLE = 'Intelligent Cross-Statement Contradiction Detection Platform';
export const ENGINE_VERSION = '1.0.0-deterministic';

export const PERSISTENT_BADGE_TEXT = 'DEMONSTRATION ONLY - FICTIONAL CASES';
export const FORENSIC_DISCLAIMER =
  'Potential inconsistencies are indicators for human review, not proof of deception or wrongdoing.';
export const NON_VALIDATION_NOTICE =
  'ContradictIQ AI is a fictional-case educational and decision-support prototype. It is not validated forensic software and must never be used for real criminal investigations, legal determinations, or credibility scoring.';

export const MAX_STATEMENT_BYTES = 100 * 1024; // 100 KB per statement
export const MAX_FILE_BYTES = 512 * 1024; // 512 KB upload cap

export const DEFAULT_TEAM_DETAILS: TeamDetails = {
  hackathonName: 'DECODEP HACKDAY 2.0',
  track: 'ForensicTech',
  problemStatementId: 'FOR07',
  problemTitle: 'Contradiction Hunter - Cross-Statement Fact Checker',
  teamName: 'Team Hackers',
  institution: 'Easwari Engineering College',
  department: 'Information Technology',
  year: 'Second Year',
  teamLeader: 'Sathiya Narayanan V S',
  members: ['Varnika Sri S', 'Gokul J', 'Sindhiya Sridharan'],
  targetSubmission: 'December 20, 2026, 10:00 AM IST',
};

export const COUNTER_EXPLANATIONS: CounterExplanationType[] = [
  'Different observation times',
  'Ambiguous wording',
  'Approximate recollection',
  'Different event references',
  'Unit conversion',
  'Incomplete information',
  'Other plausible explanation',
];

export const CASE_STATUSES = [
  'Draft',
  'Ready for Analysis',
  'Analysis Completed',
  'Under Human Review',
  'Reviewed',
] as const;

export const SOURCE_TYPES = [
  'Witness Statement',
  'Incident Report',
  'Logistics Log',
  'Organizer Note',
  'Equipment Record',
  'Other Fictional Document',
] as const;
