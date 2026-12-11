/**
 * Fetches Yash's public profile data and writes src/lib/profile-data.json.
 *   npx tsx scripts/sync-profile.ts
 * Sources: GitHub REST API (unauthenticated), Crossref (public DOI metadata), Kaggle public
 * page meta description. LinkedIn is captcha/login walled: recorded as unavailable, never invented.
 * Owner-pasted text goes in src/lib/profile-sources.ts.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { publications } from '../src/lib/content';

const USER = 'YashJoshi2109';
const OUT = resolve(__dirname, '../src/lib/profile-data.json');
const UA = 'portfolio-profile-sync/1.0';
const README_CAP = 2500;

type Json = any;
let rateLimited = false;

async function get(url: string, accept = 'application/json'): Promise<{ ok: boolean; status: number; body: string }> {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept } });
    if (r.status === 403 || r.status === 429) {
      if (r.headers.get('x-ratelimit-remaining') === '0' || r.status === 429) rateLimited = true;
    }
    return { ok: r.ok, status: r.status, body: r.ok ? await r.text() : '' };
  } catch {
    return { ok: false, status: 0, body: '' };
  }
}

const previous: Json = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null;
const prevRepo = (name: string) => previous?.github?.repos?.find((r: Json) => r.name === name);

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function cleanReadme(md: string): string {
  return md
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#*`>|_]/g, ' ')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, README_CAP);
}

async function fetchReadme(name: string): Promise<string | null> {
  // raw.githubusercontent.com is not subject to the 60/hr unauthenticated API quota, which the
  // per-repo /languages calls already consume. Same README content as the /readme endpoint.
  for (const f of ['README.md', 'readme.md', 'README.MD', 'Readme.md', 'README.rst', 'README.txt']) {
    const raw = await get(`https://raw.githubusercontent.com/${USER}/${name}/HEAD/${f}`, 'text/plain');
    if (raw.ok) return cleanReadme(raw.body);
  }
  return null;
}

async function github() {
  const list: Json[] = [];
  for (let page = 1; page < 5; page++) {
    const r = await get(`https://api.github.com/users/${USER}/repos?per_page=100&page=${page}`);
    if (!r.ok) return { status: 'unavailable' as const, httpStatus: r.status };
    const batch = JSON.parse(r.body);
    list.push(...batch);
    if (batch.length < 100) break;
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  const repos: Json[] = [];
  for (const r of list) {
    const base = {
      name: r.name,
      fork: !!r.fork,
      description: r.description ?? null,
      homepage: r.homepage || null,
      language: r.language ?? null,
      topics: r.topics ?? [],
      stars: r.stargazers_count ?? 0,
      pushedAt: r.pushed_at ?? null,
      url: r.html_url,
    };
    if (r.fork) { repos.push({ ...base, languages: {}, readme: null }); continue; }
    const lang = await get(`https://api.github.com/repos/${USER}/${r.name}/languages`);
    let languages: Record<string, number>;
    if (lang.ok) languages = JSON.parse(lang.body);
    else languages = prevRepo(r.name)?.languages ?? {};
    const readme = (await fetchReadme(r.name)) ?? prevRepo(r.name)?.readme ?? null;
    repos.push({ ...base, languages, readme });
  }
  const totals: Record<string, number> = {};
  for (const r of repos) if (!r.fork) for (const [k, v] of Object.entries(r.languages as Record<string, number>)) totals[k] = (totals[k] ?? 0) + v;
  const languageTotals = Object.fromEntries(Object.entries(totals).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
  return {
    status: rateLimited ? ('partial-rate-limited' as const) : ('ok' as const),
    user: USER,
    ownedCount: repos.filter((r) => !r.fork).length,
    forkCount: repos.filter((r) => r.fork).length,
    languageTotals,
    repos,
  };
}

async function papers() {
  const out: Json[] = [];
  for (const p of publications) {
    const doi = p.link.replace('https://doi.org/', '');
    const r = await get(`https://api.crossref.org/works/${encodeURIComponent(doi).replace(/%2F/g, '/')}`);
    if (!r.ok) { out.push({ doi, link: p.link, status: 'unavailable', title: p.title, venue: p.venue, year: p.year }); continue; }
    const m = JSON.parse(r.body).message;
    out.push({
      doi, link: p.link, status: 'ok',
      title: (m.title?.[0] ?? p.title).replace(/\s+/g, ' '),
      venue: (m['container-title']?.[0] ?? p.venue),
      year: String(m.issued?.['date-parts']?.[0]?.[0] ?? p.year),
      authors: Array.isArray(m.author) ? m.author.length : null,
      abstract: m.abstract ? decodeEntities(String(m.abstract).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 1500) : null,
    });
  }
  return out;
}

async function kaggle() {
  const url = 'https://www.kaggle.com/tea340yashjoshi';
  const r = await get(url, 'text/html');
  if (r.ok) {
    const m = r.body.match(/<meta name="description" content="([^"]*)"/i);
    const bio = m ? decodeEntities(m[1]).replace(/\p{Extended_Pictographic}️?/gu, '').replace(/\s+/g, ' ').trim() : '';
    if (bio.length > 40) return { source: 'kaggle', status: 'bio-only', url, bio, note: 'Only the public profile bio is readable; competitions/notebooks are JS-rendered.' };
  }
  return { source: 'kaggle', status: 'unavailable', url };
}

async function linkedin() {
  const url = 'https://linkedin.com/in/yash-joshi21';
  // LinkedIn serves a captcha/login wall to unauthenticated clients. Probe once, record the
  // outcome, and never parse or invent profile content.
  const r = await get(url, 'text/html');
  const walled = !r.ok || /recaptcha|authwall|challengepage/i.test(r.body.slice(0, 20000));
  return { source: 'linkedin', status: 'unavailable', url, reason: walled ? 'login/captcha wall' : 'content not machine-readable' };
}

(async () => {
  const data = {
    generatedAt: new Date().toISOString(),
    github: await github(),
    papers: await papers(),
    kaggle: await kaggle(),
    linkedin: await linkedin(),
  };
  const json = JSON.stringify(data, null, 1);
  writeFileSync(OUT, json + '\n');
  console.log(`wrote ${OUT} (${(json.length / 1024).toFixed(0)} KB); github=${(data.github as Json).status}; kaggle=${data.kaggle.status}; linkedin=${data.linkedin.status}`);
  for (const p of data.papers) console.log(`paper ${p.doi}: ${p.status}`);
})();
