import { NextResponse } from 'next/server';
import { esc, inboxAddress, mailConfigured, sendMail } from '@/lib/mail';

export const runtime = 'nodejs';

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 500) hits.clear();
  return arr.length > 5; // 5 messages per 10 minutes per IP
}

export async function POST(request: Request) {
  const to = inboxAddress();
  if (!mailConfigured() || !to) return NextResponse.json({ error: 'Email is not configured. Please email me directly.' }, { status: 503 });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) return NextResponse.json({ error: 'Too many messages. Please try again later.' }, { status: 429 });
  try {
    const body = await request.json();
    if (body?.website) return NextResponse.json({ ok: true }); // honeypot
    const name = String(body?.name ?? '').trim().slice(0, 120);
    const email = String(body?.email ?? '').trim().slice(0, 200);
    const message = String(body?.message ?? '').trim().slice(0, 5000);
    if (!name || !email || !message) return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    const r = await sendMail({
      to,
      replyTo: email,
      subject: `New contact form submission from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      html: `<div style="font-family:Arial,Helvetica,sans-serif;line-height:1.6;color:#111827"><h2>New contact form submission</h2><p><strong>Name:</strong> ${esc(name)}</p><p><strong>Email:</strong> ${esc(email)}</p><p><strong>Message:</strong></p><pre style="white-space:pre-wrap;font-family:inherit">${esc(message)}</pre></div>`,
      tags: [{ name: 'source', value: 'contact-form' }],
    });
    if (!r.ok) return NextResponse.json({ error: 'Failed to send email.' }, { status: 502 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
  }
}
