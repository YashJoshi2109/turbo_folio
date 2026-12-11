'use client';

import { motion } from 'framer-motion';
import TourButton from './TourButton';
import { heroStats, marquee, profile } from '@/lib/content';

const ease = [0.22, 1, 0.36, 1] as const;

export default function Hero() {
  const loop = [...marquee, ...marquee];
  return (
    <section id="home" className="relative flex min-h-screen flex-col justify-between overflow-hidden pt-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'linear-gradient(#ecebe4 1px, transparent 1px), linear-gradient(90deg, #ecebe4 1px, transparent 1px)', backgroundSize: '64px 64px', maskImage: 'radial-gradient(ellipse at 30% 40%, #000, transparent 70%)' }}
      />
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-5 py-16 md:px-8">
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }} className="mb-8 inline-flex w-fit items-center gap-3 rounded-full border border-line px-4 py-2 font-mono text-[11px] uppercase tracking-wider text-mute">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-acid opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-acid" />
          </span>
          {profile.status}
        </motion.p>

        <h1 className="display text-[clamp(3.5rem,13vw,10.5rem)]">
          {['Yash', 'Joshi'].map((w, i) => (
            <span key={w} className="block overflow-hidden">
              <motion.span
                className={`block ${i ? 'text-acid' : ''}`}
                initial={{ y: '105%' }}
                animate={{ y: 0 }}
                transition={{ duration: 0.9, delay: 0.1 + i * 0.12, ease }}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </h1>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.5, ease }} className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="kicker mb-4">Data Scientist / ML Engineer / GenAI</p>
            <p className="max-w-xl text-lg leading-relaxed text-paper/90 md:text-xl">{profile.summary}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href={profile.resume} target="_blank" rel="noreferrer" className="btn btn-primary">
                Download résumé
              </a>
              <a href="#work" className="btn">View work</a>
              <TourButton className="btn">▶ Watch it get built</TourButton>
              <a href={profile.github} target="_blank" rel="noreferrer" className="btn">GitHub</a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer" className="btn">LinkedIn</a>
            </div>
            <form
              className="mt-8 max-w-xl"
              onSubmit={(e) => {
                e.preventDefault();
                const q = String(new FormData(e.currentTarget).get('q') || '').trim();
                window.dispatchEvent(new CustomEvent('copilot:open', { detail: { query: q || undefined } }));
              }}
            >
              <label htmlFor="hero-ask" className="kicker mb-2 block">Ask the copilot <span className="hidden sm:inline">· retrieval over my résumé &amp; case studies</span></label>
              <div className="flex items-center gap-3 border border-line bg-panel px-4 py-3 font-mono text-sm focus-within:border-acid">
                <span className="shrink-0 text-acid" aria-hidden><span className="hidden sm:inline">visitor@yashjoshi.dev:</span>~$</span>
                <input id="hero-ask" name="q" autoComplete="off" placeholder="who is yash joshi" className="min-w-0 flex-1 bg-transparent text-paper outline-none placeholder:text-mute/60" />
                <button type="submit" className="shrink-0 text-xs uppercase tracking-widest text-mute hover:text-acid">Run ↵</button>
              </div>
            </form>
          </div>
          <dl className="grid grid-cols-2 gap-5 sm:grid-cols-4 md:grid-cols-1">
            {heroStats.map((s) => (
              <div key={s.value} className="border-l border-acid/60 pl-4">
                <dt className="font-display text-4xl font-extrabold">{s.value}</dt>
                <dd className="mt-1 text-sm text-mute">{s.label}</dd>
              </div>
            ))}
          </dl>
        </motion.div>
      </div>

      <div className="relative overflow-hidden border-y border-line py-4" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 whitespace-nowrap font-display text-2xl font-extrabold uppercase text-paper/80">
          {loop.map((m, i) => (
            <span key={i} className="flex items-center gap-10">
              {m}
              <span className="text-acid">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
