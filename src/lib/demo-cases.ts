import { ForensicCase } from '@/types/forensic';
import { computeSha256 } from './security';

interface RawDemoCase {
  id: string;
  caseCode: string;
  name: string;
  description: string;
  incidentDate: string;
  statements: Array<{
    id: string;
    sourceIdentifier: string;
    sourceType: ForensicCase['statements'][number]['sourceType'];
    text: string;
    observationDate?: string;
  }>;
}

const RAW_DEMO_CASES: RawDemoCase[] = [
  {
    id: 'demo-case-1',
    caseCode: 'FICT-2026-001',
    name: 'Warehouse Delivery Discrepancy',
    description:
      'Fictional logistics review comparing two delivery reports for Warehouse A involving arrival times, box counts, and inspection/unloading sequence.',
    incidentDate: '2026-12-15',
    statements: [
      {
        id: 'demo-1-stmt-a',
        sourceIdentifier: 'Statement A (Dock Log)',
        sourceType: 'Logistics Log',
        observationDate: '2026-12-15',
        text: 'The delivery arrived at Warehouse A at 10:30 AM on 15 December 2026. The vehicle carried 12 boxes and the inspection happened before unloading.',
      },
      {
        id: 'demo-1-stmt-b',
        sourceIdentifier: 'Statement B (Receiving Clerk)',
        sourceType: 'Witness Statement',
        observationDate: '2026-12-15',
        text: 'The delivery arrived at Warehouse A at 11:15 AM on 15 December 2026. The vehicle carried 15 boxes and unloading happened before inspection.',
      },
    ],
  },
  {
    id: 'demo-case-2',
    caseCode: 'FICT-2026-002',
    name: 'Missing Equipment Record',
    description:
      'Fictional inventory comparison checking storage room records and approximate witness recollections for misplaced laboratory equipment.',
    incidentDate: '2026-12-16',
    statements: [
      {
        id: 'demo-2-stmt-a',
        sourceIdentifier: 'Statement A (Inventory Form)',
        sourceType: 'Equipment Record',
        observationDate: '2026-12-16',
        text: 'The equipment was placed in Storage Room B at 4:00 PM.',
      },
      {
        id: 'demo-2-stmt-b',
        sourceIdentifier: 'Statement B (Transfer Note)',
        sourceType: 'Equipment Record',
        observationDate: '2026-12-16',
        text: 'The same equipment was placed in Storage Room C at 4:00 PM.',
      },
      {
        id: 'demo-2-stmt-c',
        sourceIdentifier: 'Statement C (Technician Observation)',
        sourceType: 'Witness Statement',
        observationDate: '2026-12-16',
        text: 'I saw the equipment in Storage Room B at approximately 4:00 PM.',
      },
    ],
  },
  {
    id: 'demo-case-3',
    caseCode: 'FICT-2026-003',
    name: 'Community Event Schedule',
    description:
      'Fictional organizer records illustrating false-positive prevention across date format variations, approximate times, known hall aliases, unrelated events, missing details, and an explicit negation on projector status.',
    incidentDate: '2026-11-10',
    statements: [
      {
        id: 'demo-3-stmt-a',
        sourceIdentifier: 'Statement A (Lead Organizer)',
        sourceType: 'Organizer Note',
        observationDate: '2026-11-10',
        text: 'The community workshop registration opened at 9:00 AM on 2026-11-10 in Main Hall. Around 40 chairs were arranged. Refreshments were served at approximately 11:00 AM. The projector was working properly.',
      },
      {
        id: 'demo-3-stmt-b',
        sourceIdentifier: 'Statement B (Floor Coordinator)',
        sourceType: 'Organizer Note',
        observationDate: '2026-11-10',
        text: 'The community workshop registration opened at about 9:05 AM on 10 November 2026 in Central Hall. Forty chairs were arranged. The projector was not working properly. Separately, the evening cleanup started at 6:00 PM.',
      },
      {
        id: 'demo-3-stmt-c',
        sourceIdentifier: 'Statement C (Volunteer Helper)',
        sourceType: 'Witness Statement',
        observationDate: '2026-11-10',
        text: 'Registration occurred in the morning, and extra banners were delivered to the stage area.',
      },
    ],
  },
];

export async function buildDemoCases(): Promise<ForensicCase[]> {
  const now = new Date().toISOString();
  const cases: ForensicCase[] = [];

  for (const raw of RAW_DEMO_CASES) {
    const statements = await Promise.all(
      raw.statements.map(async (stmt) => ({
        id: stmt.id,
        caseId: raw.id,
        sourceIdentifier: stmt.sourceIdentifier,
        sourceType: stmt.sourceType,
        text: stmt.text,
        observationDate: stmt.observationDate,
        createdAt: now,
        sha256: await computeSha256(stmt.text),
      }))
    );

    cases.push({
      id: raw.id,
      caseCode: raw.caseCode,
      name: raw.name,
      description: raw.description,
      status: 'Ready for Analysis',
      incidentDate: raw.incidentDate,
      archived: false,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
      statements,
      claims: [],
      findings: [],
      reviewHistory: [],
      analysisRuns: [],
      auditLogs: [
        {
          id: `audit-init-${raw.id}`,
          caseId: raw.id,
          action: 'DEMO_CASE_INITIALIZED',
          actor: 'System',
          details:
            'Loaded fictional demonstration statements. Run analysis engine to extract claims and detect potential inconsistencies.',
          timestamp: now,
        },
      ],
    });
  }

  return cases;
}

export async function buildDemoCaseById(caseId: string): Promise<ForensicCase | undefined> {
  const all = await buildDemoCases();
  return all.find((c) => c.id === caseId);
}
