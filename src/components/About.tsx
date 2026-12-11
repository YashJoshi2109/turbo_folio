import Reveal, { SectionHead } from './Reveal';
import { approach, capabilities, careerMetrics, profile } from '@/lib/content';

export default function About() {
  return (
    <>
      <section id="about" className="section">
        <SectionHead n="01" kicker="About" title="The person behind the models" />
        <div className="grid gap-12 md:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <p className="kicker mb-4">Causal AI / GenAI agents / MLOps</p>
            <p className="font-display text-3xl font-extrabold uppercase leading-[1.05] md:text-4xl">
              From bank risk models to agents in production.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="space-y-5 text-lg leading-relaxed text-paper/80">
            <p>{profile.summary2}</p>
            <p>
              Six-plus years across Januz Universal, Larsen &amp; Toubro and UT Arlington&apos;s SEAR Lab: churn and
              limit-management models for banks in Finland and Germany, NLP and forecasting for a quantitative research
              desk, and causal AI, agents and MLOps for a national retail wireless business.
            </p>
            <div className="mt-6 grid gap-px overflow-hidden rounded-lg border border-line bg-line font-mono text-xs uppercase tracking-wider sm:grid-cols-2">
              <p className="bg-ink p-4"><span className="text-acid">Now</span> · M.Eng. Data Science, UT Arlington</p>
              <p className="bg-ink p-4"><span className="text-acid">Studying</span> · LLM evaluation methods</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="career" className="section !pt-0" aria-labelledby="career-h">
        <p className="kicker mb-3">Career in numbers · 2018 to today</p>
        <h2 id="career-h" className="font-display text-3xl font-extrabold uppercase leading-[1.05] md:text-5xl">Six years, measured.</h2>
        <ul className="mt-8 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-5">
          {careerMetrics.map((m, i) => (
            <li key={m.label} className="bg-ink p-5 transition-colors hover:bg-panel">
              <Reveal delay={(i % 5) * 0.05}>
                <p className="font-display text-4xl font-extrabold text-acid">{m.value}</p>
                <p className="mt-2 text-sm font-semibold leading-snug">{m.label}</p>
                <p className="mt-2 text-xs leading-relaxed text-mute">{m.note}</p>
                <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-mute">{m.where} · {m.year}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-mute">All figures from my résumé.</p>
      </section>

      <section id="capabilities" className="section !pt-0">
        <SectionHead n="02" kicker="What I can do" title="Six areas" />
        <ol className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-2">
          {capabilities.map((c, i) => (
            <li key={c.title} className="group bg-ink p-7 transition-colors hover:bg-panel md:p-9">
              <Reveal delay={(i % 2) * 0.08}>
                <span className="font-mono text-xs text-acid">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-3 text-xl font-semibold leading-snug md:text-2xl">{c.title}</h3>
                <p className="mt-3 text-mute">{c.body}</p>
                <ul className="mt-5 flex flex-wrap gap-2">
                  {c.tags.map((t) => (
                    <li key={t} className="chip">{t}</li>
                  ))}
                </ul>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <section id="approach" className="section !pt-0">
        <SectionHead n="03" kicker="How I work" title="How I work" />
        <div className="space-y-px overflow-hidden rounded-xl border border-line bg-line">
          {approach.map((a, i) => (
            <Reveal key={a.title} className="grid gap-6 bg-ink p-7 md:grid-cols-[120px_1.2fr_1fr] md:p-10">
              <span className="font-display text-6xl font-extrabold text-acid/90">{String(i + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="font-display text-2xl font-extrabold uppercase">{a.title}</h3>
                <p className="mt-3 text-mute">{a.body}</p>
              </div>
              <ul className="space-y-2 font-mono text-xs uppercase tracking-wider text-paper/70">
                {a.points.map((p) => (
                  <li key={p}>— {p}</li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
