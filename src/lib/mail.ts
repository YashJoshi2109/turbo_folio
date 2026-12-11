/** Minimal Resend REST client (no SDK). Server-only: reads RESEND_API_KEY from the environment. */
export type MailAttachment = { filename: string; content: string /* base64 */; contentType?: string };

export type MailInput = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  from?: string;
  attachments?: MailAttachment[];
  tags?: { name: string; value: string }[];
};

export const esc = (v: unknown) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export const mailConfigured = () => !!process.env.RESEND_API_KEY;
export const inboxAddress = () => process.env.CONTACT_TO_EMAIL || '';
/** Without a verified domain Resend only delivers from onboarding@resend.dev to the account owner's own address. */
export const fromAddress = () => process.env.MAIL_FROM || 'Yash Joshi Portfolio <onboarding@resend.dev>';

export async function sendMail(m: MailInput): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  if (process.env.MAIL_DRY_RUN === '1') return { ok: true, id: 'dry-run' }; // local testing: never sends
  const key = process.env.RESEND_API_KEY;
  if (!key) return { ok: false, status: 503, error: 'not_configured' };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: m.from || fromAddress(),
        to: Array.isArray(m.to) ? m.to : [m.to],
        subject: m.subject.replace(/[\r\n]+/g, ' ').slice(0, 200),
        html: m.html,
        text: m.text,
        reply_to: m.replyTo,
        attachments: m.attachments,
        tags: m.tags,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const j = (await r.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!r.ok) return { ok: false, status: r.status, error: j.message || 'send_failed' };
    return { ok: true, id: j.id || '' };
  } catch {
    return { ok: false, status: 504, error: 'timeout' };
  }
}
