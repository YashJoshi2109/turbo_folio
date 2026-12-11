import Reveal, { SectionHead } from './Reveal';
import { certifications, education, publications, skills } from '@/lib/content';

export default function Skills() {
  return (
    <>
      <section id="research" className="section !pt-0">
        <SectionHead n="07" kicker="Research" title="Publications" />
        <ul className="divide-y divide-line border-y border-line">
          {publications.map((p) => (
            <li key={p.link}>
              <Reveal>
                <a href={p.link} target="_blank" rel="noreferrer" className="group grid gap-3 py-8 transition-colors hover:bg-panel md:grid-cols-[100px_1fr_auto] md:px-4">
                  <span className="font-display text-3xl font-extrabold text-acid">{p.year}</span>
                  <span>
                    <span className="block text-xl font-semibold leading-snug">{p.title}</span>
                    <span className="mt-2 block font-mono text-xs uppercase tracking-wider text-mute">{p.venue}</span>
                  </span>
                  <span className="font-mono text-xs uppercase tracking-widest text-mute group-hover:text-acid">Read ↗</span>
                </a>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <section id="skills" className="section !pt-0">
        <SectionHead n="08" kicker="Skills & education" title="What I work with" />
        <div className="grid gap-10 md:grid-cols-2">
          {skills.map((s) => (
            <Reveal key={s.group}>
              <h3 className="kicker mb-4 text-acid">{s.group}</h3>
              <ul className="flex flex-wrap gap-2">
                {s.items.map((i) => (
                  <li key={i} className="rounded-md border border-line bg-panel px-3 py-1.5 text-sm">{i}</li>
                ))}
              </ul>
            </Reveal>
          ))}
          <Reveal>
            <h3 className="kicker mb-4 text-acid">Education</h3>
            {education.map((e) => (
              <div key={e.school}>
                <p className="font-semibold">{e.school}</p>
                <p className="text-mute">{e.degree}</p>
                <p className="font-mono text-xs uppercase tracking-wider text-mute">{e.period}</p>
              </div>
            ))}
            <h3 className="kicker mb-3 mt-8 text-acid">Certifications</h3>
            <ul className="space-y-1 text-sm text-mute">
              {certifications.map((c) => (
                <li key={c}>— {c}</li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>
    </>
  );
}
