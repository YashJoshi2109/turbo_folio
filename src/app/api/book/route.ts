import { NextResponse } from 'next/server';
import { randomBytes, randomUUID } from 'node:crypto';
import { esc, inboxAddress, mailConfigured, sendMail } from '@/lib/mail';
import { buildIcs } from '@/lib/ics';
import { SCHEDULE, formatInTz, isValidSlot, isValidTimeZone, tzAbbrev } from '@/lib/schedule-config';

export const runtime = 'nodejs';

const WINDOW_MS = 15 * 60_000;
const MAX_HITS = 4;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 500) hits.clear();
  return arr.length > MAX_HITS;
}

const bad = (error: string, field?: string) => NextResponse.json({ ok: false, error, field }, { status: 400 });
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim() : '').slice(0, max + 1);

const when = (ms: number, tz: string) =>
  `${formatInTz(ms, tz, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}, ${formatInTz(ms, tz, { hour: 'numeric', minute: '2-digit' })} ${tzAbbrev(ms, tz)}`;

export async function POST(request: Request) {
  const to = inboxAddress();
  if (!mailConfigured() || !to) {
    return NextResponse.json({ ok: false, error: 'Booking requests by email are not available right now. Please email me directly instead.' }, { status: 503 });
  }
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) return NextResponse.json({ ok: false, error: 'Too many requests. Please try again in a few minutes.' }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 20_000) return bad('Request too large.');
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object') return bad('Invalid request.');
  } catch {
    return bad('Invalid request.');
  }

  if (body.website) return NextResponse.json({ ok: true, ref: 'ok', confirmationSent: false, ics: '' }); // honeypot: pretend success

  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const company = clean(body.company, 120);
  const message = clean(body.message, 2000);
  const link = clean(body.link, 300);
  const type = body.meetingType;
  const duration = body.duration;
  const start = body.start;

  if (!name) return bad('Please enter your name.', 'name');
  if (name.length > 120) return bad('Name is too long (120 characters max).', 'name');
  if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/.test(email) || email.length > 200) return bad('Please enter a valid email address.', 'email');
  if (company.length > 120) return bad('Company is too long (120 characters max).', 'company');
  if (message.length > 2000) return bad('Message is too long (2000 characters max).', 'message');
  if (link) {
    let ok = link.length <= 300;
    try { const u = new URL(link); ok = ok && (u.protocol === 'http:' || u.protocol === 'https:'); } catch { ok = false; }
    if (!ok) return bad('Link must be a valid http(s) URL (300 characters max).', 'link');
  }
  if (typeof type !== 'string' || !(SCHEDULE.meetingTypes as readonly string[]).includes(type)) return bad('Please choose a meeting type.', 'meetingType');
  if (!(SCHEDULE.durations as readonly number[]).includes(duration as number)) return bad('Please choose a duration.', 'duration');
  if (!isValidSlot(start, duration)) return bad('That time is no longer available. Please pick another slot.', 'start');
  if (body.consent !== true) return bad('Please confirm the consent checkbox.', 'consent');

  const visitorTz = isValidTimeZone(body.tz) ? (body.tz as string) : 'UTC';
  const startMs = Date.parse(start as string);
  const endMs = startMs + (duration as number) * 60_000;
  const ref = randomBytes(4).toString('hex').toUpperCase();
  const uid = `${randomUUID()}@portfolio-schedule`;

  const ctWhen = when(startMs, SCHEDULE.timezone);
  const visitorWhen = when(startMs, visitorTz);
  const subject = `Call request: ${type} with ${name.replace(/[\r\n]+/g, ' ')} on ${formatInTz(startMs, SCHEDULE.timezone, { month: 'short', day: 'numeric' })} ${formatInTz(startMs, SCHEDULE.timezone, { hour: 'numeric', minute: '2-digit' })} ${tzAbbrev(startMs, SCHEDULE.timezone)}`;

  const details = [
    `Name: ${name}`, `Email: ${email}`, company && `Company: ${company}`, `Meeting type: ${type}`, `Duration: ${duration} min`,
    link && `Role or link: ${link}`, message && `Agenda:\n${message}`,
  ].filter(Boolean).join('\n');

  const ics = buildIcs({
    uid, startMs, endMs, method: 'REQUEST', status: 'TENTATIVE',
    summary: `${type}: ${name}${company ? ` (${company})` : ''} [tentative]`,
    description: `${details}\n\nRequested via portfolio scheduler (ref ${ref}). Reply to the visitor by email to confirm.`,
    organizer: { name, email },
    attendees: [{ email: to }],
  });

  const row = (k: string, v: string) => `<tr><td style="padding:4px 12px 4px 0;color:#6b7280;vertical-align:top">${esc(k)}</td><td style="padding:4px 0">${v}</td></tr>`;
  const htmlYash = `<div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#111827">
<h2 style="margin:0 0 8px">Call request (tentative)</h2>
<p style="margin:0 0 12px"><strong>${esc(ctWhen)}</strong> (${duration} min)<br>Visitor's local time: ${esc(visitorWhen)}</p>
<table style="border-collapse:collapse">${[
    row('Name', esc(name)), row('Email', esc(email)), company && row('Company', esc(company)), row('Type', esc(type)),
    link && row('Role / link', `<a href="${esc(link)}">${esc(link)}</a>`), row('Ref', esc(ref)),
  ].filter(Boolean).join('')}</table>
${message ? `<p style="margin:12px 0 4px"><strong>Agenda</strong></p><pre style="white-space:pre-wrap;font-family:inherit;margin:0">${esc(message)}</pre>` : ''}
<p style="margin-top:16px"><strong>To accept:</strong> reply CONFIRM to this email.<br><strong>To decline or suggest another time:</strong> reply with Decline and an alternative.</p>
<p style="color:#6b7280;font-size:12px">The attached .ics adds this as a tentative event. Nothing is blocked automatically; no shared calendar is involved.</p></div>`;
  const textYash = `Call request (tentative)\n\n${ctWhen} (${duration} min)\nVisitor local time: ${visitorWhen}\n\n${details}\nRef: ${ref}\n\nTo accept: reply CONFIRM\nTo decline or suggest another time: reply Decline and an alternative.\n\nThe attached .ics adds this as a tentative event.`;

  const sent = await sendMail({
    to, replyTo: email, subject, html: htmlYash, text: textYash,
    attachments: [{ filename: 'call-request.ics', content: Buffer.from(ics, 'utf8').toString('base64'), contentType: 'text/calendar; method=REQUEST; charset=UTF-8' }],
    tags: [{ name: 'source', value: 'schedule' }],
  });
  if (!sent.ok) {
    console.error('[book] inbox send failed', sent.status, sent.error);
    return NextResponse.json({ ok: false, error: 'Could not send your request. Please email me directly instead.' }, { status: 502 });
  }

  // Visitor receipt: best effort (Resend's test sender can only deliver to the account owner until a domain is verified).
  const visitorIcs = buildIcs({
    uid, startMs, endMs, method: 'PUBLISH', status: 'TENTATIVE',
    summary: `Call with Yash Joshi: ${type} [requested]`,
    description: `Requested time (not confirmed until Yash replies by email). Ref ${ref}.`,
  });
  const htmlV = `<div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#111827">
<h2 style="margin:0 0 8px">Request received</h2>
<p>Hi ${esc(name)}, thanks for asking to talk. This is a request, not a confirmed booking. Yash replies by email to confirm or suggest another time.</p>
<p><strong>${esc(visitorWhen)}</strong><br>${esc(ctWhen)} in Dallas<br>${esc(type)}, ${duration} min. Ref ${esc(ref)}</p></div>`;
  const textV = `Request received\n\nHi ${name}, thanks for asking to talk. This is a request, not a confirmed booking. Yash replies by email to confirm or suggest another time.\n\n${visitorWhen}\n${ctWhen} in Dallas\n${type}, ${duration} min. Ref ${ref}`;
  const conf = await sendMail({ to: email, subject: `Call request received: ${formatInTz(startMs, visitorTz, { month: 'short', day: 'numeric' })} (ref ${ref})`, html: htmlV, text: textV, tags: [{ name: 'source', value: 'schedule-receipt' }] });

  return NextResponse.json({ ok: true, ref, confirmationSent: conf.ok, ics: visitorIcs });
}
