import type { Metadata } from 'next';
import Link from 'next/link';
import { projects } from '@/lib/projects';

export const metadata: Metadata = {
  title: 'Projects | Yash Joshi',
  description: 'Case studies: production ML and GenAI systems by Yash Joshi.',
};

export default function ProjectsIndex() {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-acid focus:px-4 focus:py-3 focus:text-ink">
        Skip to content
      </a>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 md:px-8">
        <Link href="/" className="font-display text-lg font-extrabold uppercase">Yash Joshi<span className="text-acid">.</span></Link>
        <Link href="/#work" className="kicker inline-flex min-h-[44px] items-center hover:text-acid">← Home</Link>
      </header>
      <main id="main" className="mx-auto max-w-6xl px-5 pb-24 pt-10 md:px-8">
        <p className="kicker">Case studies</p>
        <h1 className="display mt-4 text-5xl md:text-8xl">Projects<span className="text-acid">.</span></h1>
        <ul className="mt-14 divide-y divide-line border-y border-line">
          {projects.map((p, i) => (
            <li key={p.slug}>
              <Link href={`/projects/${p.slug}`} className="group grid gap-2 py-8 md:grid-cols-[64px_1fr_auto] md:items-baseline">
                <span className="font-mono text-sm text-acid">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="kicker block">{p.kicker}</span>
                  <span className="display mt-2 block text-3xl group-hover:text-acid md:text-5xl">{p.title}</span>
                  <span className="mt-3 block max-w-[68ch] text-mute">{p.tagline}</span>
                </span>
                <span className="kicker group-hover:text-acid">Read case study →</span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
