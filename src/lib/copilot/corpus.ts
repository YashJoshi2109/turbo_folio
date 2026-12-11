/**
 * Retrieval corpus built at module load from the real site data.
 * Every fact in an answer must come from one of these chunks.
 */
import {
  profile,
  capabilities,
  experience,
  publications,
  skills,
  education,
  certifications,
  approach,
  heroStats,
} from '../content';
import { projects, moreWork } from '../projects';
import type { Chunk } from './types';
import profileData from '../profile-data.json';
import { manualProfileSections } from '../profile-sources';

/* ------------------------------ tokenizer ------------------------------ */

export const STOPWORDS = new Set(
  (
    'a an the and or but if of to in on at by for with from as is are was were be been being it its this that these those ' +
    'i me my we our you your he him his she her they them their what which who whom whose when where why how do does did ' +
    'can could would should will shall may might must have has had about into over under than then so such not no yes ' +
    'tell show give please me us any some there here also just very more most much many one'
  ).split(' '),
);

/** Light suffix stemmer: enough to match plural / -ing / -ed variants, nothing fancy. */
export function stem(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith('ies') && w.length > 4) return w.slice(0, -3) + 'y';
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (w.endsWith('ing') && w.length > 5) return w.slice(0, -3);
  if (w.endsWith('ed') && w.length > 4) return w.slice(0, -2);
  if (w.endsWith('ly') && w.length > 5) return w.slice(0, -2);
  if (w.endsWith('es') && w.length > 4 && /(x|ch|sh|ss)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && w.length > 3) return w.slice(0, -1);
  return w;
}

/** lowercase -> split on non-alphanumerics -> drop stopwords and 1-char tokens -> stem */
export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.toLowerCase().split(/[^a-z0-9]+/)) {
    if (raw.length < 2 || STOPWORDS.has(raw)) continue;
    out.push(stem(raw));
  }
  return out;
}

/* ------------------------------- builders ------------------------------ */

const clean = (s: string) => s.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();

const raw: Omit<Chunk, 'tokens'>[] = [];
const add = (id: string, source: string, text: string, href?: string) =>
  raw.push({ id, source, text: clean(text), ...(href ? { href } : {}) });

// Profile
add('profile-id', 'Profile', `${profile.name} is a ${profile.role} based in ${profile.location}.`, '#about');
add('profile-summary', 'Profile', profile.summary, '#about');
add('profile-today', 'Profile', profile.summary2, '#about');
heroStats.forEach((s, i) => add(`stat-${i}`, 'Profile · Highlights', `${s.value}: ${s.label}.`, '#about'));

// Capabilities
capabilities.forEach((c, i) =>
  add(`cap-${i}`, 'Capabilities', `${c.title}. ${c.body} Tools: ${c.tags.join(', ')}.`, '#about'),
);

// Experience
experience.forEach((e, i) => {
  const source = `Experience · ${e.org}`;
  add(
    `exp-${i}-intro`,
    source,
    `${e.role} at ${e.org}, ${e.place} (${e.period}). ${e.intro}`,
    '#experience',
  );
  e.bullets.forEach((b, j) => add(`exp-${i}-b${j}`, source, b, '#experience'));
  add(`exp-${i}-stack`, source, `Tools used at ${e.org}: ${e.stack.join(', ')}.`, '#experience');
});

// Projects
projects.forEach((p) => {
  const source = `Project · ${p.title}`;
  const href = `/projects/${p.slug}`;
  const f = (k: string, t: string) => add(`proj-${p.slug}-${k}`, source, t, href);
  f('overview', `${p.title} (${p.kicker}). ${p.tagline} Status: ${p.status}. Stack: ${p.stack.join(', ')}.`);
  f('problem', `The problem: ${p.problem}`);
  f('mypart', `What Yash did: ${p.myPart}`);
  f('result', `Result: ${p.result}`);
  f('usecase', `Use case: ${p.useCase}`);
  f('pain', `Pain point: ${p.painPoint}`);
  f('solution', `Approach: ${p.solution.join(' ')}`);
  f('numbers', `Key numbers: ${p.numbers.map((n) => `${n.value} ${n.label}`).join('; ')}.`);
  f('decision', `Design decision, ${p.decision.title}: ${p.decision.body}`);
  f('limit', `Honest limit: ${p.limit}`);
});

// Research
publications.forEach((p, i) =>
  add(`pub-${i}`, 'Research · Publications', `${p.title}. ${p.venue}, ${p.year}.`, '#research'),
);
moreWork.forEach((m, i) =>
  add(`more-${i}`, 'Research · Applied work', `${m.title}: ${m.note}.`, '#research'),
);

// Skills
skills.forEach((s, i) => add(`skill-${i}`, `Skills · ${s.group}`, `${s.group}: ${s.items.join(', ')}.`, '#skills'));

// Education and certifications
education.forEach((e, i) =>
  add(`edu-${i}`, 'Education', `${e.degree}, ${e.school} (${e.period}).`, '#about'),
);
add('edu-certs', 'Education · Certifications', `Certifications and study: ${certifications.join('; ')}.`, '#about');

