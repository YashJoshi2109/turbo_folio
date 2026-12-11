/**
 * Agents 1-4 of the Recruiter Match pipeline: parser, skill extractor,
 * role classifier and seniority reader. Deterministic, client-safe.
 */
import { heroStats } from '../content';
import type { AnalyzeInput, Category, Req, RoleFamily } from './types';
import { SKILLS, matchAll } from './taxonomy';

/* ------------------------------ 1. parser ------------------------------ */

export type SegKind = 'must' | 'nice' | 'resp' | 'skip';
export type Seg = { text: string; kind: SegKind; start: number; cueMust: boolean; cueNice: boolean };
export type Parsed = {
  clean: string;
  title?: string;
  company?: string;
  segs: Seg[];
  realChars: number;
};

const ENT: Record<string, string> = { '&amp;': '&', '&nbsp;': ' ', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&rsquo;': "'", '&ndash;': '-', '&mdash;': '-', '&bull;': '-' };

export function cleanText(raw: string): string {
  let t = (raw || '')
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\s*(br|\/p|\/div|\/li|\/h\d|\/tr)\s*\/?>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n- ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, (m) => ENT[m.toLowerCase()] ?? ' ')
    .replace(/\r/g, '')
    .replace(/[•·▪●‣◦⁃∙]/g, '\n- ')
    .replace(/[–—]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/ /g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  // many pasted pages have "\n- " glued to following text; keep as is.
  if (t.length > 40000) t = t.slice(0, 40000);
  return t;
}

const RX_NICE_HEAD = /(preferred|nice[- ]to[- ]have|bonus|pluses|desirable|good to have|extra credit|additional (?:skills|qualifications)|would be (?:great|a plus|nice)|ideal candidate|what (?:will )?set(?:s)? you apart|a plus)/i;
const RX_MUST_HEAD = /^(?:#+\s*)?(?:required|requirements?|must[- ]haves?|minimum|basic qualifications?|qualifications?|what you'?ll need|what you'?ve got|you have|you bring|who you are|what we'?re looking for|about you|your profile|key skills|technical skills|skills(?: (?:and|&) experience)?|experience(?: required)?|you'?ll bring|what you bring|requirements? (?:and|&) qualifications?)\b/i;
const RX_RESP_HEAD = /^(?:#+\s*)?(?:responsibilities|what you'?ll do|what you will do|the role|about the role|the job|your role|key responsibilities|day[- ]to[- ]day|in this role|duties|you will|your impact|the opportunity|job description|overview)\b/i;
const RX_SKIP_HEAD = /^(?:#+\s*)?(?:about us|about the company|about (?:the )?team|who we are|our (?:mission|values|story|culture)|benefits|perks|compensation|salary|pay range|equal opportunity|eeo|how to apply|why join|what we offer|we offer|privacy|legal|disclaimer|diversity|location|work authori[sz]ation)\b/i;
const RX_INLINE_NICE = /(preferred|nice[- ]to[- ]have|bonus|\ba plus\b|is a plus|are a plus|desirable|ideally|good to have|would be (?:great|nice|a plus)|not required|familiarity with|exposure to)/i;
const RX_INLINE_MUST = /(required|must[- ]have|\bmust\b|mandatory|essential|minimum|you have|you(?:'ll| will) need|proven|strong (?:experience|knowledge|background)|hands[- ]on)/i;

const TITLE_WORDS = /(engineer|scientist|analyst|developer|manager|lead|architect|researcher|specialist|intern|consultant|director|programmer|designer|associate)/i;

function detectTitle(clean: string, hint?: string): string | undefined {
  if (hint && hint.trim()) return hint.trim().slice(0, 90);
  const lab = clean.match(/(?:job title|position|role|title)\s*[:\-]\s*([^\n]{3,90})/i);
  if (lab) return lab[1].trim();
  const first = clean.split('\n').map((l) => l.trim()).find((l) => l.length > 0) || '';
  if (first && first.length <= 80 && TITLE_WORDS.test(first) && !/[.!?]$/.test(first) && first.split(' ').length <= 11) return first.replace(/^#+\s*/, '');
  const head = clean.slice(0, 500);
  const m = head.match(/\b((?:senior|sr\.?|staff|lead|principal|junior|jr\.?|associate)[ \t]+)?(?:[A-Za-z/&+.-]+[ \t]+){0,3}?(?:engineer|scientist|analyst|developer|architect|researcher|specialist|consultant)\b(?:\s*\(?(?:I{1,3}|IV|[1-4])\)?)?/i);
  if (m) return m[0].trim().slice(0, 80);
  return undefined;
}

function detectCompany(clean: string): string | undefined {
  const lab = clean.match(/(?:company|employer|organi[sz]ation)\s*[:\-]\s*([^\n]{2,60})/i);
  if (lab) return lab[1].trim();
  const head = clean.slice(0, 700);
  const m1 = head.match(/\b([A-Z][A-Za-z0-9&.\-]+(?:\s[A-Z][A-Za-z0-9&.\-]+){0,3})\s+is\s+(?:hiring|looking|seeking|searching|building|a\b|an\b|the\b)/);
  if (m1 && !/^(We|This|The|Our|You|It|There)$/.test(m1[1])) return m1[1].trim();
  const m2 = head.match(/\b(?:join|about)\s+([A-Z][A-Za-z0-9&.\-]+(?:\s[A-Z][A-Za-z0-9&.\-]+){0,3})(?=[,.!\n:]|\s+(?:as|to|and|where|in|team)\b)/);
  if (m2 && !/^(Us|Our|The|Team|Role|Company)$/.test(m2[1])) return m2[1].trim();
  const m3 = head.split('\n')[0].match(/\bat\s+([A-Z][A-Za-z0-9&.\-]+(?:\s[A-Z][A-Za-z0-9&.\-]+){0,3})\s*$/);
  if (m3) return m3[1].trim();
  return undefined;
}

export function parse(input: AnalyzeInput): Parsed {
  const clean = cleanText(input.text);
  const title = detectTitle(clean, input.title);
  const company = detectCompany(clean);
  const segs: Seg[] = [];
  let section: SegKind = 'resp';
  let sectionIsHeadMust = false;
  let pos = 0;

  const push = (text: string, start: number) => {
    const t = text.trim();
    if (!t) return;
    segs.push({
      text: t,
      kind: section,
      start,
      cueMust: section === 'must' && sectionIsHeadMust || RX_INLINE_MUST.test(t),
      cueNice: section === 'nice' || RX_INLINE_NICE.test(t),
    });
  };

  const rawLines = clean.split('\n');
  for (const rawLine of rawLines) {
    const lineStart = pos;
    pos += rawLine.length + 1;
    const line = rawLine.replace(/^\s*(?:-|\*|\d+[.)])\s+/, '').trim();
    if (!line) continue;
    const isShort = line.length <= 80;
    const headMatch = (rx: RegExp) => rx.test(line);
    const colon = line.indexOf(':');
    const headPart = colon > 0 && colon <= 70 ? line.slice(0, colon) : line;
    const rest = colon > 0 && colon <= 70 ? line.slice(colon + 1).trim() : '';
    const looksHeader = (isShort && !/[.;]$/.test(line)) || (colon > 0 && colon <= 70 && rx_headWordCount(headPart) <= 7);
    if (looksHeader) {
      const probe = headPart;
      let kind: SegKind | null = null;
      if (RX_SKIP_HEAD.test(probe)) kind = 'skip';
      else if (RX_NICE_HEAD.test(probe) && probe.length <= 70) kind = 'nice';
      else if (RX_MUST_HEAD.test(probe)) kind = 'must';
      else if (RX_RESP_HEAD.test(probe)) kind = 'resp';
      if (kind) {
        section = kind;
        sectionIsHeadMust = kind === 'must' && /(required|must|minimum|basic|you have|need)/i.test(probe);
        if (rest) pushSentences(rest, lineStart, push);
        continue;
      }
    }
    void headMatch;
    pushSentences(line, lineStart, push);
  }

  const live = segs.filter((s) => s.kind !== 'skip');
  const realChars = live.reduce((n, s) => n + s.text.replace(/\s+/g, ' ').length, 0);
  return { clean, title, company, segs, realChars };
}

function rx_headWordCount(s: string) {
  return s.trim().split(/\s+/).length;
}

/** long lines (single-paragraph pastes) are split into sentences so cues apply locally */
function pushSentences(text: string, start: number, push: (t: string, s: number) => void) {
  if (text.length <= 220) return push(text, start);
  let off = 0;
  for (const part of text.split(/(?<=[.!?;])\s+(?=[A-Z0-9(])/)) {
    push(part, start + off);
    off += part.length + 1;
  }
}

/* --------------------------- 2. skill extractor --------------------------- */

export type Extracted = { reqs: Req[]; unknown: string[] };

type Hit = { skillIdx: number; s: number; e: number; seg: Seg };

function snippet(seg: Seg, at: number, len: number): string {
  const t = seg.text;
  if (t.length <= 150) return t;
  const a = Math.max(0, at - 60);
  const b = Math.min(t.length, at + len + 80);
  return (a > 0 ? '…' : '') + t.slice(a, b).trim() + (b < t.length ? '…' : '');
}

export function extractSkills(parsed: Parsed, mode: AnalyzeInput['mode']): Extracted {
  const total = Math.max(1, parsed.clean.length);
  const agg = new Map<number, { mentions: number; first: number; must: number; nice: number; other: number; snip: string; snipMust: boolean }>();
  const unknown: string[] = [];

  const handleSeg = (seg: Seg, segBase: number, forceMust: boolean) => {
    if (seg.kind === 'skip') return;
    const hits: Hit[] = [];
    SKILLS.forEach((sk, i) => {
      for (const m of matchAll(sk, seg.text)) hits.push({ skillIdx: i, s: m.index, e: m.index + m.text.length, seg });
    });
    // drop spans strictly contained in a longer span of a different skill
    const kept = hits.filter(
      (h) =>
        !hits.some(
          (o) =>
            o !== h &&
            o.skillIdx !== h.skillIdx &&
            o.s <= h.s &&
            o.e >= h.e &&
            (o.e - o.s > h.e - h.s || (o.s === h.s && o.e === h.e && o.skillIdx < h.skillIdx)),
        ),
    );
    for (const h of kept) {
      const a =
        agg.get(h.skillIdx) ??
        { mentions: 0, first: Infinity, must: 0, nice: 0, other: 0, snip: '', snipMust: false };
      a.mentions++;
      const g = (segBase + h.s) / total;
      if (g < a.first) a.first = g;
      const isNice = !forceMust && seg.cueNice && !seg.cueMust;
      const isMust = forceMust || seg.cueMust || (seg.kind === 'must' && !seg.cueNice);
      if (isNice) a.nice++;
      else if (isMust) a.must++;
      else a.other++;
      if (!a.snip || (isMust && !a.snipMust)) {
        a.snip = snippet(seg, h.s, h.e - h.s);
        a.snipMust = isMust;
      }
      agg.set(h.skillIdx, a);
    }
    return kept.length;
  };

  if (mode === 'skills') {
    const items = parsed.clean
      .split(/[\n,;|]|\s{2,}|\s[•\-]\s/)
      .map((s) => s.replace(/^\s*[-*\d.)]+\s*/, '').trim())
      .filter((s) => s.length > 0 && s.length <= 60);
    items.forEach((it, idx) => {
      const seg: Seg = { text: it, kind: 'must', start: idx, cueMust: true, cueNice: false };
      const n = handleSeg(seg, (idx / Math.max(1, items.length)) * total, true);
      if (!n) unknown.push(it);
    });
  } else {
    for (const seg of parsed.segs) handleSeg(seg, seg.start, false);
  }

  const reqs: Req[] = [];
  for (const [i, a] of agg) {
    const sk = SKILLS[i];
    const kind: 'must' | 'nice' = a.must + a.other > 0 ? 'must' : 'nice';
    const early = 1 + 0.5 * (1 - Math.min(1, a.first));
    const mention = 1 + 0.6 * Math.min(3, a.mentions - 1);
    const cue = kind === 'nice' ? 0.5 : a.must > 0 ? 1.25 : 0.9;
    const weight = Math.round(sk.w * mention * early * cue * 100) / 100;
    reqs.push({ id: sk.id, label: sk.label, category: sk.category as Category, kind, weight, sourceText: a.snip });
  }
  reqs.sort((x, y) => y.weight - x.weight || x.label.localeCompare(y.label));
  return { reqs: reqs.slice(0, 45), unknown: unknown.slice(0, 12) };
}

/* --------------------------- 3. role classifier --------------------------- */

const TITLE_RULES: [RegExp, RoleFamily][] = [
  [/\b(mlops|ml ?ops|ml platform|machine learning platform|ml infrastructure|ai platform|model ops|llmops)\b/i, 'mlops'],
  [/\b(llm|generative ai|gen ?ai|prompt engineer|agentic|conversational ai|nlp engineer)\b/i, 'genai-llm'],
  [/\b(ai engineer|artificial intelligence engineer|ai\/ml engineer|applied ai|ai developer|ai software|ai solutions?|ai architect)\b/i, 'ai-engineer'],
  [/\b(machine learning engineer|ml engineer|deep learning engineer|computer vision engineer|ml\/ai|applied ml|machine learning software|ml developer)\b/i, 'ml-engineer'],
  [/\b(research scientist|researcher|research engineer|research associate|postdoc|scientist,? research|ai research)\b/i, 'research'],
  [/\b(data scien\w+|decision scientist|applied scientist|statistician|quantitative analyst|quant|machine learning scientist|data science)\b/i, 'data-scientist'],
  [/\b(data engineer|analytics engineer|etl developer|data platform|big data|database engineer|data architect|dataops)\b/i, 'data-engineer'],
  [/\b(data analyst|business analyst|bi (?:analyst|developer|engineer)|business intelligence|analytics analyst|reporting analyst|insights analyst|product analyst|marketing analyst|analyst)\b/i, 'data-analyst'],
  [/\b(front[- ]?end|back[- ]?end|full[- ]?stack|software (?:engineer|developer)|web developer|ui developer|react developer|mobile developer|ios|android|devops|site reliability|sre|developer|programmer|swe|sde)\b/i, 'software'],
];

export const FAMILY_LABEL: Record<RoleFamily, string> = {
  'data-scientist': 'Data Scientist',
  'ml-engineer': 'ML Engineer',
  'ai-engineer': 'AI Engineer',
  'genai-llm': 'GenAI / LLM Engineer',
  mlops: 'MLOps Engineer',
  'data-engineer': 'Data Engineer',
  'data-analyst': 'Data / BI Analyst',
  research: 'Research Scientist',
  software: 'Software Engineer',
  other: 'Other / unclear',
};
const AI_FAMILIES: RoleFamily[] = ['data-scientist', 'ml-engineer', 'ai-engineer', 'genai-llm', 'mlops', 'research'];
const FAMS: RoleFamily[] = ['data-scientist', 'ml-engineer', 'ai-engineer', 'genai-llm', 'mlops', 'data-engineer', 'data-analyst', 'research', 'software'];

export type Role = { family: RoleFamily; label: string; confidence: number; aiRelated: boolean };

export function classifyRole(title: string | undefined, reqs: Req[], text: string): Role {
  const skillScore: Record<string, number> = {};
  let sum = 0;
  for (const r of reqs) {
    const sk = SKILLS.find((s) => s.id === r.id);
    if (!sk?.fam) continue;
    const w = r.weight * (r.kind === 'must' ? 1 : 0.5);
    sum += w;
    for (const f of sk.fam) skillScore[f] = (skillScore[f] ?? 0) + w / sk.fam.length ** 0.5;
  }
  let titleFam: RoleFamily | null = null;
  if (title) for (const [rx, f] of TITLE_RULES) if (rx.test(title)) { titleFam = f; break; }
  // light text signal when there is no usable title
  let textFam: RoleFamily | null = null;
  if (!titleFam) {
    const head = text.slice(0, 600);
    for (const [rx, f] of TITLE_RULES) if (rx.test(head) && f !== 'software') { textFam = f; break; }
  }
  const norm = Math.max(0.0001, ...Object.values(skillScore));
  const score: Record<string, number> = {};
  for (const f of FAMS) {
    score[f] = 0.55 * (skillScore[f] ?? 0) / norm * Math.min(1, sum / 3) + (titleFam === f ? 0.9 : 0) + (textFam === f ? 0.35 : 0);
  }
  const ranked = [...FAMS].sort((a, b) => score[b] - score[a]);
  const top = ranked[0];
  const second = ranked[1];
  if (score[top] < 0.2) return { family: 'other', label: FAMILY_LABEL.other, confidence: 0.2, aiRelated: false };
  const margin = (score[top] - score[second]) / Math.max(0.0001, score[top]);
  let confidence = 0.3 + 0.3 * margin + (titleFam === top ? 0.3 : 0) + (sum >= 3 ? 0.1 : 0);
  confidence = Math.max(0.2, Math.min(0.97, confidence));
  return { family: top, label: FAMILY_LABEL[top], confidence: Math.round(confidence * 100) / 100, aiRelated: AI_FAMILIES.includes(top) };
}

/* -------------------------- 4. seniority reader -------------------------- */

export function yashYears(): number {
  const m = heroStats.find((s) => /year/i.test(s.label))?.value.match(/^(\d+)/);
  return m ? parseInt(m[1], 10) : 6;
}

const LEVELS: [RegExp, string, number][] = [
  [/\b(principal|distinguished|fellow)\b/i, 'principal', 10],
  [/\b(staff)\b/i, 'staff', 8],
  [/\b(director|head of|vp)\b/i, 'director', 10],
  [/\b(lead|manager)\b/i, 'lead', 7],
  [/\b(senior|sr\.?)\b/i, 'senior', 5],
  [/\b(junior|jr\.?|entry[- ]level|graduate|new grad|intern(?:ship)?)\b/i, 'junior', 0],
  [/\b(mid[- ]level|intermediate)\b/i, 'mid', 3],
  [/\b(associate)\b/i, 'associate', 1],
];

export type Seniority = { yearsRequired: number | null; yearsYash: number; level?: string; impliedYears: number | null };

export function readSeniority(title: string | undefined, text: string): Seniority {
  const yearsYash = yashYears();
  const years: number[] = [];
  const rx = /(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|to)\s*(\d{1,2})\s*\+?\s*)?(?:years?|yrs?)\b(?:\s+of)?(?:\s+(?:relevant|professional|hands-on|industry|work|related|practical|proven|progressive))*(?:\s+(?:work\s+)?experience)?/gi;
  const rx2 = /(?:minimum|min\.?|at least|over|more than)\s+(?:of\s+)?(\d{1,2})\s*(?:years?|yrs?)/gi;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(text))) {
    const ctx = text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 60);
    if (/years? old|year-over-year|years? ago|founded|since \d|in business|for \d+ years/i.test(ctx) && !/experience|work|industry|professional/i.test(ctx)) continue;
    if (!/experience|exp\b|background|work|industry|professional|hands-on|proficien|knowledge|using|with/i.test(ctx)) continue;
    const v = parseInt(m[1], 10);
    if (v >= 1 && v <= 25) years.push(v);
  }
  while ((m = rx2.exec(text))) {
    const v = parseInt(m[1], 10);
    if (v >= 1 && v <= 25) years.push(v);
  }
  let level: string | undefined;
  let implied: number | null = null;
  const probe = `${title ?? ''}`;
  const where = probe.trim() ? probe : text.slice(0, 300);
  for (const [r, name, yrs] of LEVELS) if (r.test(where)) { level = name; implied = yrs; break; }
  if (!level) for (const [r, name, yrs] of LEVELS) if (r.test(text.slice(0, 600)) && name !== 'lead' && name !== 'associate') { level = name; implied = yrs; break; }
  const yearsRequired = years.length ? Math.max(...years) : null;
  return { yearsRequired, yearsYash, level, impliedYears: yearsRequired == null ? implied : yearsRequired };
}
