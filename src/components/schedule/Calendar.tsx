'use client';

import { KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import { SCHEDULE, addDaysISO, dateISOInTz, dayStatus, weekdayOf } from '@/lib/schedule-config';

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

type Props = { nowMs: number; duration: number; selected: string | null; onSelect: (iso: string) => void };

export default function Calendar({ nowMs, duration, selected, onSelect }: Props) {
  const today = dateISOInTz(nowMs);
  const last = addDaysISO(today, SCHEDULE.horizonDays);
  const [ty, tm] = today.split('-').map(Number);
  const [view, setView] = useState({ y: ty, m: tm - 1 });
  const [focusISO, setFocusISO] = useState<string>(selected ?? today);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef<string | null>(null);

  const minKey = ty * 12 + tm - 1;
  const [ly, lm] = last.split('-').map(Number);
  const maxKey = ly * 12 + lm - 1;
  const key = view.y * 12 + view.m;

  const cells = useMemo(() => {
    const first = `${view.y}-${pad(view.m + 1)}-01`;
    const lead = weekdayOf(first);
    const days = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate();
    const out: (string | null)[] = Array(lead).fill(null);
    for (let d = 1; d <= days; d++) out.push(`${view.y}-${pad(view.m + 1)}-${pad(d)}`);
    while (out.length % 7) out.push(null);
    return out;
  }, [view]);

  const status = useMemo(() => {
    const m = new Map<string, { available: boolean; reason?: string }>();
    for (const c of cells) if (c) m.set(c, dayStatus(c, nowMs, duration));
    return m;
  }, [cells, nowMs, duration]);

  useEffect(() => {
    if (pendingFocus.current) {
      refs.current.get(pendingFocus.current)?.focus();
      pendingFocus.current = null;
    }
  });

  const go = (delta: number) => {
    const k = key + delta;
    if (k < minKey || k > maxKey) return;
    setView({ y: Math.floor(k / 12), m: k % 12 });
  };

  function onKey(e: KeyboardEvent, iso: string) {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let target: string | null = null;
    if (e.key in step) target = addDaysISO(iso, step[e.key]);
    else if (e.key === 'Home') target = addDaysISO(iso, -weekdayOf(iso));
    else if (e.key === 'End') target = addDaysISO(iso, 6 - weekdayOf(iso));
    else if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault();
      go(e.key === 'PageDown' ? 1 : -1);
      return;
    }
    if (!target) return;
    e.preventDefault();
    if (target < today) target = today;
    if (target > last) target = last;
    const [y, m] = target.split('-').map(Number);
    pendingFocus.current = target;
    setFocusISO(target);
    if (y !== view.y || m - 1 !== view.m) setView({ y, m: m - 1 });
  }

  const nav = 'inline-flex h-11 w-11 items-center justify-center border border-line text-paper transition-colors hover:border-acid hover:text-acid disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:border-line disabled:hover:text-paper';
  // roving tabindex target must exist in the visible month
  const rover = focusISO.startsWith(`${view.y}-${pad(view.m + 1)}`) ? focusISO : cells.find((c) => c && c >= today) ?? null;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <h3 id="cal-title" className="font-display text-xl font-extrabold" aria-live="polite">{MONTHS[view.m]} {view.y}</h3>
        <div className="flex gap-2">
          <button type="button" className={nav} onClick={() => go(-1)} disabled={key <= minKey} aria-label="Previous month">←</button>
          <button type="button" className={nav} onClick={() => go(1)} disabled={key >= maxKey} aria-label="Next month">→</button>
        </div>
      </div>
      <div role="grid" aria-labelledby="cal-title" className="w-full">
        <div role="row" className="grid grid-cols-7 gap-1 pb-1">
          {DOW.map((d) => (
            <div key={d} role="columnheader" className="py-1 text-center font-mono text-[10px] uppercase tracking-widest text-mute" aria-label={d}>{d}</div>
          ))}
        </div>
        {Array.from({ length: cells.length / 7 }, (_, w) => (
          <div role="row" key={w} className="grid grid-cols-7 gap-1 pb-1">
            {cells.slice(w * 7, w * 7 + 7).map((iso, i) => {
              if (!iso) return <div role="gridcell" key={i} aria-hidden />;
              const st = status.get(iso)!;
              const isSel = selected === iso;
              const isToday = iso === today;
              const label = new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
              return (
                <div role="gridcell" key={iso} aria-selected={isSel}>
                  <button
                    type="button"
                    ref={(el) => { if (el) refs.current.set(iso, el); else refs.current.delete(iso); }}
                    tabIndex={iso === rover ? 0 : -1}
                    aria-disabled={!st.available}
                    aria-pressed={isSel}
                    aria-label={`${label}${isToday ? ', today' : ''}${st.available ? '' : `, unavailable: ${st.reason}`}`}
                    title={st.available ? undefined : st.reason}
                    onFocus={() => setFocusISO(iso)}
                    onKeyDown={(e) => onKey(e, iso)}
                    onClick={() => st.available && onSelect(iso)}
                    className={[
                      'relative flex h-11 w-full items-center justify-center font-mono text-sm transition-colors',
                      isSel ? 'bg-acid font-bold text-ink'
                        : st.available ? 'border border-line bg-panel text-paper hover:border-acid hover:text-acid'
                        : 'cursor-not-allowed text-mute/40 line-through decoration-mute/30',
                      isToday && !isSel ? 'ring-1 ring-inset ring-acid/70' : '',
                    ].join(' ')}
                  >
                    {Number(iso.slice(8))}
                    {isToday && <span aria-hidden className={`absolute bottom-1 h-1 w-1 rounded-full ${isSel ? 'bg-ink' : 'bg-acid'}`} />}
                  </button>
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-3 font-mono text-[11px] text-mute">Mon to Fri, next {SCHEDULE.horizonDays} days. Arrow keys move, Enter selects. Dates are Dallas dates.</p>
    </div>
  );
}
