import { NextRequest, NextResponse } from 'next/server'
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import { randomBytes } from 'node:crypto'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type ErrCode =
  | 'bad_url'
  | 'blocked'
  | 'fetch_failed'
  | 'unsupported'
  | 'too_large'
  | 'rate_limited'
  | 'login_wall'

const MAX_BYTES = 1.5 * 1024 * 1024
const MAX_CHARS = 20_000
const MAX_REDIRECTS = 4
const TIMEOUT_MS = 8000
const UA = 'JobScanBot/1.0 (portfolio recruiter matcher)'
const OK_TYPES = ['text/html', 'text/plain', 'application/xhtml+xml', 'application/json', 'application/ld+json']
const PASTE_MSG = 'This page needs a login or blocks automated readers. Paste the job description text instead.'

class JdError extends Error {
  constructor(public code: ErrCode, message: string, public status = 400, public checkId?: string) {
    super(message)
  }
}

/* ---------- rate limit ---------- */
const hits = new Map<string, number[]>()
function limited(ip: string): boolean {
  const now = Date.now()
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000)
  if (arr.length >= 8) {
    hits.set(ip, arr)
    return true
  }
  arr.push(now)
  hits.set(ip, arr)
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < 60_000)) hits.delete(k)
  }
  return false
}

/* ---------- IP safety ---------- */
function v4Private(a: number[]): boolean {
  const [p, q] = a
  return (
    p === 0 ||
    p === 10 ||
    p === 127 ||
    (p === 100 && q >= 64 && q <= 127) ||
    (p === 169 && q === 254) ||
    (p === 172 && q >= 16 && q <= 31) ||
    (p === 192 && q === 168) ||
    (p === 192 && q === 0 && a[2] === 0) ||
    (p === 198 && (q === 18 || q === 19)) ||
    p >= 224
  )
}

function expandV6(ip: string): number[] | null {
  let s = ip.split('%')[0].toLowerCase()
  const m = s.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/)
  if (m) {
    const o = m[2].split('.').map(Number)
    if (o.length !== 4 || o.some((n) => !(n >= 0 && n <= 255))) return null
    s = m[1] + ((o[0] << 8) | o[1]).toString(16) + ':' + ((o[2] << 8) | o[3]).toString(16)
  }
  const halves = s.split('::')
  if (halves.length > 2) return null
  const head = halves[0] ? halves[0].split(':') : []
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : []
  let groups: string[]
  if (halves.length === 2) {
    const fill = 8 - head.length - tail.length
    if (fill < 0) return null
    groups = [...head, ...Array(fill).fill('0'), ...tail]
  } else groups = head
  if (groups.length !== 8) return null
  const out = groups.map((g) => parseInt(g, 16))
  return out.some((n) => Number.isNaN(n) || n < 0 || n > 0xffff) ? null : out
}

function ipClass(ip: string): string {
  const v4 = (a: number[]) =>
    a[0] === 127 ? 'loopback'
    : a[0] === 169 && a[1] === 254 ? 'link-local / cloud metadata'
    : a[0] === 100 ? 'CGNAT'
    : a[0] === 0 ? 'unspecified'
    : a[0] >= 224 ? 'multicast/reserved'
    : 'private network'
  const fam = net.isIP(ip)
  if (!ipBlocked(ip)) return fam === 4 ? 'public IPv4' : 'public IPv6'
  if (fam === 4) return v4(ip.split('.').map(Number))
  const g = expandV6(ip)
  if (!g) return 'invalid'
  if (g.slice(0, 7).every((x) => x === 0)) return g[7] === 1 ? 'loopback' : 'unspecified'
  if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff)
    return 'IPv4-mapped ' + v4([g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255])
  if ((g[0] & 0xfe00) === 0xfc00) return 'unique-local (private)'
  if ((g[0] & 0xffc0) === 0xfe80) return 'link-local'
  if ((g[0] & 0xff00) === 0xff00) return 'multicast'
  return 'reserved'
}

