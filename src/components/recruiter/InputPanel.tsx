'use client';
import { useRef, useState } from 'react';
import type { AnalyzeInput } from '@/lib/recruiter/types';
import { SAMPLES } from './samples';

const MAX = 20000;
type Tab = 'jd' | 'url' | 'skills';
const TABS: { id: Tab; label: string }[] = [
  { id: 'jd', label: 'Job description' },
  { id: 'url', label: 'Job link' },
  { id: 'skills', label: 'Skills' },
];

type JdResp = { ok: true; text: string; title?: string; host?: string; chars: number } | { ok: false; error: string; message?: string };

const field = 'w-full rounded-sm border border-[#26262a] bg-[#0b0b0c] px-3 py-2 font-mono text-[13px] text-[#ecebe4] placeholder:text-[#8d8d93]/70 focus:border-[#d6ff3f] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#d6ff3f]';

export default function InputPanel({ onAnalyze, onScan, disabled, hint, initialTab = 'jd', initialUrl = '', initialText = '' }: { onAnalyze: (i: AnalyzeInput) => void; onScan: (url: string) => void; disabled: boolean; hint?: string | null; initialTab?: Tab; initialUrl?: string; initialText?: string }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [text, setText] = useState(initialText);
  const [sample, setSample] = useState<string | null>(null);
  const [url, setUrl] = useState(initialUrl);
  const [urlErr, setUrlErr] = useState<{ code: string; msg: string } | null>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [warn, setWarn] = useState<string | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const addSkills = (raw: string) => {
    const parts = raw.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    setSkills((cur) => {
      const seen = new Set(cur.map((s) => s.toLowerCase()));
      const next = [...cur];
      for (const p of parts) if (!seen.has(p.toLowerCase()) && next.length < 60) { seen.add(p.toLowerCase()); next.push(p.slice(0, 40)); }
      return next;
    });
    setDraft('');
  };

  const submit = () => {
    if (disabled) return;
    setWarn(null);
    if (tab === 'jd') {
      if (text.trim().length < 40) return setWarn('Paste a fuller job description (at least a few lines) or pick a sample. Short snippets give unreliable scores.');
      onAnalyze({ text: text.trim(), mode: 'jd', title: sample ?? undefined });
    } else if (tab === 'skills') {
      const all = [...skills, ...draft.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean)];
      if (!all.length) return setWarn('Add at least one skill, e.g. "Python, PyTorch, RAG, AWS".');
      onAnalyze({ text: all.join(', '), mode: 'skills' });
    } else {
      scan();
    }
  };

  const scan = () => {
    setUrlErr(null);
    setWarn(null);
    let u = url.trim();
    if (!u) return setUrlErr({ code: 'empty', msg: 'Paste a link to a public job posting.' });
    if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
    onScan(u);
  };

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const n = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length;
    setTab(TABS[n].id);
    tabRefs.current[n]?.focus();
  };

  return (
    <div
      onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); submit(); } }}
      className="space-y-4"
    >
      <div role="tablist" aria-label="Input type" className="flex flex-wrap gap-1 border-b border-[#26262a]">
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => { tabRefs.current[i] = el; }}
            role="tab"
            id={`rm-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`rm-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onTabKey(e, i)}
            className={`min-h-[44px] px-3 font-mono text-[12px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f] ${tab === t.id ? 'border-b-2 border-[#d6ff3f] text-[#d6ff3f]' : 'border-b-2 border-transparent text-[#8d8d93] hover:text-[#ecebe4]'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'jd' && (
        <div role="tabpanel" id="rm-panel-jd" aria-labelledby="rm-tab-jd" className="space-y-3">
          <label htmlFor="rm-jd" className="sr-only">Job description text</label>
          <textarea
            id="rm-jd"
            value={text}
            maxLength={MAX}
            onChange={(e) => { setText(e.target.value); setSample(null); }}
            placeholder="Paste the full job description here..."
            className={`${field} min-h-[160px] resize-y leading-relaxed`}
            rows={8}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8d8d93]">
            <span className="tabular-nums" aria-live="polite">{text.length.toLocaleString()} / {MAX.toLocaleString()} chars</span>
            <span>Try a sample (synthetic, not real postings):</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {SAMPLES.map((s) => (
              <button key={s.id} type="button" onClick={() => { setText(s.text); setSample(s.title); setWarn(null); }} className="min-h-[36px] rounded-sm border border-[#26262a] px-2.5 font-mono text-[11px] text-[#ecebe4] hover:border-[#d6ff3f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">
                {s.label}
              </button>
            ))}
            {text && <button type="button" onClick={() => { setText(''); setSample(null); }} className="min-h-[36px] px-2.5 font-mono text-[11px] text-[#8d8d93] underline hover:text-[#ecebe4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">Clear</button>}
          </div>
          {sample && <p className="text-[11px] text-[#f0c14a]">Sample job description: synthetic text written for demonstration.</p>}
        </div>
      )}

      {tab === 'url' && (
        <div role="tabpanel" id="rm-panel-url" aria-labelledby="rm-tab-url" className="space-y-3">
          <label htmlFor="rm-url" className="block text-[12px] text-[#8d8d93]">Link to a public job posting</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="rm-url"
              type="url"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); scan(); } }}
              placeholder="https://company.com/careers/data-scientist"
              className={`${field} min-h-[44px] flex-1`}
              aria-describedby={urlErr ? 'rm-url-err' : undefined}
              aria-invalid={!!urlErr}
            />
            <button type="button" onClick={() => scan()} disabled={disabled} className="min-h-[44px] rounded-sm border border-[#d6ff3f]/60 px-4 font-mono text-[12px] text-[#d6ff3f] hover:bg-[#d6ff3f]/10 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">
              Scan
            </button>
          </div>
          <div aria-live="polite">
            {urlErr && (
              <p id="rm-url-err" role="alert" className="rounded-sm border border-[#ff6b5e]/40 bg-[#ff6b5e]/5 p-3 text-[12px] leading-relaxed text-[#ecebe4]">
                {urlErr.msg}
                {urlErr.code === 'login_wall' && (
                  <button type="button" onClick={() => setTab('jd')} className="ml-2 underline text-[#d6ff3f]">Open paste tab</button>
                )}
              </p>
            )}
          </div>
        </div>
      )}

      {tab === 'skills' && (
        <div role="tabpanel" id="rm-panel-skills" aria-labelledby="rm-tab-skills" className="space-y-3">
          <label htmlFor="rm-skills" className="block text-[12px] text-[#8d8d93]">Skills the role needs (comma or newline separated, Enter to add)</label>
          <div className="flex flex-wrap gap-1.5 rounded-sm border border-[#26262a] bg-[#0b0b0c] p-2 focus-within:border-[#d6ff3f]">
            {skills.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 rounded-sm border border-[#26262a] bg-[#131315] px-2 py-1 text-[12px] text-[#ecebe4]">
                {s}
                <button type="button" aria-label={`Remove ${s}`} onClick={() => setSkills((c) => c.filter((x) => x !== s))} className="min-h-[20px] min-w-[20px] text-[#8d8d93] hover:text-[#ff6b5e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">×</button>
              </span>
            ))}
            <input
              id="rm-skills"
              value={draft}
              onChange={(e) => { const v = e.target.value; if (/[,\n;]/.test(v)) addSkills(v); else setDraft(v); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && draft.trim()) { e.preventDefault(); addSkills(draft); }
                else if (e.key === 'Backspace' && !draft && skills.length) setSkills((c) => c.slice(0, -1));
              }}
              onBlur={() => draft.trim() && addSkills(draft)}
              onPaste={(e) => { const t = e.clipboardData.getData('text'); if (/[,\n;]/.test(t)) { e.preventDefault(); addSkills(t); } }}
              placeholder={skills.length ? '' : 'Python, PyTorch, RAG, AWS'}
              className="min-h-[32px] min-w-[120px] flex-1 bg-transparent px-1 font-mono text-[13px] text-[#ecebe4] placeholder:text-[#8d8d93]/70 focus:outline-none"
            />
          </div>
          <button type="button" onClick={() => addSkills('Python, PyTorch, RAG, AWS')} className="font-mono text-[11px] text-[#8d8d93] underline hover:text-[#ecebe4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">Example: Python, PyTorch, RAG, AWS</button>
        </div>
      )}

      {(warn || hint) && <p role="alert" className="text-[12px] leading-relaxed text-[#f0c14a]">{warn || hint}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={submit}
          disabled={disabled}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-sm bg-[#d6ff3f] px-5 font-mono text-[13px] font-bold text-[#0b0b0c] hover:brightness-110 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ecebe4]"
        >
          {tab === 'url' ? 'Scan and analyze' : 'Analyze fit'}
          <kbd className="hidden rounded-sm border border-[#0b0b0c]/30 px-1 text-[10px] font-normal sm:inline">⌘↵</kbd>
        </button>
        <span className="sr-only">Press Command or Control plus Enter to analyze.</span>
      </div>
      <p className="text-[11px] leading-relaxed text-[#8d8d93]">
        Analysis runs in your browser. Job links are fetched by this site&apos;s server only to read the public page; nothing is stored.
      </p>
    </div>
  );
}
