'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Swipeable card rail for small screens: scroll-snap, counter, arrows, tappable labels and a
 * progress bar. Optional auto-advance runs only while the rail is on screen and not being touched.
 */
export default function Rail({
  label,
  items,
  chips,
  autoMs,
  className = '',
}: {
  label: string;
  items: ReactNode[];
  chips: string[];
  autoMs?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [visible, setVisible] = useState(false);
  const [touching, setTouching] = useState(false);
  const n = items.length;

  const goTo = useCallback(
    (i: number) => {
      const el = box.current?.children[Math.max(0, Math.min(n - 1, i))] as HTMLElement | undefined;
      if (el && box.current) box.current.scrollTo({ left: el.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
    },
    [n, reduce],
  );

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const kids = Array.from(el.children) as HTMLElement[];
        let best = 0;
        let d = Infinity;
        kids.forEach((k, i) => {
          const dist = Math.abs(k.offsetLeft - 16 - el.scrollLeft);
          if (dist < d) { d = dist; best = i; }
        });
        setActive(best);
      });
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => { el.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio > 0.4), { threshold: [0, 0.4, 0.7] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    // keep the active label chip in view
    const c = strip.current?.children[active] as HTMLElement | undefined;
    if (c && strip.current) strip.current.scrollTo({ left: c.offsetLeft - 16, behavior: 'smooth' });
  }, [active]);

  useEffect(() => {
    if (!autoMs || reduce || !visible || touching) return;
    const t = window.setInterval(() => goTo(active + 1 >= n ? 0 : active + 1), autoMs);
    return () => window.clearInterval(t);
  }, [autoMs, reduce, visible, touching, active, n, goTo]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const arrow = 'grid h-11 w-11 place-items-center rounded-full border border-paper/30 font-mono text-sm transition-colors active:border-acid active:text-acid disabled:opacity-30';

  return (
    <div ref={wrapRef} className={className} role="group" aria-roledescription="carousel" aria-label={label}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="font-mono text-sm tabular-nums" aria-live="polite">
          <span className="text-acid">{pad(active + 1)}</span> <span className="text-mute">/ {pad(n)}</span>
          <span className="ml-3 text-[11px] uppercase tracking-widest text-mute">swipe →</span>
        </p>
        <div className="flex gap-2">
          <button type="button" aria-label="Previous" onClick={() => goTo(active - 1)} disabled={active === 0} className={arrow}>←</button>
          <button type="button" aria-label="Next" onClick={() => goTo(active + 1)} disabled={active === n - 1} className={arrow}>→</button>
        </div>
      </div>

      <div
        ref={box}
        tabIndex={0}
        onTouchStart={() => setTouching(true)}
        onTouchEnd={() => setTimeout(() => setTouching(false), 4000)}
        onFocus={() => setTouching(true)}
        onBlur={() => setTouching(false)}
        className="-mx-5 flex snap-x snap-mandatory items-stretch gap-3 overflow-x-auto overscroll-x-contain px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((it, i) => (
          <div key={i} className="flex w-[86%] shrink-0 snap-start sm:w-[60%]" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`}>
            {it}
          </div>
        ))}
        <div aria-hidden className="w-2 shrink-0" />
      </div>

      <div className="mt-2 h-px w-full bg-line" aria-hidden>
        <div className="h-[2px] -translate-y-px bg-acid transition-[width] duration-300" style={{ width: `${((active + 1) / n) * 100}%` }} />
      </div>

      <ul ref={strip} className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label={`${label} index`}>
        {chips.map((c, i) => (
          <li key={c} className="shrink-0">
            <button
              type="button"
              onClick={() => goTo(i)}
              aria-current={i === active ? 'true' : undefined}
              className={`min-h-[44px] whitespace-nowrap rounded-full border px-4 font-mono text-xs uppercase tracking-wider transition-colors ${i === active ? 'border-acid bg-acid text-ink' : 'border-line text-mute'}`}
            >
              {c}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