function ipBlocked(ip: string): boolean {
  const fam = net.isIP(ip)
  if (fam === 4) return v4Private(ip.split('.').map(Number))
  if (fam === 6) {
    const g = expandV6(ip)
    if (!g) return true
    const allZeroTo = (n: number) => g.slice(0, n).every((x) => x === 0)
    if (allZeroTo(7) && (g[7] === 0 || g[7] === 1)) return true // :: and ::1
    // ::ffff:a.b.c.d (mapped), ::a.b.c.d (compat), 64:ff9b::/96 (NAT64)
    const embedded = [g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255]
    if (allZeroTo(5) && g[5] === 0xffff) return v4Private(embedded)
    if (allZeroTo(6)) return v4Private(embedded)
    if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return v4Private(embedded)
    if ((g[0] & 0xfe00) === 0xfc00) return true // fc00::/7
    if ((g[0] & 0xffc0) === 0xfe80) return true // fe80::/10
    if ((g[0] & 0xffc0) === 0xfec0) return true // site-local
    if ((g[0] & 0xff00) === 0xff00) return true // multicast
    if (g[0] === 0x2001 && g[1] === 0x0db8) return true // doc
    return false
  }
  return true
}

/* ---------- URL validation (quiet helpers, throw JdError) ---------- */
function parseRaw(raw: string): URL {
  try {
    return new URL(raw)
  } catch {
    throw new JdError('bad_url', 'That does not look like a valid URL.')
  }
}
function chkScheme(u: URL): string {
  if (u.protocol !== 'http:' && u.protocol !== 'https:')
    throw new JdError('bad_url', `Scheme "${u.protocol.replace(':', '')}" is not allowed. Only http and https.`)
  return `${u.protocol.replace(':', '')} only`
}
function chkCreds(u: URL): string {
  if (u.username || u.password) throw new JdError('bad_url', 'URLs with credentials are not allowed.')
  return 'No credentials in URL'
}
function chkPort(u: URL): string {
  const port = u.port || (u.protocol === 'https:' ? '443' : '80')
  if (port !== '80' && port !== '443') throw new JdError('blocked', `Port ${port} is not allowed. Only 80 and 443.`, 403)
  return `Port ${port}`
}
function bareHost(u: URL): string {
  return u.hostname.replace(/^\[|\]$/g, '').toLowerCase()
}
function chkHost(u: URL): string {
  const h = bareHost(u)
  if (!h || h === 'localhost' || /\.(localhost|local|internal|localdomain|lan|home\.arpa)$/.test(h))
    throw new JdError('blocked', 'Local or internal hostnames are not allowed.', 403)
  if (net.isIP(h) && ipBlocked(h))
    throw new JdError('blocked', `Raw IP address is in a blocked range (${ipClass(h)}).`, 403)
  return net.isIP(h) ? 'Public literal IP address' : 'Public hostname'
}
async function lookupAddrs(u: URL): Promise<{ address: string; family: number }[]> {
  const h = bareHost(u)
  if (net.isIP(h)) return [{ address: h, family: net.isIP(h) }]
  let addrs: { address: string; family: number }[]
  try {
    addrs = await dns.promises.lookup(h, { all: true })
  } catch {
    throw new JdError('fetch_failed', 'Could not resolve that host.', 502)
  }
  if (!addrs.length) throw new JdError('fetch_failed', 'Could not resolve that host.', 502)
  return addrs
}
function chkRange(addrs: { address: string }[]): string {
  const bad = addrs.find((a) => ipBlocked(a.address))
  if (bad) throw new JdError('blocked', `Host resolves to a blocked range (${ipClass(bad.address)}).`, 403)
  return `All ${addrs.length} address${addrs.length > 1 ? 'es are' : ' is'} public (no private, loopback, link-local, CGNAT, metadata or multicast)`
}
/** Full quiet validation for redirect hops. */
async function validateHop(u: URL): Promise<{ address: string; family: number }> {
  chkScheme(u)
  chkCreds(u)
  chkPort(u)
  chkHost(u)
  const addrs = await lookupAddrs(u)
  chkRange(addrs)
  return addrs[0]
}

