'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Build tour: on a first visit (or on "Watch it get built") the page auto-scrolls section by
 * section while role-labelled agent cursors fly in and "build" each block, with a live event log.
 * Cursors, event text and counts are a visualization; the real agent steps are on /build-trace.
 * Any wheel / touch / key input, or Skip, ends it at once and reveals everything.
 */

const SEEN_KEY = 'yj:build-tour:v2';
const CANCEL = Symbol('cancel');

const ROLES = {
  orchestrator: { label: 'orchestrator', verbs: ['delegate', 'plan', 'merge', 'route'], color: '#d6ff3f' },
  researcher: { label: 'researcher', verbs: ['retrieve', 'read_docs', 'cite', 'summarise'], color: '#38bdf8' },
  builder: { label: 'builder', verbs: ['write', 'scaffold', 'wire', 'compile'], color: '#a78bfa' },
  designer: { label: 'layout-stylist', verbs: ['style', 'align', 'set_tokens', 'space'], color: '#f472b6' },
  reviewer: { label: 'a11y-reviewer', verbs: ['review', 'check_contrast', 'label', 'focus_order'], color: '#fbbf24' },
  tester: { label: 'test-runner', verbs: ['test', 'snapshot', 'assert', 'resize_check'], color: '#34d399' },
  evaluator: { label: 'evaluator', verbs: ['eval', 'score', 'compare', 'gate'], color: '#fb923c' },
  copywriter: { label: 'copy-editor', verbs: ['edit_copy', 'trim', 'fact_check', 'tone'], color: '#f9a8d4' },
  motion: { label: 'motion-director', verbs: ['animate', 'ease', 'stagger', 'time'], color: '#22d3ee' },
  perf: { label: 'perf-profiler', verbs: ['profile', 'lazy_load', 'measure_lcp', 'split'], color: '#facc15' },
  security: { label: 'red-team', verbs: ['probe', 'sanitise', 'rate_limit', 'audit'], color: '#f87171' },
  datavis: { label: 'data-viz', verbs: ['plot', 'bind_data', 'scale', 'annotate'], color: '#2dd4bf' },
} as const;
type RoleId = keyof typeof ROLES;

type Step = { id: string; title: string; roles: RoleId[]; max?: number };

const PLAN: Step[] = [
  { id: 'home', title: 'Hero', roles: ['orchestrator', 'designer', 'builder', 'motion', 'copywriter', 'tester', 'perf', 'datavis'] },
  { id: 'about', title: 'About', roles: ['researcher', 'copywriter', 'builder', 'designer', 'reviewer', 'orchestrator', 'motion'] },
  { id: 'career', title: 'Career in numbers', roles: ['datavis', 'copywriter', 'evaluator', 'builder', 'designer', 'reviewer', 'tester', 'motion'] },
  { id: 'capabilities', title: 'What I do', roles: ['builder', 'designer', 'copywriter', 'orchestrator', 'evaluator', 'reviewer', 'motion', 'researcher', 'perf'] },
  { id: 'approach', title: 'How I work', roles: ['copywriter', 'builder', 'designer', 'reviewer', 'researcher', 'motion', 'orchestrator'] },
  { id: 'experience', title: 'Experience', roles: ['builder', 'motion', 'orchestrator', 'copywriter', 'reviewer', 'designer', 'perf', 'researcher', 'tester'] },
  { id: 'work', title: 'Projects', roles: ['builder', 'datavis', 'designer', 'motion', 'reviewer', 'tester', 'evaluator', 'researcher', 'copywriter', 'perf', 'orchestrator', 'security'] },
  { id: 'lab', title: 'Lab', roles: ['evaluator', 'datavis', 'builder', 'tester', 'security', 'orchestrator', 'designer', 'perf', 'researcher'] },
  { id: 'research', title: 'Research', roles: ['builder', 'researcher', 'copywriter', 'reviewer', 'perf', 'designer'] },
  { id: 'skills', title: 'Skills', roles: ['designer', 'builder', 'copywriter', 'reviewer', 'tester', 'perf', 'datavis', 'researcher', 'motion'] },
  { id: 'contact', title: 'Contact', roles: ['builder', 'security', 'reviewer', 'tester', 'orchestrator', 'designer', 'perf', 'copywriter'] },
];

