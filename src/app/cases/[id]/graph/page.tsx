'use client';

import React, { useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Edge,
  MarkerType,
  MiniMap,
  Node,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Network, Play } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { useWorkspace } from '@/components/CaseWorkspaceContext';
import { ForensicCase } from '@/types/forensic';

interface NodeInspectorPayload {
  kind: string;
  title: string;
  subtitle: string;
  details: string[];
}

function buildCaseGraph(forensicCase: ForensicCase): {
  nodes: Node[];
  edges: Edge[];
  inspectorMap: Map<string, NodeInspectorPayload>;
} {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const inspectorMap = new Map<string, NodeInspectorPayload>();
  const addedIds = new Set<string>();

  const addNode = (
    id: string,
    label: string,
    x: number,
    y: number,
    bg: string,
    border: string,
    payload: NodeInspectorPayload
  ) => {
    if (addedIds.has(id)) return;
    addedIds.add(id);
    nodes.push({
      id,
      position: { x, y },
      data: { label },
      style: {
        background: bg,
        color: '#F8FAFC',
        border: `1.5px solid ${border}`,
        borderRadius: '12px',
        padding: '8px 12px',
        fontSize: '11px',
        fontWeight: 600,
        width: 185,
      },
    });
    inspectorMap.set(id, payload);
  };

  // Column 0: Statements
  forensicCase.statements.forEach((stmt, idx) => {
    addNode(`stmt:${stmt.id}`, stmt.sourceIdentifier, 20, idx * 140 + 30, '#111827', '#22D3EE', {
      kind: 'Statement',
      title: stmt.sourceIdentifier,
      subtitle: `${stmt.sourceType} (${stmt.id})`,
      details: [stmt.text, `SHA-256: ${stmt.sha256}`],
    });
  });

  // Track unique Events, Locations, Persons in Columns 1 & 2
  const eventMap = new Map<string, number>();
  const locMap = new Map<string, number>();
  const personMap = new Map<string, number>();

  forensicCase.claims.forEach((claim, cIdx) => {
    // Event node
    if (!eventMap.has(claim.eventId)) {
      const eRow = eventMap.size;
      eventMap.set(claim.eventId, eRow);
      addNode(
        `evt:${claim.eventId}`,
        `Event: ${claim.subject}`,
        270,
        eRow * 120 + 25,
        '#1e1b4b',
        '#6366F1',
        {
          kind: 'Event',
          title: claim.subject,
          subtitle: claim.eventId,
          details: [`Predicate: ${claim.predicate}`, `Source excerpt: "${claim.sourceExcerpt}"`],
        }
      );
    }

    // Claim node (Column 2)
    const claimNodeId = `claim:${claim.id}`;
    addNode(
      claimNodeId,
      `${claim.attributeType}: ${claim.originalValue}`,
      530,
      cIdx * 92 + 20,
      '#0f172a',
      '#818CF8',
      {
        kind: 'Extracted Claim',
        title: `${claim.subject} • ${claim.predicate}`,
        subtitle: `Normalized: ${claim.normalizedValue}`,
        details: [
          `Excerpt: "${claim.sourceExcerpt}"`,
          `Method: ${claim.extractionMethod} (${claim.extractionConfidence})`,
        ],
      }
    );

    edges.push({
      id: `e-stmt-claim-${claim.id}`,
      source: `stmt:${claim.statementId}`,
      target: claimNodeId,
      label: 'supports',
      style: { stroke: '#475569' },
      labelStyle: { fill: '#94a3b8', fontSize: 9 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#475569' },
    });

    edges.push({
      id: `e-claim-evt-${claim.id}`,
      source: claimNodeId,
      target: `evt:${claim.eventId}`,
      label: 'describes',
      style: { stroke: '#6366F1' },
      labelStyle: { fill: '#a5b4fc', fontSize: 9 },
    });

    // Location nodes
    if (claim.attributeType === 'spatial') {
      const locId = `loc:${claim.normalizedValue}`;
      if (!locMap.has(locId)) {
        const lRow = locMap.size;
        locMap.set(locId, lRow);
        addNode(locId, `Loc: ${claim.object}`, 800, lRow * 110 + 30, '#083344', '#22D3EE', {
          kind: 'Location',
          title: claim.object,
          subtitle: claim.normalizedValue,
          details: [`Referenced in: "${claim.sourceExcerpt}"`],
        });
      }
      edges.push({
        id: `e-evt-loc-${claim.id}`,
        source: `evt:${claim.eventId}`,
        target: locId,
        label: 'occurs at',
        style: { stroke: '#22D3EE' },
        labelStyle: { fill: '#67e8f9', fontSize: 9 },
      });
    }

    // Person / Identifier nodes
    if (claim.attributeType === 'person') {
      const pId = `person:${claim.normalizedValue}`;
      if (!personMap.has(pId)) {
        const pRow = personMap.size;
        personMap.set(pId, pRow);
        addNode(pId, `Person: ${claim.subject}`, 800, (locMap.size + pRow) * 110 + 60, '#1e293b', '#34D399', {
          kind: 'Fictional Identifier',
          title: claim.subject,
          subtitle: claim.normalizedValue,
          details: [`Mentioned in: "${claim.sourceExcerpt}"`],
        });
      }
      edges.push({
        id: `e-stmt-person-${claim.id}`,
        source: `stmt:${claim.statementId}`,
        target: pId,
        label: 'mentions',
        style: { stroke: '#34D399' },
        labelStyle: { fill: '#6ee7b7', fontSize: 9 },
      });
    }
  });

  // Inconsistency nodes (Column 3)
  const flagged = forensicCase.findings.filter(
    (f) => f.outcome === 'Potential inconsistency' || f.outcome === 'Possible inconsistency'
  );
  flagged.forEach((f, idx) => {
    const fNodeId = `finding:${f.id}`;
    addNode(
      fNodeId,
      `Conflict: ${f.category}`,
      1050,
      idx * 125 + 40,
      '#450a0a',
      '#F87171',
      {
        kind: f.outcome,
        title: `${f.category} (${f.ruleId})`,
        subtitle: `${f.statementASource} vs ${f.statementBSource}`,
        details: [
          f.explanation,
          `A: "${f.excerptA}"`,
          `B: "${f.excerptB}"`,
        ],
      }
    );

    edges.push({
      id: `e-f-a-${f.id}`,
      source: `claim:${f.claimA.id}`,
      target: fNodeId,
      label: 'potentially conflicts',
      animated: true,
      style: { stroke: '#F87171', strokeWidth: 2 },
      labelStyle: { fill: '#fca5a5', fontSize: 9 },
    });
    edges.push({
      id: `e-f-b-${f.id}`,
      source: `claim:${f.claimB.id}`,
      target: fNodeId,
      label: 'potentially conflicts',
      animated: true,
      style: { stroke: '#F87171', strokeWidth: 2 },
      labelStyle: { fill: '#fca5a5', fontSize: 9 },
    });
  });

  return { nodes, edges, inspectorMap };
}

function GraphWorkspace({ forensicCase }: { forensicCase: ForensicCase }) {
  const { runAnalysis } = useWorkspace();
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const { nodes, edges, inspectorMap } = useMemo(
    () => buildCaseGraph(forensicCase),
    [forensicCase]
  );

  const selectedPayload = selectedNodeId ? inspectorMap.get(selectedNodeId) : undefined;

  return (
    <div className="space-y-4">
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Network className="h-4 w-4 text-accent" aria-hidden="true" />
            Evidence Relationship Graph
          </h2>
          <p className="text-xs text-slate-400">
            Generated dynamically from actual extracted statements, events, locations, claims, and
            flagged inconsistencies. Click any node to inspect details.
          </p>
        </div>
        {forensicCase.claims.length === 0 && (
          <button
            type="button"
            onClick={() => runAnalysis(forensicCase.id)}
            disabled={forensicCase.statements.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Run Analysis to Build Graph
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-9 glass-panel rounded-2xl overflow-hidden h-[560px]">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            fitView
            onNodeClick={(_, node) => setSelectedNodeId(node.id)}
          >
            <Background color="#1e293b" gap={20} />
            <Controls />
            <MiniMap
              nodeColor="#6366F1"
              maskColor="rgba(8, 11, 22, 0.7)"
              style={{ backgroundColor: '#0f172a' }}
            />
          </ReactFlow>
        </div>

        <aside className="lg:col-span-3 glass-panel rounded-2xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-semibold text-ink">Node Inspector</h3>
          {!selectedPayload ? (
            <div className="text-xs text-slate-400 space-y-2">
              <p>Click any node in the graph to inspect its linked evidence.</p>
              <div className="pt-2 space-y-1 text-[11px]">
                <div><span className="text-cyan-300">■</span> Statements &amp; Locations</div>
                <div><span className="text-indigo-300">■</span> Events &amp; Claims</div>
                <div><span className="text-consistent">■</span> Fictional Identifiers</div>
                <div><span className="text-conflict">■</span> Potential Inconsistencies</div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              <span className="inline-block px-2 py-0.5 rounded-full bg-primary/20 text-indigo-200 border border-primary/40 text-[11px]">
                {selectedPayload.kind}
              </span>
              <div className="text-sm font-semibold text-ink">{selectedPayload.title}</div>
              <div className="font-mono text-[11px] text-cyan-300 break-all">
                {selectedPayload.subtitle}
              </div>
              <ul className="space-y-2 pt-1">
                {selectedPayload.details.map((d, i) => (
                  <li
                    key={i}
                    className="rounded-lg bg-slate-900/70 border border-slate-800 p-2.5 text-slate-300 leading-relaxed"
                  >
                    {d}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export default function CaseGraphPage() {
  return (
    <AppShell>
      <CaseGuard>{(c) => <GraphWorkspace forensicCase={c} />}</CaseGuard>
    </AppShell>
  );
}