/* ---------- safety trace ---------- */
interface SafetyItem { id: string; label: string; ok: boolean; detail: string; ms: number }
const LABELS: Record<string, string> = {
  scheme: 'Scheme',
  credentials: 'Credentials',
  port: 'Port',
  host: 'Hostname',
  dns: 'DNS',
  'ip-range': 'IP range',
  redirects: 'Redirects',
  tls: 'Transport',
  'content-type': 'Content type',
  size: 'Size cap',
  'login-wall': 'Bot / login wall',
}
class Trace {
  safety: SafetyItem[] = []
  fetchMs: number | null = null
  extractMs: number | null = null
  fetchNote = ''
  extractNote = ''
  has(id: string) {
    return this.safety.some((s) => s.id === id)
  }
  add(id: string, ok: boolean, detail: string, ms = 0) {
    this.safety.push({ id, label: LABELS[id] ?? id, ok, detail, ms: Math.round(ms * 10) / 10 })
  }
  async run(id: string, fn: () => string | Promise<string>): Promise<void> {
    const t = performance.now()
    try {
      const detail = await fn()
      this.add(id, true, detail, performance.now() - t)
    } catch (e) {
      this.add(id, false, e instanceof JdError ? e.message : 'Check failed.', performance.now() - t)
      throw e
    }
  }
  stages() {
    const sMs = this.safety.reduce((a, s) => a + s.ms, 0)
    const failed = this.safety.find((s) => !s.ok)
    const out: { id: 'safety' | 'fetch' | 'extract'; ms: number; note: string }[] = [
      {
        id: 'safety',
        ms: Math.round(sMs),
        note: failed ? `Blocked at ${failed.id}` : `${this.safety.length} checks passed`,
      },
    ]
    if (this.fetchMs != null) out.push({ id: 'fetch', ms: Math.round(this.fetchMs), note: this.fetchNote })
    if (this.extractMs != null) out.push({ id: 'extract', ms: Math.round(this.extractMs), note: this.extractNote })
    return out
  }
}

interface Hop {
  status: number
  headers: http.IncomingHttpHeaders
  body: Buffer
}

function requestPinned(u: URL, addr: { address: string; family: number }, signal: AbortSignal): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const mod = u.protocol === 'https:' ? https : http
    const req = mod.request(
      {
        protocol: u.protocol,
        hostname: u.hostname.replace(/^\[|\]$/g, ''),
        port: u.port || undefined,
        path: u.pathname + u.search,
        method: 'GET',
        agent: false,
        servername: net.isIP(u.hostname) ? undefined : u.hostname,
        headers: {
          'User-Agent': UA,
          Accept: 'text/html,application/xhtml+xml,text/plain,application/json;q=0.9',
          'Accept-Encoding': 'identity',
          'Accept-Language': 'en',
        },
        // pin to the validated IP: no second DNS lookup (anti-rebinding)
        lookup: ((_h: string, opts: unknown, cb: (...a: unknown[]) => void) => {
          const o = opts as { all?: boolean }
          if (o && o.all) cb(null, [{ address: addr.address, family: addr.family }])
          else cb(null, addr.address, addr.family)
        }) as never,
        signal,
      },
      (res) => {
        const status = res.statusCode ?? 0
        const headers = res.headers
        if (status >= 300 && status < 400) {
          res.resume()
          resolve({ status, headers, body: Buffer.alloc(0) })
          return
        }
        const ct = String(headers['content-type'] ?? '').toLowerCase()
        const bodyless = status === 401 || status === 403 || status === 999 || status === 429
        if (!bodyless && !OK_TYPES.some((t) => ct.includes(t))) {
          res.destroy()
          reject(new JdError('unsupported', 'That link is not a web page (HTML or text only).', 415, 'content-type'))
          return
        }
        const len = Number(headers['content-length'])
        if (len > MAX_BYTES) {
          res.destroy()
          reject(new JdError('too_large', 'That page is too large to scan.', 413, 'size'))
          return
        }
        const chunks: Buffer[] = []
        let total = 0
        res.on('data', (c: Buffer) => {
          total += c.length
          if (total > MAX_BYTES) {
            res.destroy()
            reject(new JdError('too_large', 'That page is too large to scan.', 413, 'size'))
            return
          }
          chunks.push(c)
        })
        res.on('end', () => resolve({ status, headers, body: Buffer.concat(chunks) }))
        res.on('error', reject)
      }
    )
    req.on('error', reject)
    req.end()
  })
}

