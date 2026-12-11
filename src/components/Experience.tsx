'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { SectionHead, Rich } from './Reveal';
import { experience } from '@/lib/content';
import Rail from './Rail';

type Role = (typeof experience)[number];
const N = experience.length;
const pad = (n: number) => String(n).padStart(2, '0');

function Panel({ r, i, split }: { r: Role; i: number; split: boolean }) {
  const half = Math.ceil(r.bullets.length / 2);
  const cols = split ? [r.bullets.slice(0, half), r.bullets.slice(half)] : [r.bullets];
  return (
    <div data-panel={i} className="relative flex h-full w-full flex-col justify-start overflow-hidden px-[6vw] pb-24 pt-[max(5.5rem,11vh)]">
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-[6vw] right-[2vw] select-none font-display text-[26vw] font-extrabold leading-none text-paper opacity-[0.05]"
      >
        {r.year}
      </span>
      <p className="kicker relative">
        {r.org} <span className="text-acid">·</span> {r.place}
      </p>
      <h3
        className="display relative mt-3 text-transparent"
        style={{ fontSize: 'clamp(2.5rem, min(8vw, 13vh), 8rem)', WebkitTextStroke: '1.5px #ecebe4' }}
      >
        {r.role}
      </h3>
      <p className="relative mt-3 font-mono text-sm uppercase tracking-widest text-acid">{r.period}</p>
      <p className="relative mt-5 max-w-3xl text-base text-mute">{r.intro}</p>
      <div className={`relative mt-6 grid gap-x-10 gap-y-3 ${split ? 'lg:grid-cols-2' : ''} max-w-6xl`}>
        {cols.map((c, ci) => (
          <ul key={ci} className="space-y-3 text-sm leading-relaxed text-paper/80">
            {c.map((b, bi) => (
              <li key={bi} className="flex gap-3">
                <span aria-hidden className="mt-2 h-px w-4 shrink-0 bg-acid" />
                <span><Rich text={b} /></span>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <ul className="relative mt-6 flex max-w-5xl flex-wrap gap-2">
        {r.stack.map((s) => (
          <li key={s} className="chip">{s}</li>
        ))}
      </ul>
    </div>
  );
}

export default function Experience() {
  const reduce = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const prog = reduce ? scrollYProgress : smooth;
  const x = useTransform(prog, [0, 1], ['0%', `${-((N - 1) / N) * 100}%`]);
  const barW = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    const idx = Math.min(N - 1, Math.max(0, Math.round(v * (N - 1))));
    setActive((p) => (p === idx ? p : idx));
  });

  useEffect(() => setActive(0), []);

  const goTo = (idx: number) => {
    const el = wrap.current;
    if (!el) return;
    const t = Math.min(N - 1, Math.max(0, idx));
    const top = el.getBoundingClientRect().top + window.scrollY;
    const range = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (range * t) / (N - 1), behavior: reduce ? 'auto' : 'smooth' });
  };

  const arrow = 'grid h-11 w-11 place-items-center rounded-full border border-paper/30 font-mono text-sm transition-colors hover:border-acid hover:text-acid disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-paper/30 disabled:hover:text-paper';

  return (
    <section id="experience" className="relative">
      <div className="section !pb-10 !pt-0">
        <SectionHead n="04" kicker="Experience" title="Build · Ship · Measure" />
      </div>

      {/* Desktop: pinned horizontal scroll */}
      <div ref={wrap} className="relative hidden md:block" style={{ height: `${N * 100}vh` }}>
        <div className="sticky top-0 h-screen overflow-hidden">
          <motion.div className="flex h-full" style={{ width: `${N * 100}%`, x }}>
            {experience.map((r, i) => (
              <div key={r.period} className="h-full" style={{ width: `${100 / N}%` }}>
                <Panel r={r} i={i} split={r.bullets.length > 3} />
              </div>
            ))}
          </motion.div>

          <div className="absolute inset-x-0 bottom-0 z-10 border-t border-line bg-ink/90 backdrop-blur">
            <div className="relative h-px w-full bg-line">
              <motion.div className="absolute inset-y-0 left-0 h-[2px] -translate-y-px bg-acid" style={{ width: barW }} />
            </div>
            <div className="mx-auto flex max-w-7xl items-center gap-6 px-[6vw] py-3">
              <p className="font-mono text-sm tabular-nums" aria-live="polite" aria-atomic="true">
                <span className="text-acid">{pad(active + 1)}</span> <span className="text-mute">/ {pad(N)}</span>
                <span className="sr-only"> {experience[active].role}, {experience[active].org}</span>
              </p>
              <ol className="flex flex-1 items-center gap-2" aria-label="Roles by year">
                {experience.map((r, i) => (
                  <li key={r.period}>
                    <button
                      type="button"
                      onClick={() => goTo(i)}
                      aria-current={i === active ? 'step' : undefined}
                      className={`min-h-[44px] rounded-full px-4 font-mono text-xs uppercase tracking-widest transition-colors ${
                        i === active ? 'bg-acid text-ink' : 'text-mute hover:text-paper'
                      }`}
                    >
                      {r.year}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="flex gap-2">
                <button type="button" aria-label="Previous role" disabled={active === 0} onClick={() => goTo(active - 1)} className={arrow}>←</button>
                <button type="button" aria-label="Next role" disabled={active === N - 1} onClick={() => goTo(active + 1)} className={arrow}>→</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile: swipeable card rail */}
      <div className="px-5 pb-12 md:hidden">
        <Rail
          label="Roles, swipe sideways"
          chips={experience.map((r) => r.year)}
          items={experience.map((r, i) => (
            <article key={r.period} data-panel={i} className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-panel p-5">
              <span aria-hidden className="pointer-events-none absolute -bottom-3 right-2 font-display text-8xl font-extrabold text-paper opacity-[0.05]">{r.year}</span>
              <p className="kicker">{r.org} · {r.place}</p>
              <h3 className="display mt-2 text-[2rem] text-transparent" style={{ WebkitTextStroke: '1.2px #ecebe4' }}>{r.role}</h3>
              <p className="mt-2 font-mono text-xs uppercase tracking-widest text-acid">{r.period}</p>
              <p className="mt-3 text-sm text-mute">{r.intro}</p>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-paper/80">
                {r.bullets.map((b, bi) => (
                  <li key={bi} className="flex gap-3">
                    <span aria-hidden className="mt-2 h-px w-4 shrink-0 bg-acid" />
                    <span><Rich text={b} /></span>
                  </li>
                ))}
              </ul>
              <ul className="mt-auto flex flex-wrap gap-2 pt-5">
                {r.stack.map((s) => (<li key={s} className="chip">{s}</li>))}
              </ul>
            </article>
          ))}
        />
      </div>
    </section>
  );
}
