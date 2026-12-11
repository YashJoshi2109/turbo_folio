'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export type WinCtx = { width: number; height: number; mobile: boolean; maximized: boolean };

export type WindowFrameProps = {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  defaultSize: { w: number; h: number };
  minSize: { w: number; h: number };
  children: ReactNode | ((ctx: WinCtx) => ReactNode);
  footerHint?: ReactNode;
  storageKey?: string;
  landscape?: boolean;
  /** Minimized state is owned by the parent so launchers can restore. */
  minimized: boolean;
  onMinimizedChange: (m: boolean) => void;
  /** Short live status shown in the minimized pill, e.g. "answering…". */
  status?: string | null;
  /** Slot index for stacking minimized pills bottom-left. */
  dockIndex?: number;
  /** Max fraction of viewport the default size may take. */
  maxFrac?: { w: number; h: number };
  /** CSS selector (inside content) to focus on open / restore. */
  autoFocusSelector?: string;
  titleId: string;
};

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';
const MARGIN = 12;
const MOBILE_BP = 768;

type Saved = { x: number | null; y: number | null; w: number | null; h: number | null; max: boolean };
const readSaved = (key?: string): Saved | null => {
  if (!key) return null;
  try {
    const raw = sessionStorage.getItem(`wf:${key}`);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
};
const writeSaved = (key: string | undefined, v: Saved) => {
  if (!key) return;
  try {
    sessionStorage.setItem(`wf:${key}`, JSON.stringify(v));
  } catch {
    /* ignore */
  }
};
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

function Dot({ color, label, glyph, onClick }: { color: string; label: string; glyph: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#1a1a1a]/80 transition-[filter] hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f] after:absolute after:-inset-0.5 after:content-[''] [@media(pointer:coarse)]:after:-inset-2.5"
      style={{ background: color, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.25)' }}
    >
      <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {glyph}
      </svg>
    </button>
  );
}

function Frame(props: WindowFrameProps) {
  const { title, subtitle, onClose, defaultSize, minSize, footerHint, storageKey, landscape, minimized, onMinimizedChange, status, dockIndex = 0, maxFrac = { w: 0.92, h: 0.86 }, autoFocusSelector, titleId, children } = props;
  const reduce = useReducedMotion();
  const saved = useRef(readSaved(storageKey)).current;
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [max, setMax] = useState(!!saved?.max);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(saved && saved.x != null && saved.y != null ? { x: saved.x, y: saved.y } : null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(saved && saved.w != null && saved.h != null ? { w: saved.w, h: saved.h } : null);
  const [busy, setBusy] = useState(false); // dragging or resizing
  const [hid, setHid] = useState(false);
  const winRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const gesture = useRef<{ kind: 'drag' | 'resize'; sx: number; sy: number; ox: number; oy: number; ow: number; oh: number } | null>(null);

  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    const r = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', r);
    return () => {
      window.removeEventListener('resize', r);
      const el = returnFocus.current;
      setTimeout(() => el?.focus?.(), 0);
    };
  }, []);

  const mobile = vp.w < MOBILE_BP;
  const min = minimized && !mobile;

  // geometry
  let rect: { left: number; top: number; width: number; height: number };
  if (mobile) {
    rect = { left: 0, top: 0, width: vp.w, height: vp.h };
  } else if (max) {
    rect = { left: MARGIN, top: MARGIN, width: vp.w - 2 * MARGIN, height: vp.h - 2 * MARGIN };
  } else {
    const maxW = vp.w - 2 * MARGIN;
    const maxH = vp.h - 2 * MARGIN;
    const w = clamp(size?.w ?? Math.min(defaultSize.w, vp.w * maxFrac.w), Math.min(minSize.w, maxW), maxW);
    const h = clamp(size?.h ?? Math.min(defaultSize.h, vp.h * maxFrac.h), Math.min(minSize.h, maxH), maxH);
    const x = pos ? clamp(pos.x, 0, vp.w - w) : (vp.w - w) / 2;
    const y = pos ? clamp(pos.y, 0, vp.h - h) : (vp.h - h) / 2;
    rect = { left: x, top: y, width: w, height: h };
  }

  // persist
  useEffect(() => {
    if (busy) return;
    writeSaved(storageKey, { x: pos?.x ?? null, y: pos?.y ?? null, w: size?.w ?? null, h: size?.h ?? null, max });
  }, [busy, pos, size, max, storageKey]);

  // scroll lock only in maximized / mobile mode
  const lock = !min && (mobile || max);
  useEffect(() => {
    if (!lock) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [lock]);

  const focusInside = useCallback(() => {
    const body = bodyRef.current;
    if (!body) return;
    const el = (autoFocusSelector && body.querySelector<HTMLElement>(autoFocusSelector)) || body.querySelector<HTMLElement>(FOCUSABLE);
    el?.focus();
  }, [autoFocusSelector]);

  // focus on open / restore; move to pill when minimized
  const first = useRef(true);
  useEffect(() => {
    const t = setTimeout(() => {
      if (min) pillRef.current?.focus();
      else focusInside();
    }, first.current ? 40 : 200);
    first.current = false;
    return () => clearTimeout(t);
  }, [min, focusInside]);

  useEffect(() => {
    if (!min) setHid(false);
  }, [min]);

  // Esc closes only when not minimized
  useEffect(() => {
    if (min) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [min, onClose]);

  const onTrap = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || min || !winRef.current) return;
    const els = Array.from(winRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!els.length) return;
    const f = els[0];
    const l = els[els.length - 1];
    const a = document.activeElement;
    if (e.shiftKey && (a === f || !winRef.current.contains(a))) {
      e.preventDefault();
      l.focus();
    } else if (!e.shiftKey && (a === l || !winRef.current.contains(a))) {
      e.preventDefault();
      f.focus();
    }
  };

  // drag
  const canMove = !mobile && !max;
  const onBarDown = (e: RPointerEvent<HTMLElement>) => {
    if (!canMove || e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { kind: 'drag', sx: e.clientX, sy: e.clientY, ox: rect.left, oy: rect.top, ow: rect.width, oh: rect.height };
  };
  const onBarMove = (e: RPointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.kind !== 'drag') return;
    const dx = e.clientX - g.sx;
    const dy = e.clientY - g.sy;
    if (!busy && Math.abs(dx) + Math.abs(dy) < 3) return;
    setBusy(true);
    setPos({ x: clamp(g.ox + dx, 0, vp.w - g.ow), y: clamp(g.oy + dy, 0, vp.h - g.oh) });
  };
  const endGesture = (e: RPointerEvent<HTMLElement>) => {
    if (!gesture.current) return;
    gesture.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    setBusy(false);
  };

  // resize
  const onGripDown = (e: RPointerEvent<HTMLElement>) => {
    if (!canMove || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { kind: 'resize', sx: e.clientX, sy: e.clientY, ox: rect.left, oy: rect.top, ow: rect.width, oh: rect.height };
    setPos({ x: rect.left, y: rect.top });
    setBusy(true);
  };
  const onGripMove = (e: RPointerEvent<HTMLElement>) => {
    const g = gesture.current;
    if (!g || g.kind !== 'resize') return;
    const w = clamp(g.ow + e.clientX - g.sx, Math.min(minSize.w, vp.w - 2 * MARGIN), vp.w - g.ox - 4);
    const h = clamp(g.oh + e.clientY - g.sy, Math.min(minSize.h, vp.h - 2 * MARGIN), vp.h - g.oy - 4);
    setSize({ w, h });
  };

  const toggleMax = () => {
    if (mobile) return;
    setMax((m) => !m);
  };

  const transition = reduce || busy ? { duration: 0 } : { type: 'spring' as const, stiffness: 420, damping: 40, mass: 0.9 };
  const ctx: WinCtx = { width: rect.width, height: rect.height, mobile, maximized: max };
  const pillBottom = `calc(max(1rem, env(safe-area-inset-bottom)) + ${dockIndex * 3.5}rem)`;

  return (
    <>
      {!min && (
        <motion.div
          aria-hidden="true"
          className="fixed inset-0 z-[49] bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0 : 0.18 }}
        />
      )}
      <motion.div
        ref={winRef}
        role={min ? 'region' : 'dialog'}
        aria-modal={min ? undefined : true}
        aria-labelledby={titleId}
        inert={min ? true : undefined}
        data-landscape={landscape ? '' : undefined}
        onKeyDown={onTrap}
        className={`fixed z-50 flex flex-col overflow-hidden font-mono text-[#ecebe4] ${mobile ? '' : 'rounded-xl'}`}
        style={{
          transformOrigin: min ? 'bottom left' : 'center',
          visibility: hid ? 'hidden' : 'visible',
          background: 'rgba(19,19,21,0.72)',
          backdropFilter: 'blur(22px) saturate(140%)',
          WebkitBackdropFilter: 'blur(22px) saturate(140%)',
          border: mobile ? 'none' : '1px solid rgba(236,235,228,0.12)',
          boxShadow: mobile ? 'none' : 'inset 0 1px 0 rgba(255,255,255,0.07), 0 28px 70px -14px rgba(0,0,0,0.65), 0 4px 14px rgba(0,0,0,0.35)',
        }}
        initial={{ ...rect, opacity: 0, scale: reduce ? 1 : 0.96, y: reduce ? 0 : 10 }}
        animate={min ? { ...rect, opacity: 0, scale: reduce ? 1 : 0.5, y: reduce ? 0 : 60 } : { ...rect, opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: reduce ? 1 : 0.97, transition: { duration: reduce ? 0 : 0.15 } }}
        transition={transition}
        onAnimationComplete={() => {
          if (min) setHid(true);
        }}
      >
        <header
          onPointerDown={onBarDown}
          onPointerMove={onBarMove}
          onPointerUp={endGesture}
          onPointerCancel={endGesture}
          onDoubleClick={(e) => {
            if (!(e.target as HTMLElement).closest('button')) toggleMax();
          }}
          className={`relative flex shrink-0 select-none items-center gap-3 border-b px-3 py-2 ${canMove ? 'cursor-grab active:cursor-grabbing' : ''} ${mobile ? 'pt-[max(0.5rem,env(safe-area-inset-top))]' : ''}`}
          style={{ borderColor: 'rgba(236,235,228,0.1)', background: 'rgba(255,255,255,0.03)', touchAction: 'none' }}
        >
          <div className="flex items-center gap-2" role="group" aria-label="Window controls">
            <Dot color="#ff5f57" label="Close (Esc)" onClick={onClose} glyph={<path d="M3 3l6 6M9 3l-6 6" />} />
            {!mobile && <Dot color="#febc2e" label="Minimize" onClick={() => onMinimizedChange(true)} glyph={<path d="M2.5 6h7" />} />}
            {!mobile && (
              <Dot
                color="#28c840"
                label={max ? 'Restore window size' : 'Maximize'}
                onClick={toggleMax}
                glyph={max ? <path d="M3 6.5h6M6 3.5v6" transform="rotate(45 6 6)" /> : <path d="M6 2.5v7M2.5 6h7" />}
              />
            )}
          </div>
          <div className="min-w-0 flex-1 text-center text-[12px]">
            <h2 id={titleId} className="inline truncate font-normal text-[#ecebe4]">
              {title}
            </h2>
            {subtitle && <span className="ml-2 hidden text-[#a4a4aa] sm:inline">{subtitle}</span>}
          </div>
          {/* spacer to keep the title centered against the controls */}
          <div className="hidden w-[88px] sm:block" aria-hidden="true" />
        </header>

        <div ref={bodyRef} className="flex min-h-0 flex-1 flex-col">
          {typeof children === 'function' ? children(ctx) : children}
        </div>

        {footerHint && !mobile && (
          <footer className="hidden shrink-0 items-center justify-between gap-3 border-t px-3 py-1.5 text-[10.5px] text-[#a4a4aa] md:flex" style={{ borderColor: 'rgba(236,235,228,0.1)' }}>
            {footerHint}
          </footer>
        )}

        {canMove && (
          <div
            onPointerDown={onGripDown}
            onPointerMove={onGripMove}
            onPointerUp={endGesture}
            onPointerCancel={endGesture}
            title="Drag to resize"
            data-testid="wf-grip"
            className="absolute bottom-0 right-0 z-10 h-5 w-5 cursor-se-resize touch-none"
            aria-hidden="true"
          >
            <svg viewBox="0 0 20 20" className="h-full w-full text-[#8d8d93]" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
              <path d="M17 8l-9 9M17 13l-4 4" />
            </svg>
          </div>
        )}
      </motion.div>

      <AnimatePresence>
        {min && (
          <motion.div
            key="pill"
            className="fixed left-4 z-50 flex items-stretch overflow-hidden rounded-full font-mono text-[12px] text-[#ecebe4]"
            style={{
              bottom: pillBottom,
              background: 'rgba(19,19,21,0.78)',
              backdropFilter: 'blur(18px) saturate(140%)',
              WebkitBackdropFilter: 'blur(18px) saturate(140%)',
              border: '1px solid rgba(236,235,228,0.16)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.07), 0 10px 30px -8px rgba(0,0,0,0.6)',
            }}
            initial={{ opacity: 0, y: reduce ? 0 : 16, scale: reduce ? 1 : 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: reduce ? 0 : 16, scale: reduce ? 1 : 0.9, transition: { duration: reduce ? 0 : 0.12 } }}
            transition={{ duration: reduce ? 0 : 0.2 }}
            role="region"
            aria-label={`${title} (minimized)`}
          >
            <button
              ref={pillRef}
              type="button"
              onClick={() => onMinimizedChange(false)}
              aria-label={`Restore ${title}${status ? `, ${status}` : ''}`}
              className="flex min-h-[44px] items-center gap-2.5 pl-4 pr-3 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#d6ff3f]"
            >
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                {status && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d6ff3f] opacity-60 motion-reduce:animate-none" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${status ? 'bg-[#d6ff3f]' : 'bg-[#8d8d93]'}`} />
              </span>
              <span className="whitespace-nowrap">
                {title}
                {status && <span className="text-[#d6ff3f]"> · {status}</span>}
              </span>
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[#a4a4aa]" aria-hidden="true">
                <path d="M3 10V3h7M13 6v7H6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${title}`}
              title="Close"
              className="flex min-h-[44px] w-10 items-center justify-center border-l border-white/10 text-[#a4a4aa] hover:bg-white/5 hover:text-[#ecebe4] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#d6ff3f]"
            >
              <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function WindowFrame(props: WindowFrameProps) {
  return <AnimatePresence>{props.open && <Frame key="frame" {...props} />}</AnimatePresence>;
}
