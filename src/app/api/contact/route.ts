import { NextResponse } from 'next/server';
import { toPayload, validate } from '@/lib/contact';

/* Contact / demo request endpoint.
   Forwards a validated request as JSON to CONTACT_WEBHOOK_URL (your CRM, a form service or
   an email relay such as a Zapier/Make hook, HubSpot, or a small mail function).
   Optional CONTACT_WEBHOOK_TOKEN is sent as a Bearer token.
   With no endpoint configured it answers 503, so the form never claims a request was sent
   when it was not. See README.md › Contact form. */

export const runtime = 'nodejs';

/* Cloudflare Turnstile server-side check. Every request must carry a valid, unused token;
   without TURNSTILE_SECRET_KEY the endpoint refuses rather than skipping the check. */
async function verifyCaptcha(body: unknown, request: Request): Promise<'ok' | 'invalid' | 'not_configured'> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error('[contact] TURNSTILE_SECRET_KEY is not set; request refused.');
    return 'not_configured';
  }
  const token = (body as Record<string, unknown>)?.captcha;
  if (typeof token !== 'string' || !token || token.length > 2048) return 'invalid';

  const form = new URLSearchParams({ secret, response: token });
  const ip = request.headers.get('cf-connecting-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (ip) form.set('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(8_000),
    });
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (!data.success) console.warn('[contact] captcha rejected', data['error-codes']);
    return data.success ? 'ok' : 'invalid';
  } catch (err) {
    console.error('[contact] captcha verification failed', err);
    return 'invalid';
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  // honeypot: real visitors never fill this hidden field
  if (body && typeof body === 'object' && (body as Record<string, unknown>).website) {
    return NextResponse.json({ ok: true });
  }

  const payload = toPayload(body);
  const errors = validate(payload);
  if (Object.keys(errors).length) {
    return NextResponse.json({ ok: false, error: 'validation', fields: Object.keys(errors) }, { status: 422 });
  }

  const captcha = await verifyCaptcha(body, request);
  if (captcha !== 'ok') {
    return captcha === 'not_configured'
      ? NextResponse.json({ ok: false, error: 'captcha_not_configured' }, { status: 503 })
      : NextResponse.json({ ok: false, error: 'captcha' }, { status: 403 });
  }

  const endpoint = process.env.CONTACT_WEBHOOK_URL;
  if (!endpoint) {
    console.error('[contact] CONTACT_WEBHOOK_URL is not set; request not delivered.');
    return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 503 });
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(process.env.CONTACT_WEBHOOK_TOKEN ? { Authorization: `Bearer ${process.env.CONTACT_WEBHOOK_TOKEN}` } : {}),
      },
      body: JSON.stringify({ ...payload, submittedAt: new Date().toISOString(), source: 'sofscript.com/contact' }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error(`[contact] endpoint answered ${res.status}`);
      return NextResponse.json({ ok: false, error: 'upstream' }, { status: 502 });
    }
  } catch (err) {
    console.error('[contact] delivery failed', err);
    return NextResponse.json({ ok: false, error: 'upstream' }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
