'use client';

import { useState } from 'react';
import type { Trace } from '@/lib/copilot/types';
import EvalChart from './EvalChart';

const AGENT_COLOR: Record<string, string> = {
  router: '#d6ff3f',
  retriever: '#38bdf8',
  ranker: '#fb923c',
  writer: '#a78bfa',
  verifier: '#34d399',
};

type LlmStatus = { llm: boolean; model: string | null } | null;

function Card({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="border border-[#26262a] bg-[#0b0b0c]">
      <header className="flex items-center justify-between gap-3 border-b border-[#26262a] px-3 py-2 text-[10px] uppercase tracking-widest text-[#8d8d93]">
        <h3 className="font-normal">{title}</h3>
        {right}
      </header>
      <div className="p-3">{children}</div>
    </section>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#26262a]/60 py-1.5 last:border-0">
      <dt className="shrink-0 text-[#8d8d93]">{k}</dt>
      <dd className="min-w-0 text-right text-[#ecebe4]">{v}</dd>
    </div>
  );
}

export default function Inspector({ trace, llm }: { trace: Trace | null; llm: LlmStatus }) {
  const [copied, setCopied] = useState('');
  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(''), 1400);
    } catch {
      setCopied('blocked');
    }
  };

  const live = trace?.engine === 'llm' && trace.llm;
  const total = trace ? trace.stages.reduce((a, s) => a + s.ms, 0) || 1 : 1;

  return (
    <div className="space-y-3 p-4 font-mono text-[12px] leading-relaxed">
      <Card title="Engine · how this answer is made">
        <dl>
          <Row k="Retrieval" v="BM25 + 64-dim hashed vector + rerank (runs in your browser)" />
          <Row k="Corpus" v={trace ? `${trace.chunksTotal} chunks · ${trace.corpusTokens.toLocaleString()} tokens` : 'résumé + 8 case studies'} />
          <Row
            k="Generation"
            v={
              live ? (
                <span className="text-[#d6ff3f]">{trace!.llm!.model} · Anthropic API</span>
              ) : llm?.llm ? (
                <span>{llm.model} · Anthropic API (ready)</span>
              ) : (
                <span className="text-[#fb923c]">Extractive composer · no LLM key set</span>
              )
            }
          />
          {live && <Row k="LLM usage" v={`${trace!.llm!.inTokens} in / ${trace!.llm!.outTokens} out · ${trace!.llm!.ms}ms`} />}
          <Row k="Data sent to LLM" v="your question + the cited public chunks only" />
        </dl>
        {!llm?.llm && !live && (
          <p className="mt-2 border-t border-[#26262a] pt-2 text-[#8d8d93]">
            To switch generation to Claude, set <code className="text-[#ecebe4]">ANTHROPIC_API_KEY</code> in the server environment. The model defaults to{' '}
            <code className="text-[#ecebe4]">claude-haiku-5-5</code> (override with <code className="text-[#ecebe4]">COPILOT_MODEL</code>). Answers stay grounded in the retrieved chunks.
          </p>
        )}
      </Card>

      {trace?.agentsRun && trace.agentsRun.length > 0 && (
        <Card title={`Agent team · ${trace.agentsRun.length} agents ran`}>
          <ol className="space-y-2">
            {trace.agentsRun.map((a, i) => (
              <li key={i} className="grid grid-cols-[22px_1fr_auto] gap-2 border-b border-[#26262a]/60 pb-2 last:border-0 last:pb-0">
                <span className="text-[#d6ff3f]">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <b className="text-[#ecebe4]">{a.agent}</b> <span className="text-[#8d8d93]">· {a.role}</span>
                  <span className="block text-[#8d8d93]">{a.note}</span>
                </span>
                <span className="tabular-nums text-[#8d8d93]">{a.ms.toFixed(2)}ms</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {trace?.subQueries && trace.subQueries.length > 0 && (
        <Card
          title={`Query plan · ${trace.subQueries.length} sub-quer${trace.subQueries.length === 1 ? 'y' : 'ies'}`}
          right={trace.fusion ? <span>RRF k={trace.fusion.k} · {trace.fusion.lists} lists → {trace.fusion.fused}</span> : undefined}
        >
          <ul className="space-y-2">
            {trace.subQueries.map((q, i) => (
              <li key={i}>
                <p className="text-[#ecebe4]"><span className="mr-2 text-[#38bdf8]">Q{i + 1}</span>{q.q}</p>
                <p className="mt-0.5 text-[#8d8d93]">tokens: {q.tokens.join(' · ') || '—'}</p>
              </li>
            ))}
          </ul>
          {trace.iterations && trace.iterations.length > 0 && (
            <div className="mt-3 border-t border-[#26262a] pt-2">
              <p className="mb-1 text-[10px] uppercase tracking-widest text-[#8d8d93]">Reflection loop</p>
              {trace.iterations.map((it) => (
                <p key={it.n} className="text-[#8d8d93]">
                  <span className="text-[#fb923c]">pass {it.n}</span> · coverage {(it.coverage * 100).toFixed(0)}% · +{it.newChunks} new chunks · {it.reason}
                </p>
              ))}
            </div>
          )}
        </Card>
      )}

      {trace?.claims && trace.claims.length > 0 && (
        <Card
          title="Claim verification"
          right={trace.verifier ? <span>{trace.verifier.supported}/{trace.verifier.total} supported · {(trace.verifier.score * 100).toFixed(0)}%</span> : undefined}
        >
          <ul className="space-y-1.5">
            {trace.claims.map((c, i) => (
              <li key={i} className="grid grid-cols-[16px_1fr_auto] gap-2">
                <span style={{ color: c.ok ? '#34d399' : '#f87171' }}>{c.ok ? '✓' : '✗'}</span>
                <span className="line-clamp-2 text-[#8d8d93]">{c.text}</span>
                <span className="tabular-nums text-[#ecebe4]">{c.n ? `[${c.n}] ` : ''}{(c.support * 100).toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Ablation · what each agent adds">
        <EvalChart compact />
      </Card>

      {!trace && (
        <Card title="Pipeline">
          <ol className="space-y-1 text-[#8d8d93]">
            {['Router: intent + simple or compound', 'Decomposer: split into sub-queries, expand synonyms', 'Retrievers: BM25 and vector lists per sub-query', 'Fusion: reciprocal rank fusion (k=60)', 'Reranker: intent boost, phrase overlap, diversity', 'Critic: coverage check, corrective re-retrieval', 'Writer: grounded on the top chunks', 'Verifier: claim-by-claim support check'].map((t, i) => (
              <li key={t}>
                <span className="mr-2 text-[#d6ff3f]">{String(i + 1).padStart(2, '0')}</span>
                {t}
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[#ecebe4]">Ask a question on the left. Every panel here fills in with real numbers from that run.</p>
        </Card>
      )}

      {trace && (
        <>
          <Card title="Latency budget · shown time per stage">
            <div className="flex h-3 w-full overflow-hidden bg-[#26262a]" role="img" aria-label="Stage time distribution">
              {trace.stages.map((s) => (
                <span key={s.id} title={`${s.label} ${s.ms}ms`} style={{ width: `${(s.ms / total) * 100}%`, background: AGENT_COLOR[s.agent] ?? '#d6ff3f' }} />
              ))}
            </div>
            <table className="mt-3 w-full text-left">
              <thead className="text-[10px] uppercase tracking-widest text-[#8d8d93]">
                <tr>
                  <th className="py-1 font-normal">Stage</th>
                  <th className="py-1 font-normal">Agent</th>
                  <th className="py-1 text-right font-normal">Shown</th>
                  <th className="py-1 text-right font-normal">Measured</th>
                </tr>
              </thead>
              <tbody>
                {trace.stages.map((s) => (
                  <tr key={s.id} className="border-t border-[#26262a]/60">
                    <td className="py-1 text-[#ecebe4]">{s.label}</td>
                    <td className="py-1" style={{ color: AGENT_COLOR[s.agent] }}>{s.agent}</td>
                    <td className="py-1 text-right tabular-nums">{s.ms}ms</td>
                    <td className="py-1 text-right tabular-nums text-[#8d8d93]">{s.realMs.toFixed(2)}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-[#8d8d93]">“Shown” paces the animation; “measured” is real compute time in your browser{live ? ', and the generate row is the real API round-trip' : ''}.</p>
          </Card>

          <Card title={`Retrieved chunks · ${trace.retrieved.length}`}>
            <ul className="space-y-2">
              {trace.retrieved.map((c, i) => (
                <li key={c.id} className={`border p-2.5 ${c.picked ? 'border-[#d6ff3f]/50' : 'border-[#26262a]'}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#ecebe4]">
                      <span className="mr-1.5 text-[#8d8d93]">#{i + 1}</span>
                      {c.href ? <a href={c.href} className="underline decoration-[#8d8d93] underline-offset-2 hover:text-[#d6ff3f]">{c.source}</a> : c.source}
                    </span>
                    <span className="tabular-nums text-[#8d8d93]">
                      bm25 {c.tf.toFixed(2)} · rerank <b className={c.picked ? 'text-[#d6ff3f]' : 'text-[#ecebe4]'}>{c.rerank.toFixed(2)}</b> · {c.tokens} tok
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-3 text-[#8d8d93]">{c.text}</p>
                  <p className="mt-1 text-[10px] uppercase tracking-widest" style={{ color: c.picked ? '#d6ff3f' : '#8d8d93' }}>
                    {c.picked ? 'used as context' : 'dropped after rerank'} · {c.id}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Export">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => copy('trace', JSON.stringify(trace, null, 2))} className="min-h-[40px] border border-[#26262a] px-3 text-[#ecebe4] hover:border-[#d6ff3f]">
                {copied === 'trace' ? 'Copied ✓' : 'Copy trace JSON'}
              </button>
              <button type="button" onClick={() => copy('answer', trace.answer)} className="min-h-[40px] border border-[#26262a] px-3 text-[#ecebe4] hover:border-[#d6ff3f]">
                {copied === 'answer' ? 'Copied ✓' : 'Copy answer'}
              </button>
              {copied === 'blocked' && <span className="self-center text-[#fb923c]">Clipboard blocked by browser</span>}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
