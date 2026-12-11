'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { SectionHead } from './Reveal';
import Rail from './Rail';
import Cover from './Cover';
import { projects, moreWork } from '@/lib/projects';

const N = projects.length;
const pad = (n: number) => String(n).padStart(2, '0');
const spring = { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 } as const;

export default function Projects() {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [small, setSmall] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const f = () => setSmall(mq.matches);
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);

  const sec = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    const el = sec.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting && e.intersectionRatio > 0.35), { threshold: [0, 0.35, 0.6] });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Auto-advance whenever the section is on screen; pauses on hover, focus, touch or keys.
  useEffect(() => {
    if (reduce || !visible || hold) return;
    const t = window.setInterval(() => setActive((a) => (a + 1) % N), 4200);
    return () => window.clearInterval(t);
  }, [reduce, visible, hold]);

  const showcase = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const ry = useSpring(mx, { stiffness: 120, damping: 18 });
  const rx = useSpring(my, { stiffness: 120, damping: 18 });
  const onMove = (e: React.PointerEvent) => {
    if (reduce || e.pointerType === 'touch') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.left) / r.width - 0.5) * 16);
    my.set(-((e.clientY - r.top) / r.height - 0.5) * 10);
  };
  const onLeave = () => { mx.set(0); my.set(0); };

  // Mouse wheel / trackpad over the showcase moves the cards; at the first/last card the page scrolls on.
  const wheelState = useRef({ acc: 0, lock: 0 });
  const activeRef = useRef(0);
  activeRef.current = active;
  useEffect(() => {
    const el = showcase.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const a = activeRef.current;
      if ((d < 0 && a === 0) || (d > 0 && a === N - 1)) return; // let the page scroll past the ends
      e.preventDefault();
      const w = wheelState.current;
      const now = performance.now();
      if (now < w.lock) return;
      w.acc += d;
      if (Math.abs(w.acc) > 70) {
        setActive((cur) => Math.max(0, Math.min(N - 1, cur + (w.acc > 0 ? 1 : -1))));
        w.acc = 0;
        w.lock = now + 520;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const go = (i: number) => setActive(((i % N) + N) % N);
  const p = projects[active];

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); go(active + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); go(active - 1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(N - 1); }
  };

  const onDown = (e: React.PointerEvent) => { start.current = { x: e.clientX, y: e.clientY }; dragged.current = false; };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(e.clientY - s.y)) {
      dragged.current = true;
      go(active + (dx < 0 ? 1 : -1));
    }
  };

  const tilt = small ? 28 : 55;

  const pose = (d: number) => {
    if (d === 0) return { x: 0, y: 0, z: 80, rotateX: 0, rotateZ: 0, scale: 1, opacity: 1 };
    const side = d > 0 ? 1 : -1;
    const a = Math.min(Math.abs(d), 4);
    return {
      x: side * a * (small ? 18 : 46),
      y: (small ? 26 : 70) + a * (small ? 12 : 30),
      z: -a * 70,
      rotateX: tilt,
      rotateZ: reduce ? 0 : small ? -8 : -20,
      scale: 0.88 - a * 0.03,
      opacity: Math.max(0.15, 0.75 - a * 0.18),
    };
  };

  const arrow = 'grid h-11 w-11 place-items-center rounded-full border border-paper/30 font-mono text-sm transition-colors hover:border-acid hover:text-acid';

  return (
    <section id="work" ref={sec} className="section !pt-0" onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocusCapture={() => setHold(true)} onBlurCapture={() => setHold(false)}>
      <SectionHead n="05" kicker="Selected work" title="Things I shipped" />

      {/* Small screens: swipeable card rail */}
      <Rail
        className="lg:hidden"
        label="Selected projects, swipe sideways"
        autoMs={5200}
        chips={projects.map((pr) => pr.title)}
        items={projects.map((pr, i) => (
          <article key={pr.slug} data-panel={i} className="flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-panel">
            <Cover project={pr} className="rounded-none border-0" />
            <div className="flex flex-1 flex-col p-5">
              <p className="kicker">{pr.kicker}</p>
              <h3 className="display mt-2 text-[1.7rem] text-paper [overflow-wrap:normal] [word-break:normal]">{pr.title}</h3>
              <p className="mt-2 text-sm text-paper/80">{pr.tagline}</p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-acid">{pr.status}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {pr.stack.slice(0, 5).map((s) => (<li key={s} className="chip">{s}</li>))}
              </ul>
              <div className="mt-auto flex flex-wrap gap-2 pt-5">
                <Link href={`/projects/${pr.slug}`} className="btn btn-primary min-h-[44px]">Case study →</Link>
                {pr.demo && <a href={pr.demo} target="_blank" rel="noopener noreferrer" className="btn min-h-[44px]">Live ↗</a>}
              </div>
            </div>
          </article>
        ))}
      />

      <div
        ref={showcase}
        data-active-project={p.slug}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label="Selected projects. Use left and right arrow keys to change project."
        onKeyDown={onKey}
        className="relative hidden min-h-[560px] gap-8 lg:min-h-[600px] overflow-hidden rounded-3xl border border-line bg-panel p-6 grid-cols-[minmax(0,1fr)] md:p-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_9rem]"
      >
        <div aria-live="polite" className="sr-only">Project {active + 1} of {N}: {p.title}</div>

        {/* Info */}
        <div className="order-2 flex flex-col lg:order-1">
          <p className="kicker flex items-center justify-between gap-3">
            <span>{p.kicker}</span>
            <span className="tabular-nums"><span className="text-acid">{pad(active + 1)}</span> / {pad(N)}</span>
          </p>
          <motion.h3
            key={p.slug}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="display mt-4 text-paper [overflow-wrap:normal] [word-break:normal]"
            style={{ fontSize: 'clamp(1.9rem, 3.4vw, 3.4rem)' }}
          >
            {p.title}
          </motion.h3>
          <p className="mt-4 max-w-md text-base text-paper/80">{p.tagline}</p>

          <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
            {[['Focus', p.focus], ['Role', p.role], ['Status', p.status]].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[4.5rem_1fr] gap-3">
                <dt className="kicker pt-0.5">{k}</dt>
                <dd className="text-paper/80">{v}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[4.5rem_1fr] gap-3">
              <dt className="kicker pt-1">Stack</dt>
              <dd className="flex flex-wrap gap-1.5">
                {p.stack.slice(0, 6).map((s) => (<span key={s} className="chip">{s}</span>))}
              </dd>
            </div>
          </dl>

          <div className="mt-auto flex flex-wrap items-center gap-3 pt-8">
            <Link href={`/projects/${p.slug}`} className="btn btn-primary min-h-[44px]">Case study →</Link>
            {p.demo && <a href={p.demo} target="_blank" rel="noopener noreferrer" className="btn min-h-[44px]">Live ↗</a>}
            {p.github && <a href={p.github} target="_blank" rel="noopener noreferrer" className="btn min-h-[44px]">Code ↗</a>}
          </div>
        </div>

        {/* 3D stack */}
        <div className="order-1 flex flex-col lg:order-2">
          <div
            className="relative flex-1 touch-pan-y select-none"
            style={{ perspective: small ? 900 : 1600, minHeight: small ? 260 : 420 }}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerLeave={onLeave}
            onPointerUp={onUp}
            onPointerCancel={() => (start.current = null)}
            onClickCapture={(e) => { if (dragged.current) { e.preventDefault(); e.stopPropagation(); dragged.current = false; } }}
          >
            <div className="absolute inset-0 flex items-start justify-center pt-2 lg:items-center lg:pt-0" style={{ transformStyle: 'preserve-3d' }}>
              <motion.div className="relative w-[88%] max-w-[560px]" style={{ transformStyle: 'preserve-3d', rotateX: rx, rotateY: ry }}>
                <div className="invisible" aria-hidden><Cover project={projects[0]} /></div>
                {projects.map((pr, i) => {
                  const d = i - active;
                  const on = d === 0;
                  return (
                    <motion.div
                      key={pr.slug}
                      className="absolute inset-0"
                      style={{ transformStyle: 'preserve-3d', zIndex: 10 - Math.abs(d), pointerEvents: Math.abs(d) > 3 ? 'none' : 'auto' }}
                      initial={false}
                      animate={pose(d)}
                      transition={reduce ? { duration: 0 } : spring}
                    >
                      <div aria-hidden={!on || undefined} className={on ? 'shadow-2xl shadow-black/60' : ''}>
                        <Cover project={pr} className={on ? '' : 'brightness-75'} />
                      </div>
                      {!on && (
                        <button
                          type="button"
                          tabIndex={-1}
                          aria-label={`Show ${pr.title}`}
                          onClick={() => go(i)}
                          className="absolute inset-0 rounded-lg"
                        />
                      )}
                      {on && (
                        <Link
                          href={`/projects/${pr.slug}`}
                          className="absolute -top-3 right-3 inline-flex min-h-[44px] items-center rounded-full bg-acid px-4 font-mono text-[11px] uppercase tracking-widest text-ink shadow-lg"
                          style={{ transform: 'translateZ(40px)' }}
                        >
                          Case study ↗
                        </Link>
                      )}
                    </motion.div>
                  );
                })}
              </motion.div>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <div className="flex gap-2">
              <button type="button" aria-label="Previous project" onClick={() => go(active - 1)} className={arrow}>←</button>
              <button type="button" aria-label="Next project" onClick={() => go(active + 1)} className={arrow}>→</button>
            </div>
            <p className="kicker text-right">Drag or use arrow keys</p>
          </div>
        </div>

        {/* Index */}
        <nav aria-label="Project index" className="order-3">
          <p className="kicker mb-3 hidden lg:block">Index</p>
          <ul className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 lg:mx-0 lg:block lg:space-y-1 lg:overflow-visible lg:px-0">
            {projects.map((pr, i) => (
              <li key={pr.slug} className="shrink-0">
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-current={i === active ? 'true' : undefined}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-full border px-4 text-left font-mono text-xs uppercase tracking-wider transition-colors lg:rounded-none lg:border-0 lg:px-0 ${
                    i === active ? 'border-acid text-paper' : 'border-line text-mute hover:text-paper'
                  }`}
                >
                  <span aria-hidden className={`hidden h-px transition-all lg:block ${i === active ? 'w-6 bg-acid' : 'w-3 bg-line'}`} />
                  <span className="tabular-nums text-acid">{pad(i + 1)}</span>
                  <span className="whitespace-nowrap lg:whitespace-normal">{pr.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      {/* More work */}
      <div className="mt-12">
        <p className="kicker mb-4">More work</p>
        <ul className="divide-y divide-line border-y border-line">
          {moreWork.map((w) => (
            <li key={w.title}>
              <a
                href={w.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex min-h-[44px] items-center justify-between gap-4 py-3 transition-colors hover:text-acid"
              >
                <span className="font-display text-lg font-bold uppercase">{w.title}</span>
                <span className="flex items-center gap-3 font-mono text-xs uppercase tracking-wider text-mute">
                  <span className="hidden sm:inline">{w.note}</span>
                  <span aria-hidden className="transition-transform group-hover:translate-x-1">↗</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
