'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ask } from '@/lib/copilot/engine';
import { tokenize } from '@/lib/copilot/corpus';
import type { Trace } from '@/lib/copilot/types';
import type { MatchResult } from '@/lib/recruiter/types';
import MobileManual from './MobileManual';
import Blueprint from './Blueprint';
import Inspector from './Inspector';
import ChatPane, { answerWords, type Turn } from './ChatPane';
import Launcher from './Launcher';
import WindowFrame from '../WindowFrame';

type Phase = 'idle' | 'running' | 'done';

function Metric({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline gap-1.5 whitespace-nowrap">
      <span className="text-[#8d8d93]">{k}</span>
      <span className="tabular-nums text-[#ecebe4]">{v}</span>
    </div>
  );
}

/** Claim-level support check for an LLM answer: token containment against its cited chunk. */
function verifyLlm(answer: string, trace: Trace): Pick<Trace, 'claims' | 'verifier'> {
  const cited = trace.citations.map((c) => trace.retrieved.find((x) => x.id === c.chunkId));
  const all = new Set(cited.flatMap((c) => (c ? tokenize(c.text) : [])));
  const sentences = answer.split(/(?<=[.!?])\s+|\n+/).map((t) => t.replace(/^[-*]\s*/, '').trim()).filter((t) => t.length > 12);
  const claims = sentences.map((text) => {
    const m = text.match(/\[(\d+)\]/);
    const n = m ? Number(m[1]) : null;
    const toks = tokenize(text.replace(/\[\d+\]/g, ''));
    const pool = n && cited[n - 1] ? new Set(tokenize(cited[n - 1]!.text)) : all;
    const hit = toks.filter((t) => pool.has(t)).length;
    const support = toks.length ? hit / toks.length : 1;
    return { text, n, support, ok: support >= 0.5 };
  });
  const supported = claims.filter((c) => c.ok).length;
  return { claims, verifier: { supported, total: claims.length, score: claims.length ? supported / claims.length : 1 } };
}

