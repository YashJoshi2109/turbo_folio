'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const NODES = ['Trace', 'Classify', 'Fixed test set', 'Gate'];

export default function LoopDiagram() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = !reduce && !paused;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setActive((a) => (a + 1) % 4), 1400);
    return () => clearInterval(t);
  }, [running]);

  const node = (i: number) => (
    <div
      className={`flex min-h-[56px] items-center justify-center rounded-lg border px-2 py-3 text-center font-mono text-[11px] uppercase tracking-wider transition-colors duration-500 ${
        running && active === i ? 'border-acid bg-acid text-ink' : 'border-line text-paper'
      }`}
    >
      <span className="mr-1.5 opacity-60">{i + 1}</span>
      {NODES[i]}
    </div>
  );
  const arrow = (glyph: string, from: number) => (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center font-mono text-lg transition-colors duration-500 ${
        running && active === from ? 'text-acid' : 'text-mute'
      }`}
    >
      {glyph}
    </div>
  );

  return (
    <figure>
      <div className="grid grid-cols-[1fr_28px_1fr] grid-rows-[auto_28px_auto] gap-1" role="img" aria-label="Loop diagram: Trace, then Classify, then Fixed test set, then Gate, and back to Trace.">
        {node(0)}
        {arrow('→', 0)}
        {node(1)}
        {arrow('↑', 3)}
        <div />
        {arrow('↓', 1)}
        {node(3)}
        {arrow('←', 2)}
        {node(2)}
      </div>
      {!reduce && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="mt-3 inline-flex min-h-[44px] items-center font-mono text-[11px] uppercase tracking-widest text-mute underline hover:text-acid"
        >
          {paused ? 'Play animation' : 'Pause animation'}
        </button>
      )}
    </figure>
  );
}
