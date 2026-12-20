import {
  AssistantCitation,
  AssistantResponse,
  ComparisonFinding,
  ExtractedClaim,
  Statement,
} from '@/types/forensic';
import { detectMissingInformation } from './missing-info';

const INSUFFICIENT_MSG = 'Insufficient information in the available fictional statements.';

const PROHIBITED_INTENT_REGEX =
  /\b(guilty|guilt|who lied|liar|punish|punishment|sentence|arrest|suspect|criminal|deceptive|honest score|credibility score)\b/i;

export function answerCaseQuestionDeterministically(params: {
  question: string;
  statements: Statement[];
  claims: ExtractedClaim[];
  findings: ComparisonFinding[];
}): AssistantResponse {
  const { question, statements, claims, findings } = params;
  const q = question.trim().toLowerCase();

  if (PROHIBITED_INTENT_REGEX.test(q)) {
    return {
      answer:
        'ContradictIQ AI is a decision-support tool for reviewing fictional statements. It does not identify suspects, infer guilt, score honesty, declare intentional deception, or recommend punishments. Ask about extracted claims, timestamps, locations, quantities, missing information, or flagged findings instead.',
      mode: 'deterministic',
      sufficientEvidence: false,
      citations: [],
    };
  }

  if (statements.length === 0) {
    return {
      answer: INSUFFICIENT_MSG,
      mode: 'deterministic',
      sufficientEvidence: false,
      citations: [],
    };
  }

  const stmtMap = new Map(statements.map((s) => [s.id, s]));
  const citations: AssistantCitation[] = [];

  // 1. Missing information queries
  if (/\b(missing|lacking|incomplete|gap|gaps|omitted|not mentioned)\b/.test(q)) {
    const missing = detectMissingInformation(statements, claims);
    if (missing.length === 0) {
      return {
        answer: 'No major missing temporal, spatial, or quantity fields were flagged across the current fictional statements.',
        mode: 'deterministic',
        sufficientEvidence: true,
        citations: statements.slice(0, 3).map((s) => ({
          statementId: s.id,
          sourceIdentifier: s.sourceIdentifier,
          excerpt: s.text.slice(0, 140),
          linkedId: s.id,
          linkedType: 'statement',
        })),
      };
    }

    const lines = missing.map((m) => {
      citations.push({
        statementId: m.statementId,
        sourceIdentifier: m.sourceIdentifier,
        excerpt: m.excerpt,
        linkedId: m.claimId ?? m.statementId,
        linkedType: m.claimId ? 'claim' : 'statement',
      });
      return `- ${m.sourceIdentifier} (${m.statementId}): ${m.reason}`;
    });

    return {
      answer: `Detected ${missing.length} missing or imprecise detail(s) in the current fictional case:\n${lines.join('\n')}`,
      mode: 'deterministic',
      sufficientEvidence: true,
      citations,
    };
  }

  // 2. Review status queries ("which findings still require review", "pending review", "unresolved")
  if (/\b(review|pending|unresolved|unreviewed|status)\b/.test(q)) {
    const needsReview = findings.filter(
      (f) =>
        (f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency') &&
        (f.reviewStatus === 'pending_review' ||
          f.reviewStatus === 'accepted_for_review' ||
          f.reviewStatus === 'unresolved')
    );
    if (needsReview.length === 0) {
      if (findings.length === 0) {
        return {
          answer: `${INSUFFICIENT_MSG} No comparison findings have been generated yet — run the analysis engine first.`,
          mode: 'deterministic',
          sufficientEvidence: false,
          citations: [],
        };
      }
      return {
        answer: 'All potential or possible inconsistencies in this case have been reviewed (marked as explained or false positive).',
        mode: 'deterministic',
        sufficientEvidence: true,
        citations: findings.slice(0, 3).map((f) => ({
          statementId: f.statementAId,
          sourceIdentifier: f.statementASource,
          excerpt: f.excerptA,
          linkedId: f.id,
          linkedType: 'finding',
        })),
      };
    }

    const lines = needsReview.map((f) => {
      citations.push(
        {
          statementId: f.statementAId,
          sourceIdentifier: f.statementASource,
          excerpt: f.excerptA,
          linkedId: f.id,
          linkedType: 'finding',
        },
        {
          statementId: f.statementBId,
          sourceIdentifier: f.statementBSource,
          excerpt: f.excerptB,
          linkedId: f.id,
          linkedType: 'finding',
        }
      );
      return `- [${f.id}] ${f.category} (${f.outcome}, status: ${f.reviewStatus}): "${f.normalizedValueA}" vs "${f.normalizedValueB}"`;
    });

    return {
      answer: `${needsReview.length} finding(s) currently require human review:\n${lines.join('\n')}`,
      mode: 'deterministic',
      sufficientEvidence: true,
      citations,
    };
  }

  // 3. Why was a claim/finding flagged?
  if (/\b(why|flagged|explain|rule|how was)\b/.test(q)) {
    const idMatch = /\b([a-z0-9-]+-(?:fnd|clm)-\d+)\b/i.exec(question);
    if (idMatch) {
      const targetId = idMatch[1];
      const finding = findings.find((f) => f.id.toLowerCase() === targetId.toLowerCase());
      if (finding) {
        return {
          answer: `Finding ${finding.id} (${finding.category} - ${finding.outcome}) was flagged by rule ${finding.ruleId}: ${finding.explanation}`,
          mode: 'deterministic',
          sufficientEvidence: true,
          citations: [
            {
              statementId: finding.statementAId,
              sourceIdentifier: finding.statementASource,
              excerpt: finding.excerptA,
              linkedId: finding.id,
              linkedType: 'finding',
            },
            {
              statementId: finding.statementBId,
              sourceIdentifier: finding.statementBSource,
              excerpt: finding.excerptB,
              linkedId: finding.id,
              linkedType: 'finding',
            },
          ],
        };
      }
      const claim = claims.find((c) => c.id.toLowerCase() === targetId.toLowerCase());
      if (claim) {
        const linkedFindings = findings.filter(
          (f) => f.claimA.id === claim.id || f.claimB.id === claim.id
        );
        const stmt = stmtMap.get(claim.statementId);
        return {
          answer:
            linkedFindings.length > 0
              ? `Claim ${claim.id} (${claim.normalizedValue}) is involved in ${linkedFindings.length} finding(s): ${linkedFindings
                  .map((f) => `${f.id} [${f.ruleId}: ${f.explanation}]`)
                  .join('; ')}`
              : `Claim ${claim.id} (${claim.normalizedValue}) was extracted via ${claim.extractionMethod} with confidence "${claim.extractionConfidence}" and has no inconsistency findings.`,
          mode: 'deterministic',
          sufficientEvidence: true,
          citations: [
            {
              statementId: claim.statementId,
              sourceIdentifier: stmt?.sourceIdentifier ?? claim.statementId,
              excerpt: claim.sourceExcerpt,
              linkedId: claim.id,
              linkedType: 'claim',
            },
          ],
        };
      }
    }

    const flagged = findings.filter(
      (f) => f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency'
    );
    if (flagged.length === 0) {
      return {
        answer: INSUFFICIENT_MSG,
        mode: 'deterministic',
        sufficientEvidence: false,
        citations: [],
      };
    }

    const summaryLines = flagged.map((f) => {
      citations.push(
        {
          statementId: f.statementAId,
          sourceIdentifier: f.statementASource,
          excerpt: f.excerptA,
          linkedId: f.id,
          linkedType: 'finding',
        },
        {
          statementId: f.statementBId,
          sourceIdentifier: f.statementBSource,
          excerpt: f.excerptB,
          linkedId: f.id,
          linkedType: 'finding',
        }
      );
      return `- [${f.id}] (${f.ruleId}): ${f.explanation}`;
    });

    return {
      answer: `Explanation of flagged potential inconsistencies (${flagged.length}):\n${summaryLines.join('\n')}`,
      mode: 'deterministic',
      sufficientEvidence: true,
      citations,
    };
  }

  // 4. Locations mentioned
  if (/\b(location|locations|where|place|places|room|hall|warehouse)\b/.test(q)) {
    const locClaims = claims.filter((c) => c.attributeType === 'spatial');
    if (locClaims.length === 0) {
      return {
        answer: INSUFFICIENT_MSG,
        mode: 'deterministic',
        sufficientEvidence: false,
        citations: [],
      };
    }
    const lines = locClaims.map((c) => {
      const stmt = stmtMap.get(c.statementId);
      citations.push({
        statementId: c.statementId,
        sourceIdentifier: stmt?.sourceIdentifier ?? c.statementId,
        excerpt: c.sourceExcerpt,
        linkedId: c.id,
        linkedType: 'claim',
      });
      return `- ${stmt?.sourceIdentifier ?? c.statementId} (${c.statementId}): "${c.originalValue}" (normalized: ${c.normalizedValue}) for ${c.subject}`;
    });

    return {
      answer: `Locations extracted from the fictional statements:\n${lines.join('\n')}`,
      mode: 'deterministic',
      sufficientEvidence: true,
      citations,
    };
  }

  // 5. Arrival times / temporal inconsistencies / times
  if (/\b(time|times|arrival|arrived|when|date|dates|temporal|schedule)\b/.test(q)) {
    const temporalFindings = findings.filter(
      (f) =>
        f.category === 'Temporal' &&
        (f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency')
    );
    const temporalClaims = claims.filter((c) => c.attributeType === 'temporal');

    if (temporalClaims.length === 0) {
      return {
        answer: INSUFFICIENT_MSG,
        mode: 'deterministic',
        sufficientEvidence: false,
        citations: [],
      };
    }

    const lines: string[] = [];
    if (temporalFindings.length > 0) {
      lines.push(`Potential temporal inconsistencies (${temporalFindings.length}):`);
      for (const f of temporalFindings) {
        lines.push(`- [${f.id}] ${f.statementASource} vs ${f.statementBSource}: ${f.explanation}`);
        citations.push(
          {
            statementId: f.statementAId,
            sourceIdentifier: f.statementASource,
            excerpt: f.excerptA,
            linkedId: f.id,
            linkedType: 'finding',
          },
          {
            statementId: f.statementBId,
            sourceIdentifier: f.statementBSource,
            excerpt: f.excerptB,
            linkedId: f.id,
            linkedType: 'finding',
          }
        );
      }
    } else {
      lines.push('No temporal inconsistencies flagged. Extracted temporal claims:');
      for (const c of temporalClaims) {
        const stmt = stmtMap.get(c.statementId);
        lines.push(`- ${stmt?.sourceIdentifier ?? c.statementId}: ${c.originalValue} (${c.normalizedValue})`);
        citations.push({
          statementId: c.statementId,
          sourceIdentifier: stmt?.sourceIdentifier ?? c.statementId,
          excerpt: c.sourceExcerpt,
          linkedId: c.id,
          linkedType: 'claim',
        });
      }
    }

    return {
      answer: lines.join('\n'),
      mode: 'deterministic',
      sufficientEvidence: true,
      citations,
    };
  }

  // 6. Quantity inconsistencies
  if (/\b(quantity|quantities|count|counts|boxes|chairs|how many|number|amount)\b/.test(q)) {
    const qtyFindings = findings.filter(
      (f) =>
        f.category === 'Quantitative' &&
        (f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency')
    );
    const qtyClaims = claims.filter((c) => c.attributeType === 'quantitative');

    if (qtyClaims.length === 0) {
      return {
        answer: INSUFFICIENT_MSG,
        mode: 'deterministic',
        sufficientEvidence: false,
        citations: [],
      };
    }

    const lines: string[] = [];
    if (qtyFindings.length > 0) {
      lines.push(`Potential quantity inconsistencies (${qtyFindings.length}):`);
      for (const f of qtyFindings) {
        lines.push(`- [${f.id}] ${f.explanation}`);
        citations.push(
          {
            statementId: f.statementAId,
            sourceIdentifier: f.statementASource,
            excerpt: f.excerptA,
            linkedId: f.id,
            linkedType: 'finding',
          },
          {
            statementId: f.statementBId,
            sourceIdentifier: f.statementBSource,
            excerpt: f.excerptB,
            linkedId: f.id,
            linkedType: 'finding',
          }
        );
      }
    } else {
      lines.push('No quantity inconsistencies flagged. Extracted quantities:');
      for (const c of qtyClaims) {
        const stmt = stmtMap.get(c.statementId);
        lines.push(`- ${stmt?.sourceIdentifier ?? c.statementId}: ${c.originalValue} (${c.normalizedValue})`);
        citations.push({
          statementId: c.statementId,
          sourceIdentifier: stmt?.sourceIdentifier ?? c.statementId,
          excerpt: c.sourceExcerpt,
          linkedId: c.id,
          linkedType: 'claim',
        });
      }
    }

    return {
      answer: lines.join('\n'),
      mode: 'deterministic',
      sufficientEvidence: true,
      citations,
    };
  }

  // 7. General keyword search across statements and findings
  const keywords = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['what', 'which', 'where', 'when', 'show', 'tell', 'about', 'from', 'the', 'are', 'were', 'was', 'all', 'does', 'have'].includes(w));

  if (keywords.length > 0) {
    const matchedClaims = claims.filter((c) => {
      const hay = `${c.subject} ${c.object} ${c.normalizedValue} ${c.sourceExcerpt}`.toLowerCase();
      return keywords.some((kw) => hay.includes(kw));
    });

    if (matchedClaims.length > 0) {
      const lines = matchedClaims.slice(0, 8).map((c) => {
        const stmt = stmtMap.get(c.statementId);
        citations.push({
          statementId: c.statementId,
          sourceIdentifier: stmt?.sourceIdentifier ?? c.statementId,
          excerpt: c.sourceExcerpt,
          linkedId: c.id,
          linkedType: 'claim',
        });
        return `- [${c.id}] ${stmt?.sourceIdentifier ?? c.statementId}: "${c.sourceExcerpt}" (${c.attributeType}: ${c.normalizedValue})`;
      });
      return {
        answer: `Found ${matchedClaims.length} matching claim(s) in the current fictional case:\n${lines.join('\n')}`,
        mode: 'deterministic',
        sufficientEvidence: true,
        citations,
      };
    }
  }

  // 8. Summary fallback if user asks for "summary" or "all findings"
  if (/\b(summary|overview|inconsistenc|contradiction|conflict|finding|findings)\b/.test(q)) {
    const flagged = findings.filter(
      (f) => f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency'
    );
    if (flagged.length === 0) {
      return {
        answer:
          findings.length > 0
            ? 'No potential or possible inconsistencies were detected across the compared claims in this case.'
            : INSUFFICIENT_MSG,
        mode: 'deterministic',
        sufficientEvidence: findings.length > 0,
        citations: [],
      };
    }
    const lines = flagged.map((f) => {
      citations.push(
        {
          statementId: f.statementAId,
          sourceIdentifier: f.statementASource,
          excerpt: f.excerptA,
          linkedId: f.id,
          linkedType: 'finding',
        },
        {
          statementId: f.statementBId,
          sourceIdentifier: f.statementBSource,
          excerpt: f.excerptB,
          linkedId: f.id,
          linkedType: 'finding',
        }
      );
      return `- [${f.id}] ${f.category} (${f.outcome}): ${f.differenceSummary ?? f.explanation}`;
    });
    return {
      answer: `Detected ${flagged.length} potential/possible inconsistency indicator(s) for human review:\n${lines.join('\n')}`,
      mode: 'deterministic',
      sufficientEvidence: true,
      citations,
    };
  }

  return {
    answer: INSUFFICIENT_MSG,
    mode: 'deterministic',
    sufficientEvidence: false,
    citations: [],
  };
}
