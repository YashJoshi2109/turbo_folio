import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';

/**
 * Resend webhook receiver (Svix-signed). Verifies the signature and timestamp, then records delivery
 * events (sent, delivered, bounced, complained, ...) in the server log. Nothing is stored.
 * Set RESEND_WEBHOOK_SECRET to the signing secret (whsec_...) of the webhook in the Resend dashboard.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function verify(raw: string, id: string, ts: string, sigHeader: string, secret: string) {
  const age = Math.abs(Date.now() / 1000 - Number(ts));
  if (!Number.isFinite(age) || age > 300) return false; // 5 minute replay window
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64');
  const expected = createHmac('sha256', key).update(`${id}.${ts}.${raw}`).digest();
  return sigHeader.split(' ').some((part) => {
    const [v, sig] = part.split(',');
    if (v !== 'v1' || !sig) return false;
    const got = Buffer.from(sig, 'base64');
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

export async function POST(req: Request) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'not_configured' }, { status: 503 });
  const raw = await req.text();
  if (raw.length > 100_000) return NextResponse.json({ error: 'too_large' }, { status: 413 });
  const id = req.headers.get('svix-id') || '';
  const ts = req.headers.get('svix-timestamp') || '';
  const sig = req.headers.get('svix-signature') || '';
  if (!id || !ts || !sig || !verify(raw, id, ts, sig, secret)) return NextResponse.json({ error: 'invalid_signature' }, { status: 401 });

  try {
    const evt = JSON.parse(raw) as { type?: string; data?: { email_id?: string; to?: string[]; subject?: string } };
    // Log type and ids only; no recipient addresses or content.
    console.log('[resend-webhook]', evt.type, evt.data?.email_id ?? '');
  } catch {
    return NextResponse.json({ error: 'bad_json' }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