// Contact
add(
  'contact-hire',
  'Contact',
  `Best way to reach Yash or discuss a role: email ${profile.email}. ${profile.status}.`,
  '#contact',
);
add('contact-email', 'Contact', `Email: ${profile.email}.`, '#contact');
add('contact-linkedin', 'Contact', `LinkedIn: ${profile.linkedin}.`, '#contact');
add('contact-github', 'Contact', `GitHub: ${profile.github}.`, '#contact');
add('contact-other', 'Contact', `Kaggle: ${profile.kaggle}. Resume (PDF): ${profile.resume}.`, '#contact');

// Approach
approach.forEach((a, i) =>
  add(`appr-${i}`, 'Approach', `${a.title} ${a.body} Principles: ${a.points.join(', ')}.`, '#about'),
);

/* ------------------- public profile evidence (appended) ------------------- */
// Built from src/lib/profile-data.json (npx tsx scripts/sync-profile.ts) and the owner-pasted
// sections in src/lib/profile-sources.ts. Existing chunk ids/text above are unchanged.
// Forks are never described as built work; they are mentioned only as "forked/learning" counts.

type Repo = {
  name: string; fork: boolean; description: string | null; homepage: string | null; language: string | null;
  languages: Record<string, number>; topics: string[]; stars: number; pushedAt: string | null; url: string; readme: string | null;
};
const gh = profileData.github as unknown as { status: string; languageTotals?: Record<string, number>; repos?: Repo[]; ownedCount?: number; forkCount?: number };
const LANG_LABEL: Record<string, string> = { 'Jupyter Notebook': 'Jupyter Notebook', HTML: 'HTML', CSS: 'CSS', SCSS: 'SCSS' };
const langName = (l: string) => LANG_LABEL[l] ?? l;
const cut = (s: string, n: number) => (s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '...');

if (gh.repos) {
  const owned = gh.repos.filter((r) => !r.fork);
  for (const r of owned) {
    const readme = (r.readme ?? '').replace(/^---[\s\S]*?---/, '').trim();
    const purpose = r.description?.trim() || (readme.length > 40 ? cut(readme, 320) : '');
    if (!purpose) continue; // nothing factual to say beyond the language; counted in gh-langs
    const langs = Object.entries(r.languages).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([l]) => langName(l));
    const parts = [`${r.name} is an authored public GitHub repository by Yash.`, `Purpose: ${cut(purpose, 340)}`];
    if (langs.length) parts.push(`Languages: ${langs.join(', ')}.`);
    else if (r.language) parts.push(`Language: ${langName(r.language)}.`);
    if (r.topics.length) parts.push(`Topics: ${r.topics.join(', ')}.`);
    if (r.stars) parts.push(`${r.stars} GitHub star${r.stars > 1 ? 's' : ''}.`);
    if (r.homepage) parts.push(`Live: ${r.homepage}.`);
    add(`gh-${r.name}`, `GitHub · ${r.name}`, parts.join(' '), r.url);
  }
  const totals = Object.entries(gh.languageTotals ?? {});
  const sum = totals.reduce((n, [, v]) => n + v, 0);
  if (sum > 0) {
    const share = (l: string, v: number) => `${langName(l)} ${v / sum >= 0.1 ? Math.round((v / sum) * 100) : Math.max(1, Math.round((v / sum) * 100))}%`;
    const top = totals.filter(([, v]) => v / sum >= 0.005).slice(0, 10);
    const primary = new Set(owned.map((r) => r.language).filter(Boolean) as string[]);
    add(
      'gh-langs',
      'GitHub · languages',
      `Across ${gh.ownedCount} authored public GitHub repositories, languages by code volume (approximate share): ${top.map(([l, v]) => share(l, v)).join(', ')}. ` +
        `Primary languages of individual authored repos: ${[...primary].sort().map(langName).join(', ')}. ` +
        `Object-oriented languages used in authored repos: ${['Java', 'Dart', 'PHP'].filter((l) => (gh.languageTotals ?? {})[l] || primary.has(l)).join(', ')}. ` +
        `A further ${gh.forkCount} repositories are forks kept for learning and are not counted as authored work.`,
      profile.github,
    );
  }
}

(profileData.papers as { status: string; title: string; venue: string; year: string; authors?: number | null; abstract?: string | null; link: string }[]).forEach(
  (p, i) => {
    const bits = [`${p.title}. ${p.venue}, ${p.year}.`];
    if (p.authors) bits.push(`${p.authors} authors.`);
    if (p.abstract) bits.push(`Abstract: ${cut(p.abstract, 400)}`);
    add(`paper-${i}`, `Publication · ${cut(p.title, 60)}`, bits.join(' '), p.link);
  },
);

const kg = profileData.kaggle as { status: string; bio?: string; url: string };
if (kg.status === 'bio-only' && kg.bio) add('kaggle-bio', 'Kaggle · profile bio', `Kaggle profile bio (self-written, public): ${cut(kg.bio, 900)}`, kg.url);

manualProfileSections.forEach((m) => add(`manual-${m.id}`, `${m.source} · ${m.title}`, m.text, m.href));

export const corpus: Chunk[] = raw.map((c) => ({ ...c, tokens: tokenize(`${c.source} ${c.text}`).length }));
