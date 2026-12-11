'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { AnalyzeInput, MatchResult } from '@/lib/recruiter/types';
import Launcher from './Launcher';
import WindowFrame from '../WindowFrame';
import InputPanel from './InputPanel';
import Pipeline, { type LinkInfo } from './Pipeline';
import LinkFlow from './LinkFlow';
import Report from './Report';

type Phase = 'input' | 'link' | 'running' | 'report';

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
  const [minimized, setMinimized] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(false);

  useEffect(() => { setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches); }, []);

  const openDialog = useCallback(() => {
    if (openRef.current) return;
    openRef.current = true;
    setMinimized(false);
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    openRef.current = false;
    setOpen(false);
    setMinimized(false);
  }, []);

  useEffect(() => {
    const on = () => { if (openRef.current) setMinimized(false); else openDialog(); };
    window.addEventListener('recruiter:open', on);
    return () => window.removeEventListener('recruiter:open', on);
  }, [openDialog]);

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
    if (window.innerWidth < 768) close();
    else setMinimized(true);
    setTimeout(() => window.dispatchEvent(new CustomEvent('copilot:open', { detail: { match, query: 'how can Yash help with this role' } })), 50);
  };

  return (
    <>
      <Launcher open={open && !minimized} onOpen={() => (open ? setMinimized(false) : openDialog())} />
      <WindowFrame
        open={open}
        titleId="rm-title"
        title="Recruiter Match"
        subtitle="role fit report"
        onClose={close}
        defaultSize={{ w: 980, h: 680 }}
        minSize={{ w: 520, h: 420 }}
        maxFrac={{ w: 0.92, h: 0.86 }}
        storageKey="recruiter"
        minimized={minimized}
        onMinimizedChange={setMinimized}
        status={phase === 'running' || phase === 'link' ? 'analyzing…' : phase === 'report' ? 'report ready' : null}
        dockIndex={1}
        autoFocusSelector="[role=tab][aria-selected=true], textarea"
        footerHint={
          <>
            <span>Transparent, evidence-linked fit score</span>
            <span>Esc close · drag title to move · double-click to maximize</span>
          </>
        }
      >
        <div className="rm-dialog flex min-h-0 flex-1 flex-col">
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
      </WindowFrame>
    </>
  );
}
