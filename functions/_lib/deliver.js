const DEFAULT_TO = 'travis@foothillsamish.com';

export async function deliverLead(env, { subject, text, html, replyTo, attachments }) {
  const to = String(env.LEAD_TO_EMAIL || DEFAULT_TO).trim();
  const from = String(env.LEAD_FROM_EMAIL || '').trim();
  const key = String(env.RESEND_API_KEY || '').trim();
  if (!key || !from) return { ok: false, code: 'not_configured' };
  const payload = {
    from,
    to: [to],
    subject,
    text,
    reply_to: replyTo || undefined,
  };
  if (html) payload.html = html;
  if (attachments?.length) payload.attachments = attachments;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return { ok: false, code: 'send_failed' };
  return { ok: true };
}

export async function subscribeOmnisend(env, email, tags = ['website-signup']) {
  const key = String(env.OMNISEND_API_KEY || '').trim();
  if (!key) return { ok: false, code: 'not_configured' };
  const tagList = Array.isArray(tags) && tags.length ? tags : ['website-signup'];
  const res = await fetch('https://api.omnisend.com/v3/contacts', {
    method: 'POST',
    headers: { 'X-API-KEY': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      identifiers: [{
        type: 'email',
        id: email,
        channels: { email: { status: 'subscribed', statusDate: new Date().toISOString() } },
      }],
      tags: tagList,
    }),
  });
  if (res.ok || res.status === 409) return { ok: true };
  return { ok: false, code: 'send_failed' };
}

export async function checkTurnstile(env, token, request) {
  const secret = String(env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) return { ok: true };
  const turnstileToken = typeof token === 'string' ? token.trim() : '';
  if (!turnstileToken) return { ok: false };
  const body = new URLSearchParams({ secret, response: turnstileToken });
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return { ok: data.success === true };
  } catch {
    return { ok: false };
  }
}
