'use client';

import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { Trace } from '@/lib/copilot/types';

export type Turn = {
  id: number;
  query: string;
  trace: Trace;
  stagesShown: number;
  wordsShown: number;
  done: boolean;
};

export const SUGGESTIONS = ['why should we hire him', 'who is yash joshi', 'what has he built with LLM agents', 'what results has he delivered', 'tell me about quanttrade-ai', 'how does he evaluate agents'];

/** Split answer into streamable word chunks (keeps trailing whitespace). */
export function answerWords(answer: string): string[] {
  return answer.match(/\S+\s*/g) ?? [];
}

function inline(text: string, trace: Trace, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\[\d+\])/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  const plain = (s: string) => s.replace(/\*\*/g, '');
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(plain(text.slice(last, m.index)));
    const tok = m[0];
    const k = `${keyBase}-${i++}`;
    if (tok.startsWith('**')) {
      out.push(
        <strong key={k} className="font-semibold text-[#ecebe4]">
          {tok.slice(2, -2)}
        </strong>
      );
    } else {
      const n = Number(tok.slice(1, -1));
      const c = trace.citations.find((x) => x.n === n);
      const chip = 'mx-0.5 inline-block rounded-sm border border-[#26262a] px-1 align-baseline text-[10px] leading-4 text-[#d6ff3f]';
      out.push(
        c?.href ? (
          <a key={k} href={c.href} title={c.source} className={`${chip} hover:border-[#d6ff3f] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#d6ff3f]`}>
            {n}
          </a>
        ) : (
          <span key={k} title={c?.source} className={chip}>
            {n}
          </span>
        )
      );
    }
    last = m.index + tok.length;
  }
  if (last < text.length) out.push(plain(text.slice(last)));
  return out;
}

function Markdown({ text, trace }: { text: string; trace: Trace }) {
  const lines = text.split('\n');
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (!bullets.length) return;
    const items = bullets;
    bullets = [];
    blocks.push(
      <ul key={key} className="my-1 space-y-0.5">
        {items.map((b, j) => (
          <li key={j} className="flex gap-2">
            <span className="text-[#8d8d93]" aria-hidden="true">-</span>
            <span>{inline(b, trace, `${key}-${j}`)}</span>
          </li>
        ))}
      </ul>
    );
  };
  lines.forEach((ln, idx) => {
    const b = /^\s*[-*]\s+(.*)$/.exec(ln);
    if (b) {
      bullets.push(b[1]);
      return;
    }
    flush(`ul${idx}`);
    if (ln.trim()) blocks.push(<p key={`p${idx}`} className="my-1">{inline(ln, trace, `p${idx}`)}</p>);
  });
  flush('ulend');
  return <>{blocks}</>;
}

type Props = {
  turns: Turn[];
  activeId: number | null;
  running: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  onSubmit: (q: string) => void;
  onSkip: () => void;
  onShowTrace: (id: number) => void;
};

