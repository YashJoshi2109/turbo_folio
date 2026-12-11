'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import LocalClock from '../LocalClock';
import Calendar from './Calendar';
import { profile } from '@/lib/content';
import { CONTACT_EMAIL_ENV, SCHEDULE, formatInTz, generateSlots, tzAbbrev } from '@/lib/schedule-config';
import { googleCalendarUrl, outlookCalendarUrl } from '@/lib/ics';

type Mode = 'you' | 'yash';
type Fields = { name: string; email: string; company: string; meetingType: string; link: string; message: string; consent: boolean; website: string };
type Errors = Partial<Record<keyof Fields, string>>;
type Done = { ref: string; confirmationSent: boolean; ics: string; startMs: number; duration: number; type: string };
type Phase = { kind: 'idle' | 'submitting' | 'error' | 'unavailable'; msg?: string };

const CONTACT = CONTACT_EMAIL_ENV || profile.email;
const EMAIL_RE = /^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;
const initial: Fields = { name: '', email: '', company: '', meetingType: SCHEDULE.meetingTypes[0], link: '', message: '', consent: false, website: '' };

function validate(f: Fields): Errors {
  const e: Errors = {};
  if (!f.name.trim()) e.name = 'Please enter your name.';
  else if (f.name.length > 120) e.name = 'Max 120 characters.';
  if (!f.email.trim()) e.email = 'Please enter your email.';
  else if (!EMAIL_RE.test(f.email.trim())) e.email = 'That email address does not look right.';
  if (f.company.length > 120) e.company = 'Max 120 characters.';
  if (f.message.length > 2000) e.message = `Max 2000 characters (${f.message.length}).`;
  if (f.link.trim()) {
    try {
      const u = new URL(f.link.trim());
      if (u.protocol !== 'http:' && u.protocol !== 'https:') throw 0;
      if (f.link.trim().length > 300) e.link = 'Max 300 characters.';
    } catch { e.link = 'Use a full http(s) link, or leave it empty.'; }
  }
  if (!f.consent) e.consent = 'Please tick the box so I can email you back.';
  return e;
}

const field = 'w-full border border-line bg-ink px-3 py-3 text-base text-paper outline-none transition-colors placeholder:text-mute/60 focus:border-acid min-h-[44px]';
const seg = (on: boolean) => `min-h-[44px] flex-1 border px-3 py-2 font-mono text-xs uppercase tracking-widest transition-colors ${on ? 'border-acid bg-acid text-ink' : 'border-line text-paper hover:border-acid hover:text-acid'}`;

