'use client';
import { useEffect, useState } from 'react';

const KEY = 'recruiter:seen';
const read = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };

export default function Launcher({ open, onOpen }: { open: boolean; onOpen: () => void }) {
  const [seen, setSeen] = useState(true); // true until mounted: avoids SSR flash
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    setSeen(read());
    setTouch(window.matchMedia('(hover: none)').matches);
  }, []);
  useEffect(() => {
    if (open && !seen) { setSeen(true); try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } }
  }, [open, seen]);
  if (open) return null;
  return (
    <div className="group fixed bottom-[calc(max(1rem,env(safe-area-inset-bottom))+3.75rem)] right-4 z-40">
      <button
        type="button"
        onClick={onOpen}
        aria-label="Recruiter match: score a job description against Yash"
        aria-haspopup="dialog"
        aria-describedby="recruiter-tip"
        className="relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#26262a] bg-[#131315]/95 text-[#ecebe4] shadow-lg backdrop-blur transition-colors hover:border-[#d6ff3f] hover:text-[#d6ff3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d6ff3f]"
      >
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="1.5" />
          <path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          <path d="M3 13h18" />
          <path d="M10.5 13v1.5h3V13" />
        </svg>
        {!seen && (
          <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#d6ff3f] opacity-60 motion-reduce:animate-none" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-[#d6ff3f]" />
          </span>
        )}
      </button>
      <span
        id="recruiter-tip"
        role="tooltip"
        className={`pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-sm border border-[#26262a] bg-[#0b0b0c] px-3 py-1.5 font-mono text-[11px] text-[#ecebe4] shadow-lg transition-opacity duration-150 ${
          touch && !seen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
        }`}
      >
        {touch ? 'Recruiter? Score a JD' : 'Recruiter? Score a job description against Yash'}
        {!seen && <span className="ml-2 rounded-sm bg-[#d6ff3f] px-1 py-px text-[9px] font-bold text-[#0b0b0c]">NEW</span>}
      </span>
    </div>
  );
}
