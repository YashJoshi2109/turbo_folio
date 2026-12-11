import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { projects, getProject } from '@/lib/projects';
import { profile } from '@/lib/content';
import Cover from '@/components/Cover';
import FlowDiagram from '@/components/FlowDiagram';
import { Rich } from '@/components/Reveal';
import Numbers from '@/components/case/Numbers';
import Blueprint from '@/components/case/Blueprint';
import StackMap from '@/components/case/StackMap';
import { ReadingProgress, SectionRail, SectionSidebar } from '@/components/case/CaseNav';

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = getProject(slug);
  if (!p) return {};
  const title = `${p.title} | Yash Joshi`;
  return {
    title,
    description: p.tagline,
    openGraph: { title, description: p.tagline, type: 'article', url: `/projects/${p.slug}`, siteName: 'Yash Joshi' },
    twitter: { card: 'summary_large_image', title, description: p.tagline },
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

function Head({ id, n, label, title }: { id: string; n: string; label: string; title: string }) {
  return (
    <header className="mb-8 md:mb-12">
      <p className="kicker mb-3">
        <span className="text-acid">{n}</span> / {label}
      </p>
      <h2 id={id} tabIndex={-1} className="display scroll-mt-28 text-3xl outline-none md:text-5xl">{title}<span className="text-acid">.</span></h2>
    </header>
  );
}

const sec = 'border-t border-line py-14 md:py-20';

function Links({ p }: { p: { demo?: string; github?: string; paper?: string } }) {
  if (!p.demo && !p.github && !p.paper) return null;
  return (
    <div className="mt-6 flex flex-wrap gap-3">
      {p.demo && <a className="btn btn-primary min-h-[44px]" href={p.demo} target="_blank" rel="noopener noreferrer">Live ↗</a>}
      {p.github && <a className="btn min-h-[44px]" href={p.github} target="_blank" rel="noopener noreferrer">Code ↗</a>}
      {p.paper && <a className="btn min-h-[44px]" href={p.paper} target="_blank" rel="noopener noreferrer">Paper ↗</a>}
    </div>
  );
}

export default async function CaseStudy({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const idx = projects.findIndex((p) => p.slug === slug);
  if (idx < 0) notFound();
  const p = projects[idx];
  const total = projects.length;
  const prev = projects[(idx + total - 1) % total];
  const next = projects[(idx + 1) % total];
  const num = `${pad(idx + 1)} / ${pad(total)}`;
  const readme = p.slug === 'merchant-pulse' || p.slug === 'sear-lab-inventory';
  const numSource = readme ? 'Figures from the project README' : 'Figures from the résumé';

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: p.title,
    description: p.tagline,
    author: { '@type': 'Person', name: 'Yash Joshi' },
    about: p.focus,
    keywords: p.stack.join(', '),
  };

  const brief = [
    { k: 'Problem', v: p.problem },
    { k: 'My part', v: p.myPart },
    { k: 'Result', v: p.result },
    { k: 'Use case', v: p.useCase },
  ].filter((x) => x.v);

  const hasPain = !!(p.painPoint && p.solution?.length > 0);
  const hasNum = p.numbers?.length > 0;
  const hasHow = p.how?.length > 0 || p.flow?.length > 0;
  const hasBp = !!p.blueprint;
  const hasTrade = !!(p.decision || p.limit);

  type S = { key: string; short: string; title: string };
  const list = [
    { key: 'brief', short: 'Summary', title: 'In 30 seconds' },
    hasPain && { key: 'pain', short: 'Pain & fix', title: 'Pain point, then solution' },
    hasNum && { key: 'num', short: 'Numbers', title: 'The numbers' },
    hasHow && { key: 'how', short: 'Workflow', title: 'How it works' },
    hasBp && { key: 'bp', short: 'Blueprint', title: 'Orchestration blueprint' },
    hasTrade && { key: 'trade', short: 'Trade-off', title: 'Decision and trade-off' },
    { key: 'stack', short: 'Stack', title: 'Stack' },
  ].filter(Boolean) as S[];
  const N = (k: string) => pad(list.findIndex((x) => x.key === k) + 1);
  const T = (k: string) => list.find((x) => x.key === k)!;
  const navItems = list.map((x) => ({ id: `s-${x.key}`, label: x.short }));

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-acid focus:px-4 focus:py-3 focus:text-ink">
        Skip to content
      </a>
      <ReadingProgress accent={p.accent} />
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 md:px-8">
        <Link href="/" className="inline-flex min-h-[44px] items-center font-display text-lg font-extrabold uppercase">
          Yash Joshi<span className="text-acid">.</span>
        </Link>
        <Link href="/#work" className="kicker inline-flex min-h-[44px] items-center hover:text-acid">← All projects</Link>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-5 md:px-8">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

        <section aria-labelledby="title" className="pb-10 pt-8 md:pb-16 md:pt-14">
          <p className="kicker mb-5">
            <span style={{ color: p.accent }}>{p.kicker}</span> · {num}
          </p>
          <h1 id="title" className="display break-words text-[2.5rem] leading-[0.95] sm:text-7xl md:text-[8rem]">
            {p.title}<span style={{ color: p.accent }}>.</span>
          </h1>
          <p className="mt-6 max-w-[68ch] text-lg text-paper/80 md:text-xl">{p.tagline}</p>

          <ul aria-label="Stack" className="mt-6 flex flex-wrap gap-2">
            {p.stack.map((s) => <li key={s} className="chip">{s}</li>)}
          </ul>

          <dl className="mt-8 grid gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
            {[
              ['Role', p.role],
              ['Status', p.status],
              ['Focus', p.focus],
            ].map(([k, v]) => (
              <div key={k} className="bg-ink p-5">
                <dt className="kicker">{k}</dt>
                <dd className="mt-2 text-sm text-paper/90 md:text-base">
                  {k === 'Status' && <span aria-hidden="true" className="mr-2 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: p.accent }} />}
                  {v}
                </dd>
              </div>
            ))}
          </dl>

          <Links p={p} />
          <Cover project={p} className="mt-10 w-full" />
        </section>

        <SectionRail items={navItems} accent={p.accent} />

        <div className="lg:grid lg:grid-cols-[170px_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:border-t lg:border-line lg:pt-14"><SectionSidebar items={navItems} accent={p.accent} /></aside>
          <article className="min-w-0">
            <section aria-labelledby="s-brief" className={`${sec} lg:pt-14`}>
              <Head id="s-brief" n={N('brief')} label="In 30 seconds" title={T('brief').title} />
              <dl className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-2">
                {brief.map((b) => (
                  <div key={b.k} className="bg-ink p-6 md:p-8">
                    <dt className="kicker" style={{ color: p.accent }}>{b.k}</dt>
                    <dd className="mt-3 max-w-[68ch] leading-relaxed text-paper/85"><Rich text={b.v} /></dd>
                  </div>
                ))}
              </dl>
            </section>

            {hasPain && (
              <section aria-labelledby="s-pain" className={sec}>
                <Head id="s-pain" n={N('pain')} label="Pain point to solution" title={T('pain').title} />
                <div className="grid gap-10 md:grid-cols-2">
                  <div>
                    <h3 className="kicker mb-3">The pain point</h3>
                    <p className="max-w-[68ch] text-lg leading-relaxed text-paper/85"><Rich text={p.painPoint} /></p>
                  </div>
                  <div>
                    <h3 className="kicker mb-3">The solution</h3>
                    <ol className="space-y-5">
                      {p.solution.map((s, i) => (
                        <li key={i} className="flex gap-4">
                          <span className="font-mono text-sm" style={{ color: p.accent }} aria-hidden="true">{pad(i + 1)}</span>
                          <span className="max-w-[68ch] leading-relaxed text-paper/85"><Rich text={s} /></span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </section>
            )}

            {hasNum && (
              <section aria-labelledby="s-num" className={sec}>
                <Head id="s-num" n={N('num')} label="The numbers" title={T('num').title} />
                <Numbers numbers={p.numbers} accent={p.accent} source={numSource} />
              </section>
            )}

            {hasHow && (
              <section aria-labelledby="s-how" className={sec}>
                <Head id="s-how" n={N('how')} label="How it works" title={T('how').title} />
                {p.how?.map((h, i) => (
                  <p key={i} className="mb-5 max-w-[68ch] leading-relaxed text-paper/85"><Rich text={h} /></p>
                ))}
                {p.flow?.length > 0 && (
                  <div className="mt-8">
                    <FlowDiagram nodes={p.flow} accent={p.accent} />
                  </div>
                )}
              </section>
            )}

            {p.blueprint && (
              <section aria-labelledby="s-bp" className={sec}>
                <Head id="s-bp" n={N('bp')} label="Orchestration blueprint" title={T('bp').title} />
                <Blueprint blueprint={p.blueprint} accent={p.accent} title={p.title} />
              </section>
            )}

            {hasTrade && (
              <section aria-labelledby="s-trade" className={sec}>
                <Head id="s-trade" n={N('trade')} label="Decision and trade-off" title={T('trade').title} />
                <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-2">
                  {p.decision && (
                    <div className="bg-ink p-6 md:p-8">
                      <h3 className="kicker" style={{ color: p.accent }}>One hard decision</h3>
                      <p className="mt-4 max-w-[40ch] font-display text-2xl font-extrabold uppercase leading-tight">{p.decision.title}</p>
                      <p className="mt-4 max-w-[68ch] leading-relaxed text-paper/85"><Rich text={p.decision.body} /></p>
                    </div>
                  )}
                  {p.limit && (
                    <div className="bg-ink p-6 md:p-8">
                      <h3 className="kicker" style={{ color: p.accent }}>One limit</h3>
                      <p className="mt-4 max-w-[68ch] leading-relaxed text-paper/85"><Rich text={p.limit} /></p>
                      {p.next && p.next.length > 0 && (
                        <>
                          <h3 className="kicker mt-6">What I would do next</h3>
                          <ul className="mt-3 space-y-2 text-paper/85">
                            {p.next.map((x) => <li key={x} className="flex gap-2"><span aria-hidden="true" style={{ color: p.accent }}>→</span><span>{x}</span></li>)}
                          </ul>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}

            <section aria-labelledby="s-stack" className={sec}>
              <Head id="s-stack" n={N('stack')} label="Stack" title={T('stack').title} />
              <StackMap stack={p.stack} accent={p.accent} />
              <Links p={p} />
            </section>
          </article>
        </div>

        <nav aria-label="More projects" className="grid gap-4 border-t border-line py-14 md:grid-cols-2">
          {[
            { to: prev, dir: '← Previous project' },
            { to: next, dir: 'Next project →' },
          ].map(({ to, dir }, i) => (
            <Link
              key={dir}
              href={`/projects/${to.slug}`}
              className={`group block min-h-[44px] min-w-0 rounded-lg border border-line p-6 transition-colors hover:border-acid focus:outline-none focus-visible:ring-2 focus-visible:ring-acid ${i ? 'md:text-right' : ''}`}
            >
              <span className="kicker">{dir}</span>
              <span className="display mt-3 block break-words text-2xl group-hover:text-acid md:text-3xl lg:text-4xl">{to.title}</span>
              <span className="mt-2 block text-sm text-mute">{to.kicker}</span>
            </Link>
          ))}
        </nav>

        <section aria-labelledby="s-cta" className="border-t border-line py-14 md:py-20">
          <h2 id="s-cta" className="display text-3xl md:text-6xl">Want to talk about this work<span className="text-acid">?</span></h2>
          <div className="mt-8 flex flex-wrap gap-3">
            <a className="btn btn-primary min-h-[44px]" href={`mailto:${profile.email}`}>{profile.email}</a>
            <a className="btn min-h-[44px]" href={profile.resume} target="_blank" rel="noopener noreferrer">Résumé (PDF)</a>
          </div>
          <p className="mt-8 max-w-[68ch] text-sm text-mute">
            No internal code, data or systems are shown. The cover is an original illustration. {readme ? 'Figures come from the project README.' : 'Figures come from my résumé.'}
          </p>
        </section>
      </main>
    </>
  );
}