export default function Scheduler() {
  const [now, setNow] = useState<number | null>(null);
  const [visitorTz, setVisitorTz] = useState<string>(SCHEDULE.timezone);
  const [mode, setMode] = useState<Mode>('you');
  const [date, setDate] = useState<string | null>(null);
  const [slot, setSlot] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(SCHEDULE.defaultDuration);
  const [f, setF] = useState<Fields>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof Fields, boolean>>>({});
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [done, setDone] = useState<Done | null>(null);
  const [note, setNote] = useState('');
  const timeHeading = useRef<HTMLHeadingElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setNow(Date.now());
    try { setVisitorTz(Intl.DateTimeFormat().resolvedOptions().timeZone || SCHEDULE.timezone); } catch { /* keep CT */ }
  }, []);

  const slots = useMemo(() => (date && now ? generateSlots(date, duration, now) : []), [date, duration, now]);
  const tz = mode === 'you' ? visitorTz : SCHEDULE.timezone;
  const sameZone = visitorTz === SCHEDULE.timezone;
  const errors = validate(f);
  const slotMs = slot ? Date.parse(slot) : null;
  const step = !date ? 1 : !slot ? 2 : 3;

  const time = (iso: string, zone = tz) => formatInTz(Date.parse(iso), zone, { hour: 'numeric', minute: '2-digit' });
  const longDay = (ms: number, zone: string) => formatInTz(ms, zone, { weekday: 'long', month: 'long', day: 'numeric' });

  function pickDate(iso: string) {
    setDate(iso);
    setSlot(null);
    setNote('');
    setTimeout(() => timeHeading.current?.focus(), 0);
  }
  function pickDuration(d: number) {
    setDuration(d);
    if (slot && date && now && !generateSlots(date, d, now).includes(slot)) {
      setSlot(null);
      setNote('That time does not fit the new length. Please pick another.');
    }
  }
  function pickSlot(iso: string) {
    setSlot(iso);
    setNote('');
    setTimeout(() => nameInput.current?.focus(), 0);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched({ name: true, email: true, company: true, link: true, message: true, consent: true });
    if (Object.keys(errors).length || !slot) {
      if (!slot) setPhase({ kind: 'error', msg: 'Please choose a date and time first.' });
      return;
    }
    setPhase({ kind: 'submitting' });
    try {
      const res = await fetch('/api/book', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name.trim(), email: f.email.trim(), company: f.company.trim(), meetingType: f.meetingType,
          link: f.link.trim(), message: f.message.trim(), consent: f.consent, website: f.website,
          start: slot, duration, tz: visitorTz,
        }),
      });
      const d = await res.json().catch(() => null);
      if (res.ok && d?.ok) {
        setDone({ ref: d.ref, confirmationSent: !!d.confirmationSent, ics: d.ics || '', startMs: Date.parse(slot), duration, type: f.meetingType });
        setPhase({ kind: 'idle' });
        setTimeout(() => doneRef.current?.focus(), 0);
      } else if (res.status === 503) {
        setPhase({ kind: 'unavailable', msg: d?.error || 'Email booking is unavailable right now.' });
      } else {
        setPhase({ kind: 'error', msg: d?.error || 'Something went wrong. Please try again.' });
      }
    } catch {
      setPhase({ kind: 'unavailable', msg: 'Network problem. You can email me directly instead.' });
    }
  }

  function reset() {
    setDone(null);
    setSlot(null);
    setDate(null);
    setF(initial);
    setTouched({});
    setPhase({ kind: 'idle' });
  }

  const mailto = useMemo(() => {
    const when = slotMs ? `${longDay(slotMs, SCHEDULE.timezone)}, ${time(slot!, SCHEDULE.timezone)} ${tzAbbrev(slotMs, SCHEDULE.timezone)}` : 'a time that works';
    return `mailto:${CONTACT}?subject=${encodeURIComponent('Call request')}&body=${encodeURIComponent(`Hi Yash, I would like to schedule a ${duration}-minute call on ${when}.\n\nName: ${f.name}\nCompany: ${f.company}\n`)}`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, duration, f.name, f.company]);

  if (done) return <Success d={done} tzLocal={visitorTz} headingRef={doneRef} onReset={reset} />;

  const err = (k: keyof Fields) => (touched[k] ? errors[k] : undefined);
  const bind = (k: keyof Fields) => ({
    id: `f-${k}`,
    'aria-invalid': !!err(k) || undefined,
    'aria-describedby': err(k) ? `e-${k}` : undefined,
    onBlur: () => setTouched((t) => ({ ...t, [k]: true })),
  });
  const Err = ({ k }: { k: keyof Fields }) => (err(k) ? <p id={`e-${k}`} className="mt-1 font-mono text-xs text-red-400">{err(k)}</p> : null);
  const col = 'min-w-0 border border-line bg-panel p-5 md:p-6';

  return (
    <div>
      <ol className="mb-6 grid grid-cols-3 gap-2 font-mono text-[11px] uppercase tracking-widest lg:hidden" aria-label="Progress">
        {['Date', 'Time', 'Details'].map((l, i) => (
          <li key={l} aria-current={step === i + 1 ? 'step' : undefined} className={`border-t-2 pt-2 ${step > i + 1 ? 'border-acid text-acid' : step === i + 1 ? 'border-paper text-paper' : 'border-line text-mute'}`}>
            {i + 1}. {l}{step > i + 1 ? ' ✓' : ''}
          </li>
        ))}
      </ol>

      {!now ? (
        <div className={`${col} text-mute`} role="status">Loading calendar...</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)_minmax(0,380px)] lg:items-start">
          {/* 1. date */}
          <section className={col} aria-labelledby="s1">
            <p className="kicker mb-1">Step 1</p>
            <h2 id="s1" className="mb-4 font-display text-2xl font-extrabold">Pick a day</h2>
            <Calendar nowMs={now} duration={duration} selected={date} onSelect={pickDate} />
          </section>

          {/* 2. time */}
          <section className={`${col} ${date ? '' : 'hidden lg:block'}`} aria-labelledby="s2">
            <p className="kicker mb-1">Step 2</p>
            <h2 id="s2" ref={timeHeading} tabIndex={-1} className="mb-1 font-display text-2xl font-extrabold outline-none">Pick a time</h2>
            {!date ? (
              <p className="text-mute">Choose a day first.</p>
            ) : (
              <>
                <p className="mb-4 font-mono text-xs text-mute">{longDay(Date.parse(date + 'T18:00:00Z'), 'UTC')}</p>
                <div className="mb-4">
                  <p className="kicker mb-2" id="dur-l">Length</p>
                  <div className="flex gap-2" role="group" aria-labelledby="dur-l">
                    {SCHEDULE.durations.map((d) => (
                      <button key={d} type="button" aria-pressed={duration === d} className={seg(duration === d)} onClick={() => pickDuration(d)}>{d} min</button>
                    ))}
                  </div>
                </div>
                <div className="mb-4">
                  <p className="kicker mb-2" id="tz-l">Show times in</p>
                  <div className="flex flex-col gap-2 sm:flex-row" role="group" aria-labelledby="tz-l">
                    <button type="button" aria-pressed={mode === 'you'} className={seg(mode === 'you')} onClick={() => setMode('you')}>
                      Your time ({tzAbbrev(now, visitorTz)})
                    </button>
                    <button type="button" aria-pressed={mode === 'yash'} className={seg(mode === 'yash')} onClick={() => setMode('yash')}>
                      Yash&apos;s time ({tzAbbrev(now, SCHEDULE.timezone)})
                    </button>
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-mute">
                    {mode === 'you' ? `Auto-detected: ${visitorTz.replace(/_/g, ' ')}.` : 'Dallas, Texas.'} Dallas now: <LocalClock className="text-paper" />
                  </p>
                </div>
                {note && <p className="mb-3 font-mono text-xs text-acid" role="status">{note}</p>}
                {slots.length === 0 ? (
                  <p className="text-mute" role="status">No times left this day. Try another one.</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3" aria-label="Available start times">
                    {slots.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          aria-pressed={slot === s}
                          onClick={() => pickSlot(s)}
                          className={`min-h-[44px] w-full border px-2 py-2 font-mono text-sm tabular-nums transition-colors ${slot === s ? 'border-acid bg-acid font-bold text-ink' : 'border-line bg-ink text-paper hover:border-acid hover:text-acid'}`}
                        >
                          {time(s)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {slot && slotMs && (
                  <div className="mt-4 border-t border-line pt-3 font-mono text-xs leading-relaxed" aria-live="polite">
                    <p className="text-paper">Selected: {time(slot, SCHEDULE.timezone)} – {formatInTz(slotMs + duration * 60000, SCHEDULE.timezone, { hour: 'numeric', minute: '2-digit' })} {tzAbbrev(slotMs, SCHEDULE.timezone)} (Yash)</p>
                    {!sameZone && <p className="text-mute">= {longDay(slotMs, visitorTz)}, {time(slot, visitorTz)} {tzAbbrev(slotMs, visitorTz)} (you)</p>}
                  </div>
                )}
              </>
            )}
          </section>

          {/* 3. details */}
          <section className={`${col} ${slot ? '' : 'hidden lg:block'}`} aria-labelledby="s3">
            <p className="kicker mb-1">Step 3</p>
            <h2 id="s3" className="mb-1 font-display text-2xl font-extrabold">Your details</h2>
            {!slot ? (
              <p className="text-mute">Choose a time to continue.</p>
            ) : (
              <form onSubmit={submit} noValidate className="mt-4 space-y-4" aria-describedby="book-status">
                <div>
                  <label htmlFor="f-name" className="kicker">Name</label>
                  <input {...bind('name')} ref={nameInput} className={field} autoComplete="name" required maxLength={140} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
                  <Err k="name" />
                </div>
                <div>
                  <label htmlFor="f-email" className="kicker">Email</label>
                  <input {...bind('email')} type="email" className={field} autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
                  <Err k="email" />
                </div>
                <div>
                  <label htmlFor="f-company" className="kicker">Company</label>
                  <input {...bind('company')} className={field} autoComplete="organization" maxLength={140} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />
                  <Err k="company" />
                </div>
                <div>
                  <label htmlFor="f-meetingType" className="kicker">Meeting type</label>
                  <select {...bind('meetingType')} className={field} value={f.meetingType} onChange={(e) => setF({ ...f, meetingType: e.target.value })}>
                    {SCHEDULE.meetingTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="f-link" className="kicker">Role or job link (optional)</label>
                  <input {...bind('link')} type="url" inputMode="url" className={field} placeholder="https://" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
                  <Err k="link" />
                </div>
                <div>
                  <label htmlFor="f-message" className="kicker">Message or agenda (optional)</label>
                  <textarea {...bind('message')} rows={4} className={`${field} resize-y`} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
                  <p className="mt-1 text-right font-mono text-[11px] text-mute">{f.message.length}/2000</p>
                  <Err k="message" />
                </div>
                <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
                  <label>Website<input tabIndex={-1} autoComplete="off" name="website" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label>
                </div>
                <div>
                  <label className="flex min-h-[44px] items-start gap-3 text-sm text-mute">
                    <input {...bind('consent')} type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-[#d6ff3f]" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} />
                    <span>I agree to be emailed about this request. My details are used only to reply and are not stored on this site.</span>
                  </label>
                  <Err k="consent" />
                </div>

                <button type="submit" disabled={phase.kind === 'submitting'} className="btn btn-primary min-h-[44px] w-full disabled:opacity-60">
                  {phase.kind === 'submitting' ? 'Sending request...' : 'Request this time'}
                </button>
                <p className="font-mono text-[11px] leading-relaxed text-mute">
                  This is a request, not an instant booking. Yash confirms by email, and the time is not held until he does.
                </p>
                <div id="book-status" aria-live="polite" role="status">
                  {phase.kind === 'error' && <p className="border border-red-400/50 p-3 text-sm text-red-300">{phase.msg}</p>}
                  {phase.kind === 'unavailable' && (
                    <p className="border border-red-400/50 p-3 text-sm text-red-300">
                      {phase.msg} <a className="underline decoration-acid underline-offset-4" href={mailto}>Email me this request instead</a>.
                    </p>
                  )}
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function Success({ d, tzLocal, headingRef, onReset }: { d: Done; tzLocal: string; headingRef: React.RefObject<HTMLHeadingElement | null>; onReset: () => void }) {
  const end = d.startMs + d.duration * 60000;
  const title = `${d.type}: Yash Joshi (requested)`;
  const details = `Requested via portfolio scheduler, ref ${d.ref}. Not confirmed until Yash replies by email.`;
  const g = googleCalendarUrl({ startMs: d.startMs, endMs: end, title, details });
  const o = outlookCalendarUrl({ startMs: d.startMs, endMs: end, title, details });
  const icsHref = useMemo(() => (d.ics ? URL.createObjectURL(new Blob([d.ics], { type: 'text/calendar;charset=utf-8' })) : ''), [d.ics]);
  useEffect(() => () => { if (icsHref) URL.revokeObjectURL(icsHref); }, [icsHref]);
  const fmt = (zone: string) => `${formatInTz(d.startMs, zone, { weekday: 'long', month: 'long', day: 'numeric' })}, ${formatInTz(d.startMs, zone, { hour: 'numeric', minute: '2-digit' })} to ${formatInTz(end, zone, { hour: 'numeric', minute: '2-digit' })} ${tzAbbrev(d.startMs, zone)}`;
  const btn = 'inline-flex min-h-[44px] items-center justify-center border border-line px-4 py-2 font-mono text-xs uppercase tracking-widest text-paper transition-colors hover:border-acid hover:text-acid';
  return (
    <section className="mx-auto max-w-2xl border border-acid/60 bg-panel p-6 md:p-8" aria-labelledby="done-h">
      <p className="kicker text-acid">Request sent · ref {d.ref}</p>
      <h2 id="done-h" ref={headingRef} tabIndex={-1} className="mt-2 font-display text-3xl font-extrabold outline-none">Request received</h2>
      <p className="mt-3 text-mute">
        This is a request, not a confirmed booking. Yash replies by email to confirm or suggest another time, and nothing is held until he does.
        {d.confirmationSent && ' A confirmation email is on its way to you.'}
      </p>
      <dl className="mt-6 space-y-3 border-y border-line py-4 font-mono text-sm">
        <div><dt className="kicker">What</dt><dd>{d.type}, {d.duration} min</dd></div>
        <div><dt className="kicker">Yash&apos;s time</dt><dd>{fmt(SCHEDULE.timezone)}</dd></div>
        {tzLocal !== SCHEDULE.timezone && <div><dt className="kicker">Your time</dt><dd>{fmt(tzLocal)}</dd></div>}
      </dl>
      <p className="kicker mt-6 mb-2">Add as a tentative event</p>
      <div className="flex flex-wrap gap-2">
        <a href={g} target="_blank" rel="noopener noreferrer" className={btn}>Add to Google Calendar ↗</a>
        <a href={o} target="_blank" rel="noopener noreferrer" className={btn}>Add to Outlook ↗</a>
        {icsHref && <a href={icsHref} download={`call-with-yash-${d.ref}.ics`} className={btn}>Download .ics</a>}
      </div>
      <button type="button" onClick={onReset} className="mt-8 font-mono text-xs uppercase tracking-widest text-mute underline underline-offset-4 hover:text-acid">Request another time</button>
    </section>
  );
}
