import { NextResponse } from 'next/server';
import { CATEGORIES, EMAIL_RE, HONEYPOT, LIMITS, MIN_DETAILS } from '@/lib/contact';
import { profile } from '@/lib/content';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Best-effort rate limit per IP (per server instance): 5 messages per 10 minutes.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  }
  return false;
}

const oneLine = (v: unknown) => String(v ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
const multiLine = (v: unknown) =>
  String(v ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
const esc = (v: string) => v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const fail = (status: number, error: string, extra: Record<string, unknown> = {}) => NextResponse.json({ ok: false, error, ...extra }, { status });

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, 'Invalid request.');
  }

  // Honeypot: hidden from people, ignored by autofill. Bots that fill it get a quiet success.
  if (oneLine(body[HONEYPOT])) {
    console.warn('contact: honeypot filled, message dropped', { len: oneLine(body[HONEYPOT]).length });
    return NextResponse.json({ ok: true, dropped: true });
  }

  const name = oneLine(body.name);
  const email = oneLine(body.email).toLowerCase();
  const rawCategory = oneLine(body.category);
  const category = (CATEGORIES as readonly string[]).includes(rawCategory) ? rawCategory : 'Not specified';
  const details = multiLine(body.details);

  const errors: Record<string, string> = {};
  if (!name) errors.name = 'Please add your name.';
  else if (name.length > LIMITS.name) errors.name = 'That name is too long.';
  if (!email || !EMAIL_RE.test(email) || email.length > LIMITS.email) errors.email = 'Please add a valid email address.';
  if (details.length < MIN_DETAILS) errors.details = 'Please add a few words about the project.';
  else if (details.length > LIMITS.details) errors.details = `Please keep it under ${LIMITS.details} characters.`;
  if (Object.keys(errors).length) return fail(422, 'Please check the highlighted fields.', { fields: errors });

  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';
  if (limited(ip)) return fail(429, 'Too many messages from this connection. Please try again in a few minutes.');

  const key = process.env.RESEND_API_KEY;
  if (!key) return fail(503, 'Sending is not set up yet.', { fallback: 'mailto' });

  const subject = `Project enquiry — ${category} — ${name}`;
  const text = [`Name: ${name}`, `Email: ${email}`, `Category: ${category}`, '', 'Project details:', details, '', '— Sent from the contact form on khubaibnazeer.me'].join('\n');
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.55;color:#111">
<p style="margin:0 0 4px"><strong>Name:</strong> ${esc(name)}</p>
<p style="margin:0 0 4px"><strong>Email:</strong> <a href="mailto:${esc(email)}">${esc(email)}</a></p>
<p style="margin:0 0 16px"><strong>Category:</strong> ${esc(category)}</p>
<p style="margin:0 0 6px"><strong>Project details</strong></p>
<p style="margin:0;white-space:pre-wrap">${esc(details)}</p>
<p style="margin:24px 0 0;color:#777;font-size:13px">Sent from the contact form on khubaibnazeer.me</p>
</div>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>',
        to: [process.env.CONTACT_TO || profile.email],
        reply_to: email,
        subject,
        text,
        html
      }),
      signal: AbortSignal.timeout(10000)
    });
    const out = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok || !out.id) {
      console.error('contact: Resend error', res.status, JSON.stringify(out).slice(0, 300));
      return fail(502, 'The message could not be sent right now.', { fallback: 'mailto' });
    }
    console.log('contact: sent', { id: out.id, category });
    return NextResponse.json({ ok: true, id: out.id });
  } catch (e) {
    console.error('Resend request failed', e);
    return fail(502, 'The message could not be sent right now.', { fallback: 'mailto' });
  }
}

export function GET() {
  return fail(405, 'Use POST.');
}