interface FetchCtx { hops: number; current: URL }

async function fetchFollow(start: URL, firstAddr: { address: string; family: number }, ctx: FetchCtx): Promise<Hop> {
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  let u = start
  let addr = firstAddr
  ctx.current = u
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    ctx.hops = i
    ctx.current = u
    let hop: Hop
    try {
      hop = await requestPinned(u, addr, signal)
    } catch (e) {
      if (e instanceof JdError) throw e
      throw new JdError('fetch_failed', 'Could not fetch that page.', 502)
    }
    if (hop.status >= 300 && hop.status < 400 && hop.headers.location) {
      if (i === MAX_REDIRECTS) throw new JdError('fetch_failed', 'Too many redirects.', 502, 'redirects')
      try {
        u = new URL(String(hop.headers.location), u)
        addr = await validateHop(u)
      } catch (e) {
        if (e instanceof JdError) throw new JdError(e.code, `Redirect hop ${i + 1} rejected: ${e.message}`, e.status, 'redirects')
        throw new JdError('fetch_failed', 'Bad redirect.', 502, 'redirects')
      }
      continue
    }
    return hop
  }
  throw new JdError('fetch_failed', 'Too many redirects.', 502, 'redirects')
}

/* ---------- text extraction ---------- */
const ENT: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-',
  hellip: '...', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', bull: '-', middot: '-', copy: '(c)',
}
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)
      return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ' '
    }
    return ENT[e.toLowerCase()] ?? m
  })
}
function htmlToText(html: string): string {
  let s = html
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|nav|footer|header|svg|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/ul|\/ol)\b[^>]*>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '\n- ')
    .replace(/<[^>]+>/g, ' ')
  s = decode(s)
  return s
    .replace(/[ \t\f\v ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function metaContent(html: string, prop: string): string {
  const re = new RegExp(`<meta\\b[^>]*(?:property|name)=["']${prop}["'][^>]*>`, 'i')
  const tag = html.match(re)?.[0]
  const c = tag?.match(/content=["']([^"']*)["']/i)?.[1]
  return c ? decode(c).trim() : ''
}

function findJobPosting(node: any): any | null {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const n of node) {
      const r = findJobPosting(n)
      if (r) return r
    }
    return null
  }
  const t = node['@type']
  if (t === 'JobPosting' || (Array.isArray(t) && t.includes('JobPosting'))) return node
  if (node['@graph']) return findJobPosting(node['@graph'])
  return null
}
const str = (v: any): string => {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (Array.isArray(v)) return v.map(str).filter(Boolean).join(', ')
  if (typeof v === 'object') return str(v.name ?? v.value ?? v.description ?? v.credentialCategory ?? '')
  return String(v)
}
function fromJsonLd(html: string): { title: string; text: string } | null {
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html))) {
    try {
      const jp = findJobPosting(JSON.parse(m[1].trim()))
      if (jp) return jobPostingText(jp)
    } catch {
      /* ignore bad JSON-LD */
    }
  }
  return null
}
function jobPostingText(jp: any): { title: string; text: string } {
  const title = decode(str(jp.title)).trim()
  const parts: string[] = []
  if (title) parts.push(title)
  const org = str(jp.hiringOrganization)
  if (org) parts.push(`Company: ${org}`)
  const loc = str(jp.jobLocation?.address?.addressLocality ?? jp.jobLocation) || str(jp.jobLocationType)
  if (loc) parts.push(`Location: ${loc}`)
  if (jp.employmentType) parts.push(`Employment type: ${str(jp.employmentType)}`)
  const desc = str(jp.description)
  if (desc) parts.push(htmlToText(decode(desc).includes('<') ? decode(desc) : desc))
  for (const [label, key] of [
    ['Skills', 'skills'],
    ['Qualifications', 'qualifications'],
    ['Experience requirements', 'experienceRequirements'],
    ['Education requirements', 'educationRequirements'],
    ['Responsibilities', 'responsibilities'],
  ] as const) {
    const v = str(jp[key])
    if (v) parts.push(`${label}: ${htmlToText(v)}`)
  }
  return { title, text: parts.join('\n\n') }
}

