'use client';

import { useEffect, useRef, useState } from 'react';

export type NavItem = { id: string; label: string };

function useActive(items: NavItem[]) {
  const [active, setActive] = useState(items[0]?.id ?? '');
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const onScroll = () => {
      let cur = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top <= 140) cur = el.id;
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [items]);
  return active;
}

export function ReadingProgress({ accent }: { accent: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const r = max > 0 ? Math.min(1, Math.max(0, h.scrollTop / max)) : 0;
      if (ref.current) ref.current.style.transform = `scaleX(${r})`;
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent">
      <div ref={ref} className="h-full origin-left" style={{ background: accent, transform: 'scaleX(0)' }} />
    </div>
  );
}

function go(e: React.MouseEvent, id: string) {
  e.preventDefault();
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  el.focus?.({ preventScroll: true });
}

export function SectionRail({ items, accent }: { items: NavItem[]; accent: string }) {
  const active = useActive(items);
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const a = ref.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const box = ref.current;
    if (a && box) box.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' });
  }, [active]);
  return (
    <nav aria-label="Sections" className="sticky top-0 z-40 -mx-5 md:-mx-8 border-y border-line bg-ink/90 backdrop-blur lg:hidden">
      <ul ref={ref} className="flex gap-2 overflow-x-auto px-5 md:px-8 py-2 [scrollbar-width:none]">
        {items.map((i) => {
          const on = i.id === active;
          return (
            <li key={i.id} className="shrink-0">
              <a
                href={`#${i.id}`}
                onClick={(e) => go(e, i.id)}
                aria-current={on ? 'true' : undefined}
                className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border px-4 font-mono text-[11px] uppercase tracking-wider focus:outline-none focus-visible:ring-2 focus-visible:ring-acid"
                style={on ? { borderColor: accent, color: accent } : { borderColor: '#26262a', color: '#8d8d93' }}
              >
                {i.label}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function SectionSidebar({ items, accent }: { items: NavItem[]; accent: string }) {
  const active = useActive(items);
  return (
    <nav aria-label="Sections" className="sticky top-8 hidden lg:block">
      <p className="kicker mb-4">On this page</p>
      <ol className="space-y-1 border-l border-line">
        {items.map((i, n) => {
          const on = i.id === active;
          return (
            <li key={i.id}>
              <a
                href={`#${i.id}`}
                onClick={(e) => go(e, i.id)}
                aria-current={on ? 'true' : undefined}
                className="-ml-px flex min-h-[44px] items-center gap-3 border-l-2 py-2 pl-4 font-mono text-[11px] uppercase tracking-wider transition-colors hover:text-paper focus:outline-none focus-visible:ring-2 focus-visible:ring-acid"
                style={on ? { borderColor: accent, color: '#ecebe4' } : { borderColor: 'transparent', color: '#8d8d93' }}
              >
                <span style={{ color: on ? accent : undefined }}>{String(n + 1).padStart(2, '0')}</span>
                {i.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
