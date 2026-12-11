import { honeypotTripped, validate } from './validate.js';
import { checkTurnstile, deliverLead, subscribeOmnisend } from './deliver.js';

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function wantsJson(request) {
  const accept = request.headers.get('accept') || '';
  return accept.includes('application/json') || request.headers.get('x-requested-with') === 'fetch';
}

function page(ok, message) {
  const title = ok ? 'Message sent' : 'Message not sent';
  return new Response(
    `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>${title}</title><p>${escapeHtml(message)}</p><p><a href="/">Back to Foothills Amish Furniture</a></p>`,
    { status: ok ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  );
}

function respond(request, data, status) {
  if (wantsJson(request)) return json(data, status);
  const message = data.ok
    ? 'Thank you. We received it and will reply within one business day.'
    : (data.error || 'We could not send that. Please call (864) 457-2400.');
  return page(!!data.ok, message);
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

async function readBody(request) {
  const ctype = request.headers.get('content-type') || '';
  if (ctype.includes('application/json')) return await request.json();
  const fd = await request.formData();
  const out = {};
  for (const [k, v] of fd.entries()) if (typeof v === 'string') out[k] = v;
  return out;
}

function leadText(kind, value) {
  const lines = [
    `Form: ${kind}`,
    `Name: ${value.name || '(not given)'}`,
    `Email: ${value.email}`,
    `Phone: ${value.phone || '(not given)'}`,
  ];
  if (value.productTitle) lines.push(`Piece: ${value.productTitle}`, `Handle: ${value.productHandle || '(none)'}`);
  if (value.photo) lines.push(`Photo: ${value.photo}`);
  lines.push('', value.message, '', 'Sent from the Foothills website form.');
  return lines.join('\n');
}

const SUBJECT = {
  contact: 'Website contact',
  inquiry: 'Product inquiry',
  testimonial: 'Customer review',
};

export async function handleForm(context, kind) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 50_000) return json({ ok: false, error: 'That message is too long.' }, 413);
  if (!sameOrigin(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  let body;
  try { body = await readBody(request); } catch { return respond(request, { ok: false, error: 'We could not read that form.' }, 400); }
  if (honeypotTripped(body)) return respond(request, { ok: true }, 200);

  const parsed = validate(kind, body);
  if (!parsed.ok) return respond(request, { ok: false, error: parsed.error }, 400);

  const turnstile = await checkTurnstile(env, body['cf-turnstile-response'], request);
  if (!turnstile.ok) return respond(request, { ok: false, error: 'Could not verify that submission.' }, 400);

  if (kind === 'newsletter') {
    const sent = await subscribeOmnisend(env, parsed.value.email);
    if (!sent.ok) {
      const status = sent.code === 'not_configured' ? 503 : 502;
      return respond(request, { ok: false, code: sent.code, error: 'Signup is not available yet. Please call (864) 457-2400.' }, status);
    }
    return respond(request, { ok: true }, 200);
  }

  const value = parsed.value;
  const subject = kind === 'inquiry' && value.productTitle
    ? `Product inquiry: ${value.productTitle}`
    : SUBJECT[kind];
  const sent = await deliverLead(env, { subject, text: leadText(kind, value), replyTo: value.email });
  if (!sent.ok) {
    const status = sent.code === 'not_configured' ? 503 : 502;
    return respond(request, { ok: false, code: sent.code, error: 'The form is not connected yet. Please call (864) 457-2400.' }, status);
  }
  return respond(request, { ok: true }, 200);
}
