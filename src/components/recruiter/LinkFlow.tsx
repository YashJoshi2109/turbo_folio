'use client';
import { useEffect, useRef, useState } from 'react';
import { RawReport, Stepper, GATE_IDS, FETCH_IDS, type LinkInfo, type SafetyItem, type Stage, type Step } from './Pipeline';

type Resp = {
  ok: boolean; verdict?: string; error?: string; message?: string; safeHost?: string; host?: string; title?: string; chars?: number; text?: string;
  precheckToken?: string; safety?: SafetyItem[]; stages?: Stage[];
};

const EXPLAIN: Record<string, string> = {
  login_wall: 'Job boards that require sign-in (LinkedIn, Workday and similar) cannot be read by a server. Open the posting, copy the description and paste it in the Job description tab.',
  rate_limited: 'Too many link scans in a short time. Please retry in a little while, or paste the text now.',
  fetch_failed: 'The page could not be fetched. Paste the job description text instead.',
};

const post = async (body: object): Promise<Resp> => {
  const r = await fetch('/api/jd', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return (await r.json()) as Resp;
};

type View = { gate: Step; fetch: Step; extract: Step; fail: string | null };

export default function LinkFlow({ url, reduced, onResolved, onBack, onPaste }: {
  url: string; reduced: boolean;
  onResolved: (r: { text: string; title?: string; url: string; link: LinkInfo }) => void;
  onBack: () => void; onPaste: () => void;
}) {
  const init: View = {
    gate: { key: 'gate', label: 'Safety gate', status: 'active', note: 'Checking the link before anything is fetched', rows: [], rowsShown: 0 },
    fetch: { key: 'fetch', label: 'Fetch', status: 'pending', rows: [], rowsShown: 0 },
    extract: { key: 'extract', label: 'Extract', status: 'pending' },
    fail: null,
  };
  const [v, setV] = useState<View>(init);
  const [raw, setRaw] = useState<unknown[]>([]);
  const started = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reduced ? 0 : ms));
    const patch = (k: 'gate' | 'fetch' | 'extract', p: Partial<Step>) => alive.current && setV((s) => ({ ...s, [k]: { ...s[k], ...p } }));
    const reveal = async (k: 'gate' | 'fetch', rows: SafetyItem[]) => {
      for (let i = 1; i <= rows.length; i++) { await wait(170); patch(k, { rows, rowsShown: i }); }
    };
    const fail = (k: 'gate' | 'fetch', msg: string) => { patch(k, { status: 'fail' }); alive.current && setV((s) => ({ ...s, fail: msg })); };
    const msgFor = (j: Resp, hasBad: boolean) => (j.error && EXPLAIN[j.error]) || (hasBad ? '' : j.message) || (hasBad ? '' : EXPLAIN.fetch_failed);

    (async () => {
      const rawAcc: unknown[] = [];
      try {
        const pre = await post({ url, precheck: true });
        rawAcc.push(pre); setRaw([...rawAcc]);
        const gateRows = (pre.safety ?? []).filter((s) => GATE_IDS.includes(s.id));
        await reveal('gate', gateRows);
        const bad = (pre.safety ?? []).find((s) => !s.ok);
        if (!pre.ok || pre.verdict === 'blocked' || bad) {
          patch('gate', { rows: pre.safety ?? [], rowsShown: (pre.safety ?? []).length });
          return fail('gate', `${bad ? `Blocked at "${bad.label}": ${bad.detail} ` : ''}${msgFor(pre, !!bad)} The link was stopped by the safety gate before any page was fetched.`);
        }
        patch('gate', { status: 'done', ms: (pre.stages ?? []).find((s) => s.id === 'safety')?.ms ?? gateRows.reduce((a, r) => a + r.ms, 0), note: `${gateRows.length} checks passed for ${pre.safeHost ?? 'host'}` });
        patch('fetch', { status: 'active', note: 'Fetching the public page' });
        const full = await post({ url, precheckToken: pre.precheckToken });
        rawAcc.push(full); setRaw([...rawAcc]);
        const fetchRows = (full.safety ?? []).filter((s) => FETCH_IDS.includes(s.id));
        await reveal('fetch', fetchRows);
        const bad2 = (full.safety ?? []).find((s) => !s.ok);
        if (!full.ok || bad2 || !full.text) {
          return fail('fetch', `${bad2 ? `Failed at "${bad2.label}": ${bad2.detail} ` : ''}${msgFor(full, !!bad2)}`);
        }
        const st = (id: string) => full.stages?.find((s) => s.id === id);
        patch('fetch', { status: 'done', ms: st('fetch')?.ms, note: st('fetch')?.note });
        patch('extract', { status: 'active' });
        await wait(250);
        patch('extract', { status: 'done', ms: st('extract')?.ms, note: `${(full.chars ?? full.text.length).toLocaleString()} chars${full.title ? ` · ${full.title}` : ''}${full.host ? ` · ${full.host}` : ''}` });
        await wait(500);
        if (!alive.current) return;
        onResolved({
          text: full.text, title: full.title, url,
          link: { host: full.host, title: full.title, chars: full.chars ?? full.text.length, safety: full.safety ?? [], stages: full.stages ?? [], raw: rawAcc },
        });
      } catch {
        fail(v.gate.status === 'done' ? 'fetch' : 'gate', 'Network problem while contacting the link reader. Try again, or paste the job description text instead.');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const steps = [v.gate, v.fetch, v.extract];
  return (
    <section aria-labelledby="rm-link-h" className="space-y-4">
      <h3 id="rm-link-h" className="font-mono text-[13px] uppercase tracking-wide text-[#ecebe4]">Reading job link</h3>
      <Stepper steps={steps} total={12} />
      {v.fail && (
        <div role="alert" className="space-y-3 border border-[#ff6b5e]/50 bg-[#ff6b5e]/5 p-4 text-[13px] leading-relaxed text-[#ecebe4]">
          <p>{v.fail}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onPaste} className="min-h-[44px] rounded-sm bg-[#d6ff3f] px-4 font-mono text-[12px] font-bold text-[#0b0b0c] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ecebe4]">Paste the text instead</button>
            <button type="button" onClick={onBack} className="min-h-[44px] rounded-sm border border-[#26262a] px-4 font-mono text-[12px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d6ff3f]">Try another link</button>
          </div>
        </div>
      )}
      <RawReport raw={raw} />
    </section>
  );
}
