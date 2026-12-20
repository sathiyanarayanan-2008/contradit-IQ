'use client';

import React, { useState } from 'react';
import { Bot, Quote, Send, ShieldCheck } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { CaseGuard } from '@/components/CaseGuard';
import { AssistantResponse, ForensicCase } from '@/types/forensic';

const SUGGESTED_QUESTIONS = [
  'Which statements contain different arrival times?',
  'What information is missing?',
  'Which locations are mentioned?',
  'Show all potential quantity inconsistencies.',
  'Why was this claim flagged?',
  'Which findings still require review?',
];

interface ChatExchange {
  id: string;
  question: string;
  response: AssistantResponse;
}

function AssistantWorkspace({ forensicCase }: { forensicCase: ForensicCase }) {
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [history, setHistory] = useState<ChatExchange[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  async function askQuestion(qText: string) {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setAsking(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: forensicCase.id,
          question: trimmed,
          caseData: {
            id: forensicCase.id,
            name: forensicCase.name,
            statements: forensicCase.statements,
            claims: forensicCase.claims,
            findings: forensicCase.findings,
          },
        }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(err.error || 'Assistant request failed.');
        return;
      }

      const data = (await res.json()) as AssistantResponse;
      setHistory((prev) => [
        ...prev,
        { id: `msg-${Date.now()}`, question: trimmed, response: data },
      ]);
      setQuestion('');
    } catch {
      setErrorMsg('Unable to reach assistant endpoint.');
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Bot className="h-4 w-4 text-accent" aria-hidden="true" />
            Explainable Evidence-Grounded Assistant
          </h2>
          <span className="inline-flex items-center gap-1.5 text-xs text-consistent">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Strictly grounded in current fictional case excerpts
          </span>
        </div>
        <p className="text-xs text-slate-300">
          Every factual answer includes verified Statement IDs, exact source excerpts, and linked
          claim or finding IDs. Never infers guilt, suspects, or deception.
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => askQuestion(q)}
              disabled={asking}
              className="px-3 py-1.5 rounded-full bg-slate-900/80 hover:bg-primary/20 border border-slate-700 hover:border-primary/50 text-xs text-slate-200 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl bg-red-500/15 border border-red-400/35 px-4 py-3 text-xs text-red-200">
          {errorMsg}
        </div>
      )}

      {/* Conversation History */}
      <div className="space-y-4">
        {history.length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
            Select a suggested forensic query above or ask a question about the current fictional
            case statements.
          </div>
        ) : (
          history.map((item) => (
            <div key={item.id} className="glass-panel rounded-2xl p-5 space-y-4">
              <div className="text-sm font-semibold text-cyan-300">Q: {item.question}</div>
              <div className="text-sm text-slate-100 whitespace-pre-line leading-relaxed bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                {item.response.answer}
              </div>

              {item.response.citations.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-400">
                    Verified Source Citations ({item.response.citations.length})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {item.response.citations.map((cit, idx) => (
                      <div
                        key={`${cit.linkedId}-${idx}`}
                        className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-indigo-300">
                            {cit.sourceIdentifier}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {cit.statementId} • {cit.linkedType}:{cit.linkedId}
                          </span>
                        </div>
                        <div className="flex items-start gap-1.5 text-slate-300 italic">
                          <Quote className="h-3.5 w-3.5 text-accent shrink-0 mt-0.5" aria-hidden="true" />
                          <span>&ldquo;{cit.excerpt}&rdquo;</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          askQuestion(question);
        }}
        className="glass-panel rounded-2xl p-3 flex items-center gap-3"
      >
        <input
          type="text"
          aria-label="Ask the evidence assistant"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about times, locations, quantities, missing info, or flagged findings..."
          className="flex-1 bg-transparent px-3 py-2 text-sm text-ink focus:outline-none"
        />
        <button
          type="submit"
          disabled={asking || question.trim().length < 2}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          {asking ? 'Querying...' : 'Ask Assistant'}
        </button>
      </form>
    </div>
  );
}

export default function CaseAssistantPage() {
  return (
    <AppShell>
      <CaseGuard>{(c) => <AssistantWorkspace forensicCase={c} />}</CaseGuard>
    </AppShell>
  );
}
