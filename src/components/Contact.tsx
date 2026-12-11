'use client';

import { FormEvent, useState } from 'react';
import { SectionHead } from './Reveal';
import { profile } from '@/lib/content';
import LocalClock from './LocalClock';

type Status = { kind: 'idle' | 'sending' | 'ok' | 'err'; msg?: string };

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setStatus({ kind: 'sending' });
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm({ name: '', email: '', message: '' });
        setStatus({ kind: 'ok', msg: 'Message sent. I will reply soon.' });
      } else {
        const d = await res.json().catch(() => null);
        setStatus({ kind: 'err', msg: d?.error || 'Could not send. Please email me directly.' });
      }
    } catch {
      setStatus({ kind: 'err', msg: 'Could not send. Please email me directly.' });
    }
  }

  const field = 'w-full border-b border-line bg-transparent py-3 text-lg outline-none transition-colors placeholder:text-mute/60 focus:border-acid';

  return (
    <section id="contact" className="section !pt-0">
      <SectionHead n="09" kicker="Say hello" title="Let's connect" />
      <div className="grid gap-14 md:grid-cols-2">
        <div>
          <a href={`mailto:${profile.email}`} className="block font-display text-[clamp(1.05rem,5.4vw,1.5rem)] font-extrabold leading-tight underline decoration-acid decoration-2 underline-offset-8 transition-colors hover:text-acid [overflow-wrap:anywhere] sm:text-3xl md:text-4xl">
            {profile.email}
          </a>
          <p className="mt-6 text-mute">Email is the fastest way to reach me. Based in {profile.location}.</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-line py-4 font-mono text-xs uppercase tracking-widest">
            <p className="flex items-center gap-2">
              <span aria-hidden className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-acid opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-acid" /></span>
              <span className="text-mute">Yash&apos;s time</span> <LocalClock withDate className="text-paper" />
            </p>
            <a href="/schedule" className="btn btn-primary min-h-[44px]">
              Book a call →
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3 font-mono text-xs uppercase tracking-widest">
            {[
              ['LinkedIn', profile.linkedin],
              ['GitHub', profile.github],
              ['Kaggle', profile.kaggle],
              ['Résumé (PDF)', profile.resume],
            ].map(([l, h]) => (
              <li key={l}><a href={h} target="_blank" rel="noreferrer" className="hover:text-acid">{l} ↗</a></li>
            ))}
          </ul>
        </div>

        <form onSubmit={submit} className="space-y-6" aria-describedby="form-status">
          <label className="block">
            <span className="kicker">Name</span>
            <input required autoComplete="name" className={field} placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </label>
          <label className="block">
            <span className="kicker">Email</span>
            <input required type="email" autoComplete="email" className={field} placeholder="you@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </label>
          <label className="block">
            <span className="kicker">Message</span>
            <textarea required rows={4} className={`${field} resize-none`} placeholder="What are you building?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </label>
          <button type="submit" disabled={status.kind === 'sending'} className="btn btn-primary disabled:opacity-50">
            {status.kind === 'sending' ? 'Sending…' : 'Send message'}
          </button>
          <p id="form-status" role="status" className={`font-mono text-xs ${status.kind === 'err' ? 'text-red-400' : 'text-acid'}`}>
            {status.msg}
          </p>
        </form>
      </div>
    </section>
  );
}
