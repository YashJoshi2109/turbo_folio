'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import type { Stage, Trace } from '@/lib/copilot/types';

const AGENT_COLOR: Record<string, string> = {
  router: '#d6ff3f',
  retriever: '#38bdf8',
  ranker: '#fb923c',
  writer: '#a78bfa',
  verifier: '#34d399',
};

const IDLE: { id: string; label: string; agent: string }[] = [
  { id: 'input', label: 'Input', agent: 'router' },
  { id: 'guard', label: 'Guard', agent: 'verifier' },
  { id: 'intent', label: 'Intent', agent: 'router' },
  { id: 'tokenize', label: 'Tokenize', agent: 'retriever' },
  { id: 'embed', label: 'Embed', agent: 'retriever' },
  { id: 'retrieve', label: 'Retrieve', agent: 'retriever' },
  { id: 'rerank', label: 'Rerank', agent: 'ranker' },
  { id: 'plan', label: 'Plan', agent: 'writer' },
  { id: 'generate', label: 'Generate', agent: 'writer' },
  { id: 'cite', label: 'Cite', agent: 'verifier' },
];

function Tile({ k, v, accent }: { k: string; v: string; accent?: boolean }) {
  return (
    <div className="border border-[#26262a] bg-[#0b0b0c] px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-widest text-[#8d8d93]">{k}</div>
      <div className={`mt-0.5 text-[20px] font-bold leading-none ${accent ? 'text-[#d6ff3f]' : 'text-[#ecebe4]'}`}>{v}</div>
    </div>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const w = max > 0 ? Math.max(3, (value / max) * 100) : 3;
  return (
    <div className="grid grid-cols-[88px_1fr_40px] items-center gap-2 text-[11px]">
      <span className="truncate text-[#8d8d93]">{label}</span>
      <span className="h-2 bg-[#26262a]">
        <span className="block h-full" style={{ width: `${w}%`, background: color }} />
      </span>
      <span className="text-right tabular-nums text-[#ecebe4]">{value.toFixed(2)}</span>
    </div>
  );
}

function Extra({ stage, trace }: { stage: Stage; trace: Trace }): ReactNode {
  switch (stage.id) {
    case 'tokenize':
      return trace.queryTokens.length ? (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {trace.queryTokens.slice(0, 24).map((t, i) => (
            <li key={i} className="border border-[#38bdf8]/50 px-2 py-1 text-[12px] text-[#ecebe4]">
              <span className="mr-1 text-[#38bdf8]">{i + 1}</span>
              {t}
            </li>
          ))}
        </ul>
      ) : null;
    case 'retrieve': {
      const max = Math.max(...trace.retrieved.map((c) => c.tf), 0.0001);
      return (
        <div className="mt-2 space-y-1.5">
          <p className="text-[11px] text-[#8d8d93]">
            {trace.chunksTotal} chunks scanned · {trace.corpusTokens.toLocaleString()} tokens in corpus
          </p>
          {trace.retrieved.map((c) => (
            <Bar key={c.id} label={c.source.replace(/^.*· /, '')} value={c.tf} max={max} color="#38bdf8" />
          ))}
        </div>
      );
    }
    case 'rerank':
      return (
        <div className="mt-2 space-y-1.5">
          {trace.retrieved.map((c) => (
            <Bar key={c.id} label={c.source.replace(/^.*· /, '')} value={c.rerank} max={1} color={c.picked ? '#d6ff3f' : '#8d8d93'} />
          ))}
          <p className="text-[11px] text-[#8d8d93]">
            <span className="text-[#d6ff3f]">■</span> used in answer · <span className="text-[#8d8d93]">■</span> dropped
          </p>
        </div>
      );
    case 'generate':
      return (
        <p className="mt-2 text-[12px] text-[#ecebe4]">
          {trace.answerTokens.length} tokens composed from {trace.retrieved.filter((c) => c.picked).length} chunks
        </p>
      );
    case 'cite':
      return trace.citations.length ? (
        <ul className="mt-2 space-y-1 text-[12px]">
          {trace.citations.map((c) => (
            <li key={c.n} className="flex gap-2">
              <span className="text-[#d6ff3f]">[{c.n}]</span>
              <span className="text-[#ecebe4]">{c.source}</span>
            </li>
          ))}
        </ul>
      ) : null;
    default:
      return null;
  }
}

export default function MobileManual({
  trace,
  stagesShown,
  running,
}: {
  trace: Trace | null;
  stagesShown: number;
  running: boolean;
}) {
  const stages: { id: string; label: string; agent: string; ms?: number; real?: number; detail?: string; full?: Stage }[] = trace
    ? trace.stages.map((s) => ({ id: s.id, label: s.label, agent: s.agent, ms: s.ms, real: s.realMs, detail: s.detail, full: s }))
    : IDLE;
  const shown = trace ? stagesShown : 0;
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rail.current?.children[Math.min(Math.max(shown - 1, 0), stages.length - 1)] as HTMLElement | undefined;
    if (el && rail.current) rail.current.scrollTo({ left: el.offsetLeft - 16, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);
  const tokIn = trace ? trace.queryTokens.length + trace.retrieved.filter((c) => c.picked).reduce((a, c) => a + c.tokens, 0) : 0;

  return (
    <div className="px-4 pb-10 pt-4 font-mono">
      <div className="mb-4 grid grid-cols-2 gap-2">
        <Tile k="Tokens in" v={trace ? String(tokIn) : '—'} />
        <Tile k="Tokens out" v={trace ? String(trace.answerTokens.length) : '—'} />
        <Tile k="Chunks scanned" v={trace ? String(trace.chunksTotal) : '—'} />
        <Tile k="Grounded" v={trace ? (trace.grounded ? 'YES' : 'NO') : '—'} accent={!!trace?.grounded} />
        <Tile k="Stage" v={`${shown}/${stages.length}`} />
        <Tile k="Total" v={trace ? `${trace.totalMs.toFixed(0)}ms` : '—'} />
      </div>

      {!trace && (
        <p className="mb-4 border border-dashed border-[#26262a] p-3 text-[13px] leading-relaxed text-[#8d8d93]">
          AWAITING QUERY. Go to <b className="text-[#ecebe4]">Chat</b>, ask something, and each stage below fills in with real numbers from that run.
        </p>
      )}

      <p className="mb-2 text-[10px] uppercase tracking-widest text-[#8d8d93]">Pipeline · swipe sideways →</p>
      <div ref={rail} className="-mx-4 mb-5 flex snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" tabIndex={0} aria-label="Pipeline stages, scroll sideways">
        {stages.map((s, i) => {
          const done = i < shown;
          const current = running && i === shown;
          const color = AGENT_COLOR[s.agent] ?? '#d6ff3f';
          return (
            <div key={s.id} className={`w-[200px] shrink-0 snap-start border p-3 ${done ? 'border-[#3a3a40] bg-[#0b0b0c]' : 'border-[#26262a] opacity-60'} ${current ? 'animate-pulse' : ''}`} style={{ borderTopColor: done || current ? color : undefined, borderTopWidth: 2 }}>
              <div className="flex items-center justify-between text-[10px] uppercase tracking-widest">
                <span style={{ color }}>{String(i + 1).padStart(2, '0')} · {s.agent}</span>
                <span className="tabular-nums text-[#8d8d93]">{done && s.real !== undefined ? `${s.real.toFixed(1)}ms` : '—'}</span>
              </div>
              <p className="mt-1 text-[15px] font-bold text-[#ecebe4]">{s.label}</p>
              <p className="mt-1 line-clamp-3 min-h-[3.6em] text-[11px] leading-snug text-[#8d8d93]">{done ? s.detail : 'waiting…'}</p>
            </div>
          );
        })}
      </div>

      <ol className="relative">
        {stages.map((s, i) => {
          const done = i < shown;
          const current = running && i === shown;
          const color = AGENT_COLOR[s.agent] ?? '#d6ff3f';
          return (
            <li key={s.id} className="relative pb-4 pl-10 last:pb-0">
              {i < stages.length - 1 && <span aria-hidden className="absolute bottom-0 left-[13px] top-7 w-px" style={{ background: done ? color : '#26262a' }} />}
              <span
                aria-hidden
                className={`absolute left-0 top-0 flex h-7 w-7 items-center justify-center border text-[11px] font-bold ${current ? 'animate-pulse' : ''}`}
                style={{ borderColor: done || current ? color : '#26262a', color: done ? '#0b0b0c' : color, background: done ? color : '#0b0b0c' }}
              >
                {i + 1}
              </span>
              <div className={`border px-3 py-2.5 ${done ? 'border-[#3a3a40] bg-[#0b0b0c]' : 'border-[#26262a] opacity-60'}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-bold text-[#ecebe4]">{s.label}</span>
                  <span className="text-[10px] uppercase tracking-widest" style={{ color }}>
                    {s.agent}
                  </span>
                </div>
                {done && s.detail && <p className="mt-1 text-[12px] leading-relaxed text-[#8d8d93]">{s.detail}</p>}
                {done && s.full && trace && <Extra stage={s.full} trace={trace} />}
                {done && s.ms !== undefined && (
                  <p className="mt-2 text-[10px] uppercase tracking-widest text-[#8d8d93]">
                    {s.ms}ms shown · {s.real?.toFixed(2)}ms measured
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
