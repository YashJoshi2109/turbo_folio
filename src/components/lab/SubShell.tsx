import type { ReactNode } from 'react';

/** Shared frame for lab sub-pages: skip link, back link, one <main>. */
export default function SubShell({ kicker, children }: { kicker: string; children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-acid focus:px-5 focus:py-3 focus:font-mono focus:text-xs focus:uppercase focus:tracking-widest focus:text-ink"
      >
        Skip to content
      </a>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 pt-6 md:px-8">
        <a href="/#lab" className="kicker inline-flex min-h-[44px] items-center hover:text-acid">
          <span aria-hidden="true">&larr;&nbsp;</span> Back to the portfolio
        </a>
        <p className="kicker hidden sm:block">{kicker}</p>
      </header>
      <main id="main" className="mx-auto max-w-5xl px-5 pb-24 pt-10 md:px-8">
        {children}
      </main>
    </>
  );
}

export function Note({ children, label = 'Synthetic data' }: { children: ReactNode; label?: string }) {
  return (
    <p className="rounded-lg border border-acid/40 bg-panel p-4 text-sm leading-relaxed text-paper/80">
      <span className="mr-2 rounded-full border border-acid/60 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-acid">
        {label}
      </span>
      {children}
    </p>
  );
}

export function H2({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="display mb-6 mt-20 text-3xl md:text-5xl">
      {children}
      <span className="text-acid">.</span>
    </h2>
  );
}
