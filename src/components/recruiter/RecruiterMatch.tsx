'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnalyzeInput, MatchResult } from '@/lib/recruiter/types';
import Launcher from './Launcher';
import InputPanel from './InputPanel';
import Pipeline, { type LinkInfo } from './Pipeline';
import LinkFlow from './LinkFlow';
import Report from './Report';

type Phase = 'input' | 'link' | 'running' | 'report';
const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';

export default function RecruiterMatch() {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>('input');
  const [result, setResult] = useState<MatchResult | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [link, setLink] = useState<LinkInfo | null>(null);
  const [initTab, setInitTab] = useState<'jd' | 'url' | 'skills'>('jd');
  const [jdText, setJdText] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [reduced, setReduced] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const openRef = useRef(false);

  useEffect(() => { setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);

  const openDialog = useCallback(() => {
    if (openRef.current) return;
    openRef.current = true;
    returnFocus.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    openRef.current = false;
    setOpen(false);
    setTimeout(() => returnFocus.current?.focus?.(), 0);
  }, []);

  useEffect(() => {
    const on = () => openDialog();
    window.addEventListener('recruiter:open', on);
    return () => window.removeEventListener('recruiter:open', on);
  }, [openDialog]);

  // scroll lock
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  // Esc + focus trap
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const els = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!els.length) return;
      const first = els[0], last = els[els.length - 1];
      const a = document.activeElement;
      if (e.shiftKey && (a === first || !dialogRef.current.contains(a))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !dialogRef.current.contains(a))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey, true);
    const t = setTimeout(() => dialogRef.current?.querySelector<HTMLElement>('[role=tab][aria-selected=true], textarea')?.focus(), 30);
    return () => { document.removeEventListener('keydown', onKey, true); clearTimeout(t); };
  }, [open, close]);

  const analyze = useCallback(async (input: AnalyzeInput) => {
    setHint(null);
    try {
      const { analyze: run } = await import('@/lib/recruiter/match');
      const res = run(input);
      setResult(res);
      setPhase('running');
    } catch (err) {
      console.error('recruiter analyze failed', err);
      setHint('Something went wrong while analyzing that input. Try different text, or use the Skills tab.');
      setPhase('input');
    }
  }, []);

  const done = useCallback(() => {
    setPhase('report');
    setTimeout(() => bodyRef.current?.scrollTo({ top: 0 }), 0);
  }, []);

  const reset = () => { setPhase('input'); setResult(null); setHint(null); setLink(null); setInitTab('jd'); };
  const scan = (u: string) => { setLinkUrl(u); setLink(null); setPhase('link'); };
  const resolved = (r: { text: string; title?: string; url: string; link: LinkInfo }) => { setLink(r.link); setJdText(r.text); void analyze({ text: r.text, mode: 'url', url: r.url, title: r.title }); };
  const askCopilot = () => {
    const match = result;
    close();
    setTimeout(() => window.dispatchEvent(new CustomEvent('copilot:open', { detail: { match, query: 'how can Yash help with this role' } })), 50);
  };

  return (
    <>
      <Launcher open={open} onOpen={openDialog} />
      {open && (
        <div className="rm-dialog fixed inset-0 z-50 flex items-stretch justify-center bg-[#0b0b0c]/80 p-0 backdrop-blur-sm sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="rm-title" className="flex h-full w-full max-w-6xl flex-col overflow-hidden border border-[#26262a] bg-[#0b0b0c] font-mono text-[#ecebe4] sm:h-auto sm:max-h-full sm:min-h-0 sm:flex-1">
            <header className="rm-noprint flex items-center justify-between gap-3 border-b border-[#26262a] bg-[#131315] px-4 py-2.5">
              <div className="min-w-0">
                <h2 id="rm-title" className="truncate text-[13px] font-bold text-[#ecebe4] sm:text-[14px]">Recruiter Match <span className="font-normal text-[#8d8d93]">— role fit report</span></h2>
              </div>
              <button type="button" onClick={close} aria-label="Close recruiter match (Esc)" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-sm border border-[#26262a] px-2.5 text-[12px] text-[#8d8d93] hover:border-[#d6ff3f] hover:text-[#ecebe4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">
                <span className="hidden sm:inline">esc</span><span aria-hidden="true">✕</span>
              </button>
            </header>
            <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 sm:px-6">
              {phase === 'input' && (
                <div className="mx-auto max-w-3xl space-y-4">
                  <p className="text-[13px] leading-relaxed text-[#8d8d93]">Paste a job description, scan a public job link, or list skills. You get a transparent, evidence-linked fit score for Yash, including the gaps.</p>
                  <InputPanel key={initTab + linkUrl + jdText.length} onAnalyze={(i) => { setLink(null); void analyze(i); }} onScan={scan} disabled={false} hint={hint} initialTab={initTab} initialUrl={linkUrl} initialText={jdText} />
                </div>
              )}
              {phase === 'link' && (
                <div className="mx-auto max-w-3xl">
                  <LinkFlow url={linkUrl} reduced={reduced} onResolved={resolved} onBack={() => { setInitTab('url'); setPhase('input'); }} onPaste={() => { setInitTab('jd'); setPhase('input'); }} />
                </div>
              )}
              {phase === 'running' && result && (
                <div className="mx-auto max-w-3xl">
                  <Pipeline agents={result.agents} totalMs={result.totalMs} reduced={reduced} onDone={done} link={link} />
                </div>
              )}
              {phase === 'report' && result && (
                <Report result={result} reduced={reduced} onAskCopilot={askCopilot} onReset={reset} />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