export default function ChatPane({ turns, activeId, running, inputRef, onSubmit, onSkip, onShowTrace }: Props) {
  const [value, setValue] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const histIdx = useRef(-1);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [turns]);

  const submit = (q: string) => {
    const t = q.trim();
    if (!t) return;
    histIdx.current = -1;
    setValue('');
    onSubmit(t);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (running) onSkip();
      else submit(value);
    } else if (e.key === 'ArrowUp') {
      const hist = turns.map((t) => t.query);
      if (!hist.length) return;
      e.preventDefault();
      histIdx.current = Math.min(histIdx.current + 1, hist.length - 1);
      setValue(hist[hist.length - 1 - histIdx.current]);
    } else if (e.key === 'ArrowDown' && histIdx.current >= 0) {
      e.preventDefault();
      histIdx.current -= 1;
      setValue(histIdx.current < 0 ? '' : turns[turns.length - 1 - histIdx.current].query);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col font-mono text-[13px] leading-relaxed text-[#ecebe4]">
      <div
        className="min-h-0 flex-1 overflow-y-auto px-4 py-4"
        role="log"
        aria-live="polite"
        aria-label="Copilot transcript"
        onClick={() => running && onSkip()}
      >
        <p className="text-[#8d8d93]">
          Engineer&apos;s Manual. Ask about Yash&apos;s work, or pick a command below.
        </p>
        <p className="mb-4 mt-1 text-[11px] text-[#8d8d93]">
          Answers come from retrieval over Yash&apos;s résumé &amp; case studies — no external LLM, nothing invented.
        </p>
        {turns.map((t) => {
          const words = answerWords(t.trace.answer);
          const shown = words.slice(0, t.wordsShown).join('');
          const stages = t.trace.stages;
          return (
            <section key={t.id} className="mb-5" aria-label={`Query: ${t.query}`}>
              <p className="break-words">
                <span className="text-[#d6ff3f]">$</span> <span>{t.query}</span>
              </p>
              {t.stagesShown > 0 && (
                <ol className="mt-1.5 space-y-0.5 border-l border-[#26262a] pl-3 text-[11px] text-[#8d8d93]">
                  {stages.slice(0, t.stagesShown).map((s, i) => (
                    <li key={s.id} className="flex flex-wrap gap-x-2">
                      <span className="tabular-nums">[{String(i + 1).padStart(2, '0')}/{stages.length}]</span>
                      <span className="text-[#d6ff3f]">{s.agent}</span>
                      <span className="text-[#ecebe4]">{s.label}</span>
                      <span className="min-w-0 break-words">{s.detail}</span>
                      <span className="ml-auto tabular-nums">{s.ms.toFixed(0)}ms</span>
                    </li>
                  ))}
                </ol>
              )}
              {t.wordsShown > 0 && (
                <div className="mt-2 break-words">
                  <Markdown text={shown} trace={t.trace} />
                </div>
              )}
              {t.done && (
                <div className="mt-2 space-y-2">
                  {t.trace.citations.length > 0 && (
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#8d8d93]">
                      {t.trace.citations.map((c) => (
                        <li key={c.n}>
                          <span className="text-[#d6ff3f]">[{c.n}]</span>{' '}
                          {c.href ? (
                            <a href={c.href} className="underline decoration-[#26262a] underline-offset-2 hover:text-[#ecebe4]">
                              {c.source}
                            </a>
                          ) : (
                            c.source
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {t.trace.followups.map((f) => (
                      <button
                        key={f}
                        type="button"
                        disabled={running}
                        onClick={() => submit(f)}
                        className="min-h-[32px] rounded-sm border border-[#26262a] px-2 text-[11px] text-[#ecebe4] hover:border-[#d6ff3f] disabled:opacity-40"
                      >
                        {f}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onShowTrace(t.id)}
                      aria-pressed={activeId === t.id}
                      className={`ml-auto min-h-[32px] px-2 text-[11px] underline underline-offset-2 ${activeId === t.id ? 'text-[#d6ff3f]' : 'text-[#8d8d93] hover:text-[#ecebe4]'}`}
                    >
                      {activeId === t.id ? 'tracing' : 'show trace'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
        {running && <p className="text-[11px] text-[#8d8d93]">press Enter or click to skip</p>}
        <div ref={endRef} />
      </div>

      <div className="border-t border-[#26262a] px-4 pb-3 pt-2">
        <div className="-mx-4 mb-3 flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Suggested commands">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              disabled={running}
              onClick={() => submit(s)}
              className="min-h-[44px] shrink-0 snap-start whitespace-nowrap rounded-sm border border-[#26262a] bg-[#0b0b0c] px-4 text-[14px] text-[#ecebe4]/85 hover:border-[#d6ff3f] hover:text-[#ecebe4] disabled:opacity-40"
            >
              {s}
            </button>
          ))}
        </div>
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-[#d6ff3f]" aria-hidden="true">visitor@yashjoshi.dev:~$</span>
          <span className="sr-only">Ask the copilot</span>
          <span className="flex min-h-[60px] items-center gap-3 border border-[#3a3a40] bg-[#0b0b0c] px-4 focus-within:border-[#d6ff3f] focus-within:shadow-[0_0_0_1px_#d6ff3f]">
            <input
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onKey}
              autoComplete="off"
              spellCheck={false}
              maxLength={300}
              enterKeyHint="send"
              placeholder={running ? '' : 'Ask about Yash…'}
              className="min-h-[56px] min-w-0 flex-1 border-0 bg-transparent p-0 font-mono text-[16px] text-[#ecebe4] caret-[#d6ff3f] outline-none focus:!outline-none focus-visible:!outline-none placeholder:text-[#8d8d93]/70 md:text-[17px]"
            />
            <button
              type="button"
              disabled={running || !value.trim()}
              onClick={() => submit(value)}
              className="shrink-0 border border-[#d6ff3f] bg-[#d6ff3f] px-4 py-2.5 text-[12px] font-bold uppercase tracking-widest text-[#0b0b0c] disabled:border-[#26262a] disabled:bg-transparent disabled:text-[#8d8d93]"
            >
              Run ↵
            </button>
          </span>
        </label>
      </div>
    </div>
  );
}

