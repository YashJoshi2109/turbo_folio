'use client';

import { useRef, useState, KeyboardEvent } from 'react';
import { traceRoles, traceSteps, roleColor, stepBackground, type TraceStep } from '@/lib/trace';

const statusText = (s: TraceStep) =>
  s.status === 'error-fixed' ? 'error, then fixed' : s.status === 'partial' ? 'partial result' : 'ok';

export default function TraceStrip({ compact = false, initial = 2 }: { compact?: boolean; initial?: number }) {
  const [active, setActive] = useState(initial);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const s = traceSteps[active];

  const move = (e: KeyboardEvent, i: number) => {
    let n = i;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = Math.min(traceSteps.length - 1, i + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = Math.max(0, i - 1);
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = traceSteps.length - 1;
    else return;
    e.preventDefault();
    setActive(n);
    refs.current[n]?.focus();
  };

  return (
    <div>
      <div
        role="group"
        aria-label="Recorded build steps. Use left and right arrow keys to read each step."
        className={`no-scrollbar flex overflow-x-auto ${compact ? 'h-24' : 'h-40'}`}
      >
        {traceSteps.map((st, i) => (
          <button
            key={st.n}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            tabIndex={i === active ? 0 : -1}
            aria-pressed={i === active}
            aria-label={`Step ${st.n}, ${st.roles.join(' and ')}, ${statusText(st)}: ${st.action}`}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            onKeyDown={(e) => move(e, i)}
            className={`group relative flex h-full flex-1 flex-col items-stretch justify-end px-[2px] ${
              compact ? 'min-w-[24px]' : 'min-w-[44px]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`relative block w-full flex-1 rounded-sm transition-opacity ${
                i === active ? 'opacity-100 ring-2 ring-paper' : 'opacity-60 group-hover:opacity-100'
              } ${st.status === 'partial' ? 'border-t-4 border-dashed border-ink/60' : ''}`}
              style={{ background: stepBackground(st) }}
            >
              {st.error && (
                <span className="absolute left-0 right-0 top-1 text-center font-mono text-xs font-bold text-ink">&times;</span>
              )}
              {st.error && st.fix && (
                <span className="absolute bottom-1 left-0 right-0 text-center font-mono text-xs font-bold text-ink">&#10003;</span>
              )}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 min-h-[88px] rounded-lg border border-line p-3 text-sm" aria-live="polite">
        <p className="font-mono text-[11px] uppercase tracking-widest" style={{ color: roleColor(s.roles[0]) }}>
          Step {s.n} &middot; {s.roles.join(' + ')} &middot; {statusText(s)}
        </p>
        <p className="mt-1.5 text-paper/90">{s.action}</p>
        {s.error && (
          <p className="mt-1 text-mute">
            Error: {s.error}. Fix: {s.fix}.
          </p>
        )}
        {s.result && <p className="mt-1 text-mute">{s.result}</p>}
        {!compact && (
          <a href={`#step-${s.n}`} className="mt-2 inline-flex min-h-[44px] items-center font-mono text-[11px] uppercase tracking-widest text-acid underline">
            Jump to step {s.n} in the list
          </a>
        )}
      </div>

      {!compact && (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-mute">
          {traceRoles.map((r) => (
            <li key={r.id} className="flex items-center gap-2">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-sm" style={{ background: r.color }} />
              {r.label}
            </li>
          ))}
          <li>&times; error</li>
          <li>&#10003; fixed on retry</li>
          <li>dashed top = partial</li>
        </ul>
      )}
    </div>
  );
}
