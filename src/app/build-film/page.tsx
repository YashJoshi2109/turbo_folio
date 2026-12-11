import type { Metadata } from 'next';
import SubShell from '@/components/lab/SubShell';
import BuildFilmPlayer from '@/components/film/BuildFilmPlayer';

export const metadata: Metadata = {
  title: 'Build film | Yash Joshi',
  description: 'A 48-second Remotion film visualising how a multi-agent team builds this portfolio, component by component.',
};

export default function BuildFilmPage() {
  return (
    <SubShell kicker="Lab · build film">
      <p className="kicker">Lab / Build film</p>
      <h1 className="display mt-4 text-5xl md:text-7xl">
        Build film<span className="text-acid">.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-paper/80">
        Eight scenes, one per part of the site: plan, hero, about, experience, projects, lab, copilot, and QA. It is a
        visualisation of the workflow, not a screen recording. The recorded steps are on{' '}
        <a href="/build-trace" className="text-acid underline">
          the build trace
        </a>
        .
      </p>
      <div className="mt-10">
        <BuildFilmPlayer showSceneList />
      </div>
      <p className="mt-10">
        <a href="/" className="kicker hover:text-acid">
          <span aria-hidden="true">&larr;&nbsp;</span> Back to the portfolio
        </a>
      </p>
    </SubShell>
  );
}