function extract(body: string, ct: string): { title: string; text: string } {
  if (ct.includes('json')) {
    try {
      const jp = findJobPosting(JSON.parse(body))
      if (jp) return jobPostingText(jp)
    } catch {
      /* fallthrough */
    }
    return { title: '', text: body }
  }
  if (!ct.includes('html')) return { title: '', text: body }
  const ld = fromJsonLd(body)
  const titleTag = body.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]
  const pageTitle = ld?.title || metaContent(body, 'og:title') || (titleTag ? decode(titleTag).trim() : '')
  if (ld && ld.text.length > 150) return { title: pageTitle, text: ld.text }
  return { title: pageTitle, text: htmlToText(body) }
}

/* ---------- handler ---------- */
const tokens = new Map<string, { key: string; exp: number }>()
function newToken(key: string): string {
  const now = Date.now()
  for (const [k, v] of tokens) if (v.exp < now) tokens.delete(k)
  const id = randomBytes(9).toString('hex')
  tokens.set(id, { key, exp: now + 60_000 })
  return id
}

export async function POST(req: NextRequest) {
  const ip = (req.headers.get('x-forwarded-for')?.split(',')[0] || req.headers.get('x-real-ip') || 'local').trim()
  const tr = new Trace()
  const reply = (body: Record<string, unknown>, status = 200) =>
    NextResponse.json({ ...body, safety: tr.safety, stages: tr.stages() }, { status })
  const fail = (code: ErrCode, message: string, status: number) =>
    reply({ ok: false, error: code, message, verdict: 'blocked' }, status)

  let url = ''
  let precheck = false
  let token = ''
  try {
    const b = await req.json()
    url = typeof b?.url === 'string' ? b.url.trim() : ''
    precheck = b?.precheck === true
    token = typeof b?.precheckToken === 'string' ? b.precheckToken : ''
  } catch {
    /* handled below */
  }

  // rate limit: once per URL (a valid precheck token skips the recount)
  const key = `${ip}|${url}`
  let skip = false
  if (token) {
    const t = tokens.get(token)
    if (t && t.key === key && t.exp > Date.now()) {
      tokens.delete(token)
      skip = true
    }
  }
  if (!skip && limited(ip)) return fail('rate_limited', 'Too many requests. Try again in a minute.', 429)

  if (!url || url.length > 2000) {
    tr.add('scheme', false, 'Provide a job posting URL.')
    return fail('bad_url', 'Provide a job posting URL.', 400)
  }

  const ctx: FetchCtx = { hops: 0, current: new URL('http://invalid.invalid') }
  let tlsDone = false
  const redirTls = (finalUrl: URL) => {
    if (tlsDone) return
    tlsDone = true
    tr.add('redirects', true, `${ctx.hops} redirect hop${ctx.hops === 1 ? '' : 's'}, each re-validated. Final host ${finalUrl.hostname}`)
    tr.add(
      'tls',
      true,
      finalUrl.protocol === 'https:' ? 'https (encrypted)' : 'unencrypted http',
    )
  }

  try {
    let u!: URL
    let addrs!: { address: string; family: number }[]
    await tr.run('scheme', () => {
      u = parseRaw(url)
      return chkScheme(u)
    })
    await tr.run('credentials', () => chkCreds(u))
    await tr.run('port', () => chkPort(u))
    await tr.run('host', () => chkHost(u))
    await tr.run('dns', async () => {
      addrs = await lookupAddrs(u)
      if (net.isIP(bareHost(u))) return 'Literal IP, no lookup needed'
      const first = addrs[0].address
      const fam = net.isIP(first) === 6 ? 'IPv6' : 'IPv4'
      return `Resolved ${addrs.length} address${addrs.length > 1 ? 'es' : ''}. First: ${ipBlocked(first) ? `${ipClass(first)} ${fam}` : `public ${fam} ${first}`}`
    })
    await tr.run('ip-range', () => chkRange(addrs))

    if (precheck) {
      return reply({ ok: true, verdict: 'safe', safeHost: u.hostname, precheckToken: newToken(key) })
    }

    // ---- fetch ----
    const tf = performance.now()
    let hop: Hop
    try {
      hop = await fetchFollow(u, addrs[0], ctx)
    } finally {
      tr.fetchMs = performance.now() - tf
      tr.fetchNote = `${ctx.hops} redirect hop${ctx.hops === 1 ? '' : 's'}`
    }
    const finalUrl = ctx.current
    redirTls(finalUrl)
    const host = finalUrl.hostname.replace(/^www\./, '')
    const wallHost = /(^|\.)(linkedin\.com|indeed\.com)$/i.test(finalUrl.hostname)

    if ([401, 403, 999].includes(hop.status)) throw new JdError('login_wall', PASTE_MSG, 422, 'login-wall')
    if (hop.status === 429) throw new JdError('fetch_failed', 'The site is rate limiting us. Try again later.', 502)
    if (hop.status >= 400 || hop.status < 200)
      throw new JdError('fetch_failed', `The site responded with status ${hop.status}.`, 502)

    const ct = String(hop.headers['content-type'] ?? '').toLowerCase()
    const okType = OK_TYPES.find((t) => ct.includes(t))
    if (!okType) throw new JdError('unsupported', 'That link is not a web page (HTML or text only).', 415, 'content-type')
    tr.add('content-type', true, `Accepted ${okType}`)
    tr.add('size', true, `${hop.body.length.toLocaleString('en-US')} bytes read (cap ${MAX_BYTES.toLocaleString('en-US')})`)

    const te = performance.now()
    const body = hop.body.toString('utf8')
    const { title, text } = extract(body, ct)
    tr.extractMs = performance.now() - te
    tr.extractNote = `${text.length.toLocaleString('en-US')} chars extracted`

    const tw = performance.now()
    const looksWall =
      (wallHost &&
        /(authwall|\/login|\/uas\/login|\/signup|sign in to|join linkedin|secure\.indeed\.com\/auth)/i.test(
          finalUrl.pathname + ' ' + body.slice(0, 20000),
        ) &&
        !/"@type"\s*:\s*"JobPosting"/.test(body)) ||
      (text.length < 300 && /sign[ -]?in|log[ -]?in|captcha|verify you are human|access denied/i.test(text))
    if (looksWall) {
      tr.add('login-wall', false, 'Looks like a login wall or bot block', performance.now() - tw)
      throw new JdError('login_wall', PASTE_MSG, 422, 'login-wall')
    }
    tr.add('login-wall', true, 'Not a login wall or bot block', performance.now() - tw)
    if (!text) throw new JdError('unsupported', 'No readable text found on that page.', 422)

    const out = text.slice(0, MAX_CHARS)
    return reply({
      ok: true,
      text: out,
      title: title.slice(0, 200),
      host,
      chars: out.length,
      verdict: 'safe',
      safeHost: finalUrl.hostname,
    })
  } catch (e) {
    const err = e instanceof JdError ? e : new JdError('fetch_failed', 'Could not fetch that page.', 502)
    if (err.checkId === 'content-type' || err.checkId === 'size') redirTls(ctx.current)
    if (err.checkId && !tr.has(err.checkId)) tr.add(err.checkId, false, err.message)
    return fail(err.code, err.message, err.status)
  }
}