const CANDIDATES =
  'h1, h2, h3, article, label, p, dl > div, li, a.btn, button.btn, a[href^="mailto"], #exp-panel, [role="tablist"], figure, [data-lab-card], form, table, time';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function pick(root: ParentNode, max: number, skipNestedArticles = false): HTMLElement[] {
  const chosen: HTMLElement[] = [];
  const all = Array.from(root.querySelectorAll<HTMLElement>(CANDIDATES));
  for (const el of all) {
    if (chosen.length >= max) break;
    if (el.closest('header, nav, [aria-hidden="true"], .tour-layer, .tour-dock')) continue;
    if (skipNestedArticles && el.closest('article') && el.tagName !== 'ARTICLE') continue;
    const br = el.getBoundingClientRect();
    if (br.height < 28) continue;
    if (br.left > window.innerWidth - 8 || br.right < 8) continue; // inside an off-screen rail card
    if (chosen.some((c) => c.contains(el) || el.contains(c))) continue;
    chosen.push(el);
  }
  return chosen;
}

/** Returns, per step, groups of targets. Pinned scroller sections return one group per panel. */
function collectGroups(desktop: boolean): Map<string, HTMLElement[][]> {
  const map = new Map<string, HTMLElement[][]>();
  for (const step of PLAN) {
    const section = document.getElementById(step.id);
    if (!section) { map.set(step.id, []); continue; }
    const panels = desktop ? Array.from(section.querySelectorAll<HTMLElement>('[data-panel]')).filter((p) => p.getClientRects().length > 0) : [];
    if (panels.length) {
      map.set(step.id, panels.map((p) => pick(p, 3)));
    } else {
      const els = pick(section, step.max ?? 60, step.id === 'work');
      map.set(step.id, [els]);
    }
  }
  return map;
}

