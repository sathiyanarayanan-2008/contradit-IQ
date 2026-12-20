import { InconsistencyCategory, Statement } from '@/types/forensic';
import { runFullCaseAnalysis } from './pipeline';

export interface BenchmarkCase {
  id: string;
  name: string;
  expectedCategories: InconsistencyCategory[];
  statements: Statement[];
}

export interface BenchmarkCaseResult {
  id: string;
  name: string;
  expected: InconsistencyCategory[];
  detected: InconsistencyCategory[];
  tp: number;
  fp: number;
  fn: number;
  processingTimeMs: number;
}

export interface BenchmarkSummary {
  totalCases: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  precision: number | null;
  recall: number | null;
  f1Score: number | null;
  averageProcessingTimeMs: number;
  cases: BenchmarkCaseResult[];
  disclaimer: string;
}

function stmt(caseId: string, id: string, source: string, text: string): Statement {
  return {
    id,
    caseId,
    sourceIdentifier: source,
    sourceType: 'Witness Statement',
    text,
    createdAt: '2026-12-20T00:00:00.000Z',
    sha256: 'benchmark',
  };
}

export const BENCHMARK_DATASET: BenchmarkCase[] = [
  {
    id: 'bench-01',
    name: 'Positive: Warehouse Delivery (Temporal + Quantitative + Sequence)',
    expectedCategories: ['Temporal', 'Quantitative', 'Event Sequence'],
    statements: [
      stmt(
        'bench-01',
        'b1-a',
        'Log A',
        'The delivery arrived at Warehouse A at 10:30 AM on 15 December 2026. The vehicle carried 12 boxes and the inspection happened before unloading.'
      ),
      stmt(
        'bench-01',
        'b1-b',
        'Log B',
        'The delivery arrived at Warehouse A at 11:15 AM on 15 December 2026. The vehicle carried 15 boxes and unloading happened before inspection.'
      ),
    ],
  },
  {
    id: 'bench-02',
    name: 'Positive: Missing Equipment (Spatial Conflict + Approx Time Compatible)',
    expectedCategories: ['Spatial'],
    statements: [
      stmt('bench-02', 'b2-a', 'Form A', 'The equipment was placed in Storage Room B at 4:00 PM.'),
      stmt('bench-02', 'b2-b', 'Form B', 'The same equipment was placed in Storage Room C at 4:00 PM.'),
      stmt('bench-02', 'b2-c', 'Tech C', 'I saw the equipment in Storage Room B at approximately 4:00 PM.'),
    ],
  },
  {
    id: 'bench-03',
    name: 'Positive: Explicit Negation + False-Positive Prevention',
    expectedCategories: ['Explicit Negation'],
    statements: [
      stmt(
        'bench-03',
        'b3-a',
        'Org A',
        'The community workshop registration opened at 9:00 AM on 2026-11-10 in Main Hall. Around 40 chairs were arranged. The projector was working properly.'
      ),
      stmt(
        'bench-03',
        'b3-b',
        'Org B',
        'The community workshop registration opened at about 9:05 AM on 10 November 2026 in Central Hall. Forty chairs were arranged. The projector was not working properly. Separately, the evening cleanup started at 6:00 PM.'
      ),
    ],
  },
  {
    id: 'bench-04',
    name: 'Positive: Entity Attribute Discrepancy',
    expectedCategories: ['Entity Attribute'],
    statements: [
      stmt('bench-04', 'b4-a', 'Guard A', 'The bag was red and arrived at 8:00 AM.'),
      stmt('bench-04', 'b4-b', 'Guard B', 'The bag was blue and arrived at 8:00 AM.'),
    ],
  },
  {
    id: 'bench-05',
    name: 'Positive: Calendar Date Discrepancy',
    expectedCategories: ['Temporal'],
    statements: [
      stmt('bench-05', 'b5-a', 'Note A', 'The shipment arrived at Warehouse B on 2026-10-02 at 2:00 PM.'),
      stmt('bench-05', 'b5-b', 'Note B', 'The shipment arrived at Warehouse B on 04 October 2026 at 2:00 PM.'),
    ],
  },
  {
    id: 'bench-06',
    name: 'Negative: Compatible Unit Conversion & Date Formats',
    expectedCategories: [],
    statements: [
      stmt('bench-06', 'b6-a', 'Scale A', 'The shipment carried 1 kg of samples on 2026-09-12 at North Gate.'),
      stmt('bench-06', 'b6-b', 'Scale B', 'The shipment carried 1000 grams of samples on September 12, 2026 at Gate N.'),
    ],
  },
  {
    id: 'bench-07',
    name: 'Negative: Unrelated Events in Same Case',
    expectedCategories: [],
    statements: [
      stmt('bench-07', 'b7-a', 'Staff A', 'Morning briefing started at 8:30 AM in Main Hall.'),
      stmt('bench-07', 'b7-b', 'Staff B', 'Evening cleanup started at 7:00 PM in Warehouse A.'),
    ],
  },
  {
    id: 'bench-08',
    name: 'Negative: Consistent Event Ordering & Approximate Time Overlap',
    expectedCategories: [],
    statements: [
      stmt('bench-08', 'b8-a', 'Clerk A', 'The delivery arrived at 1:00 PM. Inspection happened before unloading.'),
      stmt('bench-08', 'b8-b', 'Clerk B', 'The delivery arrived around 1:10 PM. Prior to unloading, inspection occurred.'),
    ],
  },
];