export default function Copilot() {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [phase, setPhase] = useState<Phase>('idle');
  const [activeId, setActiveId] = useState<number | null>(null);
  const [tab, setTab] = useState<'chat' | 'blueprint'>('chat');
  const [minimized, setMinimized] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const runId = useRef(0);
  const skipRef = useRef(false);
  const wakers = useRef<Set<() => void>>(new Set());
  const nextId = useRef(1);
  const busy = useRef(false);
  const llmOn = useRef(false);
  const [llm, setLlm] = useState<{ llm: boolean; model: string | null } | null>(null);
  useEffect(() => {
    if (!open || llm) return;
    fetch('/api/copilot')
      .then((r) => r.json())
      .then((j) => { llmOn.current = !!j.llm; setLlm({ llm: !!j.llm, model: j.model ?? null }); })
      .catch(() => setLlm({ llm: false, model: null }));
  }, [open, llm]);

  const openDialog = useCallback(() => {
    setMinimized(false);
    setOpen(true);
  }, []);
  const closeDialog = useCallback(() => {
    runId.current++; // cancel any run
    busy.current = false;
    wakers.current.forEach((w) => w());
    setTurns((ts) => ts.map((t) => ({ ...t, stagesShown: t.trace.stages.length, wordsShown: answerWords(t.trace.answer).length, done: true })));
    setPhase((p) => (p === 'running' ? 'done' : p));
    setOpen(false);
    setMinimized(false);
  }, []);

  const skip = useCallback(() => {
    skipRef.current = true;
    wakers.current.forEach((w) => w());
  }, []);

  const sleep = (ms: number) =>
    new Promise<void>((res) => {
      if (skipRef.current || ms <= 0) return res();
      const done = () => {
        clearTimeout(t);
        wakers.current.delete(done);
        res();
      };
      const t = setTimeout(done, ms);
      wakers.current.add(done);
    });

  const patch = (id: number, p: Partial<Turn>) => setTurns((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));

  const submit = useCallback(async (query: string, preset?: Trace) => {
    if (busy.current) return;
    busy.current = true;
    const my = ++runId.current;
    skipRef.current = false;
    setPhase('running');
    setTab('chat');
    let trace: Trace;
    try {
      trace = preset ?? (await ask(query));
      trace.engine = 'extractive';
    } catch {
      busy.current = false;
      setPhase('idle');
      return;
    }
    if (my !== runId.current) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) skipRef.current = true;
    const id = nextId.current++;
    setActiveId(id);
    setTurns((ts) => [...ts, { id, query, trace, stagesShown: 0, wordsShown: 0, done: false }]);
    const alive = () => my === runId.current;

    const picked = trace.citations.map((c) => trace.retrieved.find((x) => x.id === c.chunkId)).filter(Boolean) as Trace['retrieved'];
    const llmP = !preset && llmOn.current && trace.grounded && picked.length
      ? fetch('/api/copilot', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: trace.intent === 'hire' ? 'hire' : undefined, query, chunks: picked.map((c) => ({ source: c.source, text: c.text })) }) })
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => (j && typeof j.answer === 'string' ? (j as { answer: string; model: string; inTokens: number; outTokens: number; ms: number }) : null))
          .catch(() => null)
      : null;
    const total = trace.stages.reduce((a, s) => a + s.ms, 0) || 1;
    const scale = Math.min(1, 2300 / total);
    for (let i = 1; i <= trace.stages.length; i++) {
      await sleep(Math.max(60, trace.stages[i - 1].ms * scale));
      if (!alive()) return;
      patch(id, { stagesShown: i });
    }
    if (llmP) {
      const r = await llmP;
      if (!alive()) return;
      if (r) {
        const used = new Set([...r.answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])));
        trace = {
          ...trace,
          engine: 'llm',
          llm: { model: r.model, inTokens: r.inTokens, outTokens: r.outTokens, ms: r.ms },
          answer: r.answer,
          answerTokens: r.answer.match(/\S+\s*/g) ?? [],
          citations: trace.citations.filter((c) => used.has(c.n)),
          ...verifyLlm(r.answer, trace),
          stages: trace.stages.map((s) => (s.id === 'generate' ? { ...s, agent: 'writer', detail: `${r.model} via Anthropic API · ${r.inTokens} in / ${r.outTokens} out tokens`, realMs: r.ms } : s)),
        };
        patch(id, { trace });
      }
    }
    const words = answerWords(trace.answer);
    const per = Math.min(30, 1100 / Math.max(1, words.length));
    for (let i = 1; i <= words.length; i++) {
      await sleep(per);
      if (!alive()) return;
      // batch updates when skipping to avoid thousands of renders
      if (skipRef.current) {
        patch(id, { wordsShown: words.length });
        break;
      }
      patch(id, { wordsShown: i });
    }
    if (!alive()) return;
    patch(id, { stagesShown: trace.stages.length, wordsShown: words.length, done: true });
    busy.current = false;
    setPhase('done');
  }, []);

  // global hotkey + open event
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open && minimized) setMinimized(false);
        else if (open) closeDialog();
        else openDialog();
      }
    };
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<{ query?: string; match?: MatchResult }>).detail;
      const q = d?.query;
      if (!open) openDialog();
      else setMinimized(false);
      if (d?.match) {
        // Recruiter analysis -> shown as a chat turn built from the real match result
        import('@/lib/recruiter/value')
          .then((m) => setTimeout(() => submit(q || 'how can Yash help with this role', m.matchToTrace(d.match!, q || 'how can Yash help with this role')), 50))
          .catch(() => undefined);
        return;
      }
      if (q && typeof q === 'string') setTimeout(() => submit(q), 50);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('copilot:open', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('copilot:open', onOpen);
    };
  }, [open, minimized, openDialog, closeDialog, submit]);

  const active = turns.find((t) => t.id === activeId) ?? null;
  const trace = active?.trace ?? null;
  const picked = trace?.retrieved.filter((r) => r.picked) ?? [];
  const tokIn = trace ? trace.queryTokens.length + picked.reduce((a, c) => a + c.tokens, 0) : 0;
  const tokOut = trace ? trace.answerTokens.length : 0;
  const stageN = active ? active.stagesShown : 0;
  const stageTotal = trace?.stages.length ?? 10;
  const bpPhase: Phase = !active ? 'idle' : active.done ? 'done' : 'running';

  return (
    <>
      <Launcher open={open && !minimized} onOpen={() => (open ? setMinimized(false) : openDialog())} />
      <WindowFrame
        open={open}
        titleId="copilot-title"
        title="Copilot"
        subtitle="Engineer's Manual"
        onClose={closeDialog}
        defaultSize={{ w: 1180, h: 660 }}
        minSize={{ w: 560, h: 420 }}
        maxFrac={{ w: 0.92, h: 0.84 }}
        storageKey="copilot"
        landscape
        minimized={minimized}
        onMinimizedChange={setMinimized}
        status={phase === 'running' ? 'answering…' : null}
        dockIndex={0}
        autoFocusSelector="input"
        footerHint={
          <>
            <span>YASHJOSHI(1) · retrieval over résumé &amp; case studies</span>
            <span>Esc close · drag title to move · double-click to maximize</span>
          </>
        }
      >
        {(ctx) => {
          const wide = !ctx.mobile && ctx.width >= 900;
          return (
            <>
              {!wide && (
                <div className="flex border-b border-white/10 font-mono text-[12px]" role="tablist" aria-label="View">
                  {(['chat', 'blueprint'] as const).map((t) => (
                    <button
                      key={t}
                      role="tab"
                      aria-selected={tab === t}
                      onClick={() => setTab(t)}
                      className={`min-h-[44px] flex-1 capitalize ${tab === t ? 'border-b-2 border-[#d6ff3f] text-[#ecebe4]' : 'text-[#a4a4aa]'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex min-h-0 flex-1">
                <div className={`${wide || tab === 'chat' ? 'flex' : 'hidden'} min-h-0 flex-col ${wide ? 'w-[42%] border-r border-white/10' : 'w-full'}`}>
                  <ChatPane
                    turns={turns}
                    activeId={activeId}
                    running={phase === 'running'}
                    inputRef={inputRef}
                    onSubmit={submit}
                    onSkip={skip}
                    onShowTrace={(id) => {
                      setActiveId(id);
                      setTab('blueprint');
                    }}
                  />
                </div>
                <div className={`${wide || tab === 'blueprint' ? 'flex' : 'hidden'} min-h-0 flex-col ${wide ? 'w-[58%]' : 'w-full'}`}>
                  {wide ? (
                    <>
                      <div className="border-b border-white/10 px-4 py-2 font-mono text-[11px]">
                        <div className="mb-1.5 uppercase tracking-wider text-[#a4a4aa]">
                          BLUEPRINT <span className="text-[#d6ff3f]">·</span> live trace
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          <Metric k="tok in" v={trace ? String(tokIn) : '—'} />
                          <Metric k="tok out" v={trace ? String(tokOut) : '—'} />
                          <Metric k="chunks" v={trace ? String(trace.chunksTotal) : '—'} />
                          <Metric k="top-k" v={trace ? String(trace.retrieved.length) : '—'} />
                          <Metric k="grounded" v={trace ? (trace.grounded ? 'yes' : 'no') : '—'} />
                          <Metric k="total" v={trace ? `${trace.totalMs.toFixed(0)}ms` : '—'} />
                          <Metric k="stage" v={`${stageN}/${stageTotal}`} />
                        </div>
                      </div>
                      <div className="min-h-0 flex-1 overflow-auto">
                        <Blueprint trace={trace} phase={bpPhase} />
                        <Inspector trace={trace} llm={llm} />
                      </div>
                    </>
                  ) : (
                    <div className="min-h-0 flex-1 overflow-y-auto">
                      <MobileManual trace={trace} stagesShown={stageN} running={phase === 'running'} />
                      <Inspector trace={trace} llm={llm} />
                      <section className="border-t border-white/10 py-3 font-mono text-[12px]" aria-label="Full blueprint diagram">
                        <h3 className="px-4 pb-2 text-[10px] font-normal uppercase tracking-widest text-[#a4a4aa]">Full blueprint diagram · swipe sideways →</h3>
                        <div className="overflow-x-auto overscroll-x-contain px-4 pb-3 [scrollbar-width:thin]" tabIndex={0} aria-label="Scrollable blueprint diagram">
                          <div className="pointer-events-none min-w-[1000px]">
                            <Blueprint trace={trace} phase={bpPhase} />
                          </div>
                        </div>
                      </section>
                    </div>
                  )}
                </div>
              </div>
            </>
          );
        }}
      </WindowFrame>
    </>
  );
}
