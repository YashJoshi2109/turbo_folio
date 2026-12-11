import { NextResponse } from 'next/server';
import { Resend } from 'resend';

const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

export async function POST(request: Request) {
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key) return NextResponse.json({ error: 'Email is not configured. Please email me directly.' }, { status: 503 });
    const resend = new Resend(key);
    const body = await request.json();
    const name = String(body?.name ?? '').slice(0, 120);
    const email = String(body?.email ?? '').slice(0, 200);
    const message = String(body?.message ?? '').slice(0, 5000);

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'All fields are required.' }, { status: 400 });
    }

    const toEmail = 'yashjosh7486@gmail.com';

    const subject = `New contact form submission from ${name}`;
    const textContent = `You received a new message from your portfolio contact form.\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`;
    const htmlContent = `
      <div style="font-family: Arial, Helvetica, sans-serif; line-height: 1.6; color: #111827;">
        <h2>New Contact Form Submission</h2>
        <p><strong>Name:</strong> ${esc(name)}</p>
        <p><strong>Email:</strong> ${esc(email)}</p>
        <p><strong>Message:</strong></p>
        <pre style="white-space: pre-wrap; font-family: inherit;">${esc(message)}</pre>
      </div>
    `;

    const { error } = await resend.emails.send({
      from: 'Portfolio Contact <onboarding@resend.dev>',
      to: toEmail,
      subject,
      text: textContent,
      html: htmlContent,
      replyTo: email,
    });

    if (error) {
      return NextResponse.json({ error: 'Failed to send email.' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}