export async function runBenchmarkSuite(): Promise<BenchmarkSummary> {
  const results: BenchmarkCaseResult[] = [];
  let totalTp = 0;
  let totalFp = 0;
  let totalFn = 0;
  let totalTime = 0;

  for (const item of BENCHMARK_DATASET) {
    const analysis = await runFullCaseAnalysis({
      caseId: item.id,
      statements: item.statements,
      useOptionalAi: false,
    });

    const detectedSet = new Set<InconsistencyCategory>(
      analysis.findings
        .filter(
          (f) => f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency'
        )
        .map((f) => f.category)
    );
    const expectedSet = new Set<InconsistencyCategory>(item.expectedCategories);

    let tp = 0;
    let fp = 0;
    let fn = 0;

    for (const cat of detectedSet) {
      if (expectedSet.has(cat)) tp += 1;
      else fp += 1;
    }
    for (const cat of expectedSet) {
      if (!detectedSet.has(cat)) fn += 1;
    }

    totalTp += tp;
    totalFp += fp;
    totalFn += fn;
    totalTime += analysis.run.processingTimeMs;

    results.push({
      id: item.id,
      name: item.name,
      expected: Array.from(expectedSet),
      detected: Array.from(detectedSet),
      tp,
      fp,
      fn,
      processingTimeMs: analysis.run.processingTimeMs,
    });
  }

  const precision =
    totalTp + totalFp > 0 ? Math.round((totalTp / (totalTp + totalFp)) * 10000) / 10000 : null;
  const recall =
    totalTp + totalFn > 0 ? Math.round((totalTp / (totalTp + totalFn)) * 10000) / 10000 : null;
  const f1Score =
    precision !== null && recall !== null && precision + recall > 0
      ? Math.round(((2 * precision * recall) / (precision + recall)) * 10000) / 10000
      : null;

  return {
    totalCases: BENCHMARK_DATASET.length,
    truePositives: totalTp,
    falsePositives: totalFp,
    falseNegatives: totalFn,
    precision,
    recall,
    f1Score,
    averageProcessingTimeMs:
      Math.round((totalTime / Math.max(1, BENCHMARK_DATASET.length)) * 100) / 100,
    cases: results,
    disclaimer:
      'Synthetic fictional benchmark only. Performance on synthetic test cases does not establish real-world forensic accuracy.',
  };
}