type Cur = HTMLElement & { _x?: number; _y?: number };
const place = (c: Cur, x: number, y: number) => {
  c._x = x;
  c._y = y;
  c.style.transform = `translate3d(${x}px, ${y}px, 0)`;
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function makeCursor(layer: HTMLElement, role: RoleId) {
  const el = document.createElement('div');
  el.className = 'tour-cursor';
  el.style.setProperty('--c', ROLES[role].color);
  el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 8.5-7.2 2.3L10 20.5z"/></svg>';
  const label = document.createElement('span');
  label.textContent = ROLES[role].label;
  el.append(label);
  layer.append(el);
  return el;
}

const short = (el: HTMLElement) => {
  const t = (el.getAttribute('aria-label') || el.textContent || el.tagName).replace(/\s+/g, ' ').trim();
  return t.length > 26 ? `${t.slice(0, 25)}…` : t || el.tagName.toLowerCase();
};

type LogLine = { id: number; role: RoleId; text: string };

export default function BuildTour() {
  const layer = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const cancelled = useRef(false);
  const paused = useRef(false);
  const speed = useRef(1);
  const tempo = useRef(1);
  const marked = useRef<HTMLElement[]>([]);
  const logId = useRef(0);
  const calls = useRef(0);

  const [ui, setUi] = useState({
    on: false, veil: 'off' as 'on' | 'fading' | 'off', label: '', progress: 0, paused: false, fast: false, agents: 0, done: false, calls: 0,
  });
  const [log, setLog] = useState<LogLine[]>([]);

  const emit = useCallback((role: RoleId, text: string) => {
    calls.current += 1;
    setLog((l) => [...l.slice(-5), { id: ++logId.current, role, text }]);
    setUi((u) => ({ ...u, calls: calls.current }));
  }, []);

  const sleep = useCallback(async (ms: number) => {
    let left = ms;
    while (left > 0) {
      if (cancelled.current) throw CANCEL;
      await wait(30);
      if (!paused.current) left -= 30 * speed.current;
    }
    if (cancelled.current) throw CANCEL;
  }, []);

  const scrollTo = useCallback(async (target: number, dur: number) => {
    const start = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const to = Math.max(0, Math.min(max, target));
    if (Math.abs(to - start) < 2) return;
    let elapsed = 0;
    let last = performance.now();
    await new Promise<void>((resolve, reject) => {
      const frame = (now: number) => {
        if (cancelled.current) return reject(CANCEL);
        if (!paused.current) elapsed += (now - last) * speed.current;
        last = now;
        const t = Math.min(1, elapsed / dur);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        window.scrollTo(0, start + (to - start) * e);
        t < 1 ? requestAnimationFrame(frame) : resolve();
      };
      requestAnimationFrame(frame);
    });
  }, []);

  /** Human-like pointer travel: curved quadratic path, Fitts-style duration, ease in/out and a little tremor. */
  const glide = useCallback(async (c: Cur, x: number, y: number) => {
    const x0 = c._x ?? x;
    const y0 = c._y ?? y;
    const dx = x - x0;
    const dy = y - y0;
    const dist = Math.hypot(dx, dy) || 1;
    const dur = Math.min(1000, 300 + 170 * Math.log2(1 + dist / 60)) * tempo.current;
    const bend = (Math.random() < 0.5 ? -1 : 1) * Math.min(90, dist * 0.22);
    const cx = (x0 + x) / 2 + (-dy / dist) * bend;
    const cy = (y0 + y) / 2 + (dx / dist) * bend;
    let elapsed = 0;
    let last = performance.now();
    await new Promise<void>((resolve, reject) => {
      const frame = (now: number) => {
        if (cancelled.current) return reject(CANCEL);
        if (!paused.current) elapsed += (now - last) * speed.current;
        last = now;
        const t = Math.min(1, elapsed / dur);
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const u = 1 - e;
        const px = u * u * x0 + 2 * u * e * cx + e * e * x + (t < 1 ? Math.sin(t * 22) * 1.1 : 0);
        const py = u * u * y0 + 2 * u * e * cy + e * e * y + (t < 1 ? Math.cos(t * 19) * 1.1 : 0);
        place(c, px, py);
        t < 1 ? requestAnimationFrame(frame) : resolve();
      };
      requestAnimationFrame(frame);
    });
    place(c, x, y);
  }, []);

  /** The agent "writes" the element: a pen line sweeps across it, the content is revealed behind the pen, and the cursor rides the pen. */
  const write = useCallback(
    async (el: HTMLElement, c: Cur, role: RoleId, band: { top: number; bottom: number }) => {
      const layerEl = layer.current;
      const r = el.getBoundingClientRect();
      const chars = (el.textContent || '').trim().length;
      const tall = r.height > 90;
      const dur = clamp(320 + chars * 5, 380, 1500) * tempo.current;
      el.setAttribute('data-build', 'writing');
      const pen = document.createElement('div');
      pen.className = 'tour-pen';
      pen.style.setProperty('--c', ROLES[role].color);
      layerEl?.append(pen);
      let elapsed = 0;
      let last = performance.now();
      await new Promise<void>((resolve, reject) => {
        const frame = (now: number) => {
          if (cancelled.current) return reject(CANCEL);
          if (!paused.current) elapsed += (now - last) * speed.current;
          last = now;
          const t = Math.min(1, elapsed / dur);
          const e = 1 - Math.pow(1 - t, 2);
          const rr = el.getBoundingClientRect();
          if (tall) {
            el.style.clipPath = `inset(0 0 ${(1 - e) * 100}% 0)`;
            const y = clamp(rr.top + e * rr.height, band.top, band.bottom);
            pen.style.cssText += `;left:${rr.left}px;top:${y}px;width:${rr.width}px;height:2px`;
            place(c, clamp(rr.left + Math.min(rr.width * (0.2 + 0.6 * e), rr.width - 8), 8, window.innerWidth - 110), y + 4);
          } else {
            el.style.clipPath = `inset(0 ${(1 - e) * 100}% 0 0)`;
            const x = rr.left + e * rr.width;
            pen.style.cssText += `;left:${x}px;top:${rr.top}px;width:2px;height:${rr.height}px`;
            place(c, clamp(x + 4, 8, window.innerWidth - 110), clamp(rr.top + rr.height * 0.6, band.top, band.bottom));
          }
          t < 1 ? requestAnimationFrame(frame) : resolve();
        };
        requestAnimationFrame(frame);
      }).finally(() => {
        el.style.clipPath = '';
        pen.remove();
      });
      el.setAttribute('data-build', 'built');
    },
    [],
  );

  const ripple = useCallback((x: number, y: number, role: RoleId, rect: DOMRect) => {
    const l = layer.current;
    if (!l) return;
    const rp = document.createElement('div');
    rp.className = 'tour-ripple';
    rp.style.cssText = `left:${x}px;top:${y}px;--c:${ROLES[role].color}`;
    const box = document.createElement('div');
    box.className = 'tour-box';
    box.style.cssText = `left:${rect.left - 6}px;top:${rect.top - 6}px;width:${rect.width + 12}px;height:${Math.min(rect.height + 12, window.innerHeight)}px;--c:${ROLES[role].color}`;
    l.append(box, rp);
    setTimeout(() => { rp.remove(); box.remove(); }, 900);
  }, []);

  const cleanup = useCallback(() => {
    document.documentElement.classList.remove('tour-running');
    marked.current.forEach((el) => el.removeAttribute('data-build'));
    marked.current = [];
    if (layer.current) layer.current.replaceChildren();
    running.current = false;
    paused.current = false;
  }, []);

  const finish = useCallback(() => {
    cancelled.current = true;
    cleanup();
    setUi((u) => ({ ...u, on: false, veil: 'off' }));
    setLog([]);
  }, [cleanup]);

  const start = useCallback(async () => {
    if (running.current || !layer.current) return;
    running.current = true;
    cancelled.current = false;
    paused.current = false;
    calls.current = 0;
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* storage unavailable */ }

    const desktop = window.innerWidth >= 768;
    document.documentElement.classList.add('tour-running');
    window.scrollTo(0, 0);
    setLog([]);
    setUi({ on: true, veil: 'on', label: 'Agents assembling the page', progress: 0, paused: false, fast: speed.current > 1, agents: 0, done: false, calls: 0 });

    try {
      await wait(60);
      const groups = collectGroups(desktop);
      groups.forEach((gs) => gs.forEach((els) => els.forEach((el) => { el.setAttribute('data-build', 'pending'); marked.current.push(el); })));
      await sleep(900);
      setUi((u) => ({ ...u, veil: 'fading' }));
      await sleep(400);
      setUi((u) => ({ ...u, veil: 'off' }));

      for (let s = 0; s < PLAN.length; s++) {
        const step = PLAN[s];
        const section = document.getElementById(step.id);
        const gs = groups.get(step.id) ?? [];
        setUi((u) => ({ ...u, label: step.title, progress: s / PLAN.length, agents: step.roles.length }));
        if (!section || !gs.length) continue;
        emit('orchestrator', `delegate(${step.roles.length} agents) → ${step.title}`);
        step.roles.forEach((r) => emit(r, `spawn(${ROLES[r].label}) · ${ROLES[r].verbs.slice(0, 2).join(', ')}`));

        const sectionTop = () => section.getBoundingClientRect().top + window.scrollY;
        if (step.id !== 'home') await scrollTo(sectionTop() - 72, 800);

        const cursors = step.roles.map((r) => makeCursor(layer.current!, r));
        cursors.forEach((c) => {
          place(c as Cur, Math.random() * window.innerWidth, window.innerHeight + 40);
          void c.offsetWidth;
          c.style.opacity = '1';
        });
        const n = cursors.length;

        for (let g = 0; g < gs.length; g++) {
          const els = gs[g];
          // pinned scroller: move the scroll position to this panel
          if (gs.length > 1) {
            const pin = section.querySelector<HTMLElement>('.sticky')?.parentElement ?? section;
            await scrollTo(pin.getBoundingClientRect().top + window.scrollY + g * window.innerHeight, 700);
          }
          tempo.current = els.length > 40 ? 0.45 : els.length > 24 ? 0.65 : 1;
          const band = { top: 84, bottom: window.innerHeight - (desktop ? 100 : 150) };
          let idx = 0;
          let w = 0;
          while (idx < els.length) {
            if (gs.length === 1) {
              const r0 = els[idx].getBoundingClientRect();
              if (r0.top < band.top || r0.top > band.bottom - 60) await scrollTo(window.scrollY + r0.top - band.top - 24, 560);
            }
            // greedy wave: as many agents as have a visible target inside the working band
            const wave: HTMLElement[] = [];
            while (idx + wave.length < els.length && wave.length < n) {
              const e = els[idx + wave.length];
              if (wave.length > 0 && gs.length === 1 && e.getBoundingClientRect().top > band.bottom - 40) break;
              wave.push(e);
            }
            idx += wave.length;
            const waveNo = w++;
            await Promise.all(
              wave.map(async (el, i) => {
                const c = cursors[i % n] as Cur;
                const role = step.roles[i % n];
                await sleep(i * 110 + Math.random() * 120);
                const r = el.getBoundingClientRect();
                const visTop = Math.max(r.top, band.top);
                const visBot = Math.min(r.bottom, band.bottom);
                const tx = clamp(r.left + Math.min(r.width * 0.25, 140), 12, window.innerWidth - 110);
                const ty = visBot > visTop ? visTop + Math.min(26, (visBot - visTop) * 0.5) : band.top + 20;
                await glide(c, tx, ty);
                await sleep(120); // dwell before acting
                c.classList.add('click');
                ripple(tx, ty, role, r);
                const ok = ['tester', 'evaluator', 'reviewer', 'security', 'perf'].includes(role) ? ' ✓' : '';
                const vs = ROLES[role].verbs;
                emit(role, `${vs[(waveNo + i + g) % vs.length]}(${short(el)})${ok}`);
                await write(el, c, role, band);
                c.classList.remove('click');
              }),
            );
            await sleep(140);
          }
        }

        cursors.forEach((c) => { c.style.opacity = '0'; place(c as Cur, (c as Cur)._x ?? 0, ((c as Cur)._y ?? 0) + 40); });
        await sleep(320);
        cursors.forEach((c) => c.remove());
      }

      emit('tester', 'all checks passed ✓');
      setUi((u) => ({ ...u, label: 'Build complete', progress: 1, agents: 0, done: true }));
      await sleep(800);
      await scrollTo(0, 1300);
      await sleep(300);
      finish();
    } catch (e) {
      if (e !== CANCEL) console.error(e);
      finish();
    }
  }, [emit, finish, scrollTo, sleep]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const onReplay = () => { if (!reduced) start(); };
    window.addEventListener('tour:replay', onReplay);
    const stopForWindow = () => { if (running.current) finish(); };
    window.addEventListener('copilot:open', stopForWindow);
    window.addEventListener('recruiter:open', stopForWindow);

    let timer: number | undefined;


    try { window.history.scrollRestoration = 'manual'; } catch { /* ignore */ }
    if (!reduced) {
      window.scrollTo(0, 0);
      timer = window.setTimeout(start, 700);
    }

    const mountedAt = Date.now();
    const interrupt = (e: Event) => {
      if (!running.current) return;
      if (Date.now() - mountedAt < 2500) return; // ignore refresh scroll-restore / trackpad inertia
      const t = e.target as HTMLElement | null;
      if (t?.closest?.('.tour-dock')) return;
      finish();
    };
    const opts = { passive: true } as const;
    window.addEventListener('wheel', interrupt, opts);
    window.addEventListener('touchstart', interrupt, opts);
    window.addEventListener('keydown', interrupt);
    return () => {
      window.removeEventListener('tour:replay', onReplay);
      window.removeEventListener('copilot:open', stopForWindow);
      window.removeEventListener('recruiter:open', stopForWindow);
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
      window.removeEventListener('keydown', interrupt);
      if (timer) clearTimeout(timer);
      cancelled.current = true;
      cleanup();
    };
  }, [start, finish, cleanup]);

  return (
    <>
      <div ref={layer} className="tour-layer" aria-hidden="true" />
      {ui.veil !== 'off' && (
        <div className={`tour-veil ${ui.veil === 'fading' ? 'tour-veil-out' : ''}`} role="status">
          <p className="kicker text-acid">Agents assembling this portfolio…</p>
        </div>
      )}
      {ui.on && (
        <>
          <ul className="tour-log" aria-hidden="true">
            {log.map((l) => (
              <li key={l.id}>
                <i style={{ background: ROLES[l.role].color }} />
                <b style={{ color: ROLES[l.role].color }}>{ROLES[l.role].label}</b> {l.text}
              </li>
            ))}
          </ul>
          <div className="tour-dock" role="region" aria-label="Build tour controls">
            <div className="tour-bar"><span style={{ width: `${ui.progress * 100}%` }} /></div>
            <p className="flex-1 truncate font-mono text-[11px] uppercase tracking-widest">
              <span className="text-acid">{ui.done ? '✓' : '●'}</span> {ui.label}
              {ui.agents > 0 && <span className="text-mute"> · {ui.agents} agents</span>}
              <span className="hidden text-mute sm:inline"> · {ui.calls} tool calls</span>
            </p>
            <button className="tour-ctl" onClick={() => { paused.current = !paused.current; setUi((u) => ({ ...u, paused: paused.current })); }}>
              {ui.paused ? 'Resume' : 'Pause'}
            </button>
            <button className="tour-ctl" aria-pressed={ui.fast} onClick={() => { speed.current = speed.current === 1 ? 2 : 1; setUi((u) => ({ ...u, fast: speed.current > 1 })); }}>
              {ui.fast ? '2×' : '1×'}
            </button>
            <button className="tour-ctl text-acid" onClick={finish}>Skip</button>
          </div>
        </>
      )}
    </>
  );
}
