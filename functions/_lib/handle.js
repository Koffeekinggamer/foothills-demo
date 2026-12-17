import { honeypotTripped, photoFileError, photoFromBase64, safePageUrl, safePhotoName, validate } from './validate.js';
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

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function inlinePhoto(body) {
  if (!body || typeof body !== 'object') return { fields: body, file: null, error: '' };
  const data = body.photoData || body.photo_data || (typeof body.photo === 'string' && body.photo.startsWith('data:image') ? body.photo : '');
  if (!data) return { fields: body, file: null, error: '' };
  const parsed = photoFromBase64(body.photoName || body.photo_name || '', body.photoType || body.photo_type || '', data);
  if (parsed?.error) return { fields: body, file: null, error: parsed.error };
  const fields = { ...body };
  delete fields.photoData;
  delete fields.photo_data;
  delete fields.photoName;
  delete fields.photo_name;
  delete fields.photoType;
  delete fields.photo_type;
  if (typeof fields.photo === 'string' && fields.photo.startsWith('data:')) fields.photo = '';
  return { fields, file: parsed, error: '' };
}

async function readBody(request) {
  const ctype = request.headers.get('content-type') || '';
  if (ctype.includes('application/json')) return inlinePhoto(await request.json());
  const fd = await request.formData();
  const fields = {};
  let file = null;
  for (const [k, v] of fd.entries()) {
    if (typeof v === 'string') fields[k] = v;
    else if (k === 'photo' && v && typeof v.arrayBuffer === 'function' && v.size) file = v;
  }
  return { fields, file, error: '' };
}

async function toAttachment(file) {
  if (!file) return null;
  if (file.bytes) return { filename: safePhotoName(file.name, file.type), content: bytesToBase64(file.bytes) };
  const declared = photoFileError({ size: file.size, type: file.type, name: file.name });
  if (declared) return { error: declared };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const measured = photoFileError({ size: bytes.length, type: file.type, name: file.name });
  if (measured) return { error: measured };
  return { filename: safePhotoName(file.name, file.type), content: bytesToBase64(bytes) };
}

function leadText(kind, value, attachmentName) {
  const lines = [];
  if (value.productTitle) lines.push(`Piece: ${value.productTitle}`);
  if (value.pageUrl) lines.push(`Page: ${value.pageUrl}`);
  if (lines.length) lines.push('');
  lines.push(
    `Form: ${kind}`,
    `Name: ${value.name || '(not given)'}`,
    `Email: ${value.email}`,
    `Phone: ${value.phone || '(not given)'}`,
  );
  if (value.productHandle) lines.push(`Handle: ${value.productHandle}`);
  if (value.photo) lines.push(`Photo: ${value.photo}`);
  if (attachmentName) lines.push(`Photo attached: ${attachmentName}`);
  lines.push('', value.message, '', 'Sent from the Foothills website form.');
  return lines.join('\n');
}

function leadHtml(kind, value, attachmentName) {
  const blocks = [];
  if (value.productTitle || value.pageUrl) {
    const bits = [];
    if (value.productTitle) bits.push(`<strong>${escapeHtml(value.productTitle)}</strong>`);
    if (value.pageUrl) bits.push(`<a href="${escapeHtml(value.pageUrl)}">${escapeHtml(value.pageUrl)}</a>`);
    blocks.push(`<p>${bits.join('<br>')}</p>`);
  }
  const meta = [
    `Form: ${escapeHtml(kind)}`,
    `Name: ${escapeHtml(value.name || '(not given)')}`,
    `Email: ${escapeHtml(value.email)}`,
    `Phone: ${escapeHtml(value.phone || '(not given)')}`,
  ];
  if (value.productHandle) meta.push(`Handle: ${escapeHtml(value.productHandle)}`);
  if (value.photo) meta.push(`Photo: ${escapeHtml(value.photo)}`);
  if (attachmentName) meta.push(`Photo attached: ${escapeHtml(attachmentName)}`);
  blocks.push(`<p>${meta.join('<br>')}</p>`);
  blocks.push(`<p>${escapeHtml(value.message)}</p>`);
  blocks.push('<p>Sent from the Foothills website form.</p>');
  return blocks.join('\n');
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
  const limit = kind === 'testimonial' ? 8 * 1024 * 1024 : 50_000;
  if (length > limit) {
    const error = kind === 'testimonial'
      ? 'That photo is too large. Please choose an image under 5 MB.'
      : 'That message is too long.';
    return json({ ok: false, error }, 413);
  }
  if (!sameOrigin(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  let incoming;
  try { incoming = await readBody(request); } catch { return respond(request, { ok: false, error: 'We could not read that form.' }, 400); }
  const body = incoming.fields || {};
  if (honeypotTripped(body)) return respond(request, { ok: true }, 200);
  if (incoming.error) return respond(request, { ok: false, error: incoming.error }, 400);

  let attachment = null;
  if (incoming.file) {
    try { attachment = await toAttachment(incoming.file); }
    catch { return respond(request, { ok: false, error: 'We could not read that photo. Please choose a JPEG, PNG, WebP, or HEIC image.' }, 400); }
    if (attachment?.error) return respond(request, { ok: false, error: attachment.error }, 400);
  }

  const parsed = validate(kind, body);
  if (!parsed.ok) return respond(request, { ok: false, error: parsed.error }, 400);

  const turnstile = await checkTurnstile(env, body['cf-turnstile-response'], request);
  if (!turnstile.ok) return respond(request, { ok: false, error: 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.' }, 400);

  if (kind === 'newsletter') {
    const sent = await subscribeOmnisend(env, parsed.value.email);
    if (!sent.ok) {
      const status = sent.code === 'not_configured' ? 503 : 502;
      return respond(request, { ok: false, code: sent.code, error: 'Signup is not available yet. Please call (864) 457-2400.' }, status);
    }
    return respond(request, { ok: true }, 200);
  }

  const value = parsed.value;
  if (kind === 'inquiry' && !value.pageUrl) value.pageUrl = safePageUrl(request.headers.get('referer'));
  const subject = kind === 'inquiry' && value.productTitle
    ? `Product inquiry: ${value.productTitle}`
    : SUBJECT[kind];
  const html = kind === 'inquiry' && (value.productTitle || value.pageUrl)
    ? leadHtml(kind, value, attachment?.filename)
    : undefined;
  const sent = await deliverLead(env, {
    subject,
    text: leadText(kind, value, attachment?.filename),
    html,
    replyTo: value.email,
    attachments: attachment ? [{ filename: attachment.filename, content: attachment.content }] : undefined,
  });
  if (!sent.ok) {
    const status = sent.code === 'not_configured' ? 503 : 502;
    return respond(request, { ok: false, code: sent.code, error: 'The form is not connected yet. Please call (864) 457-2400.' }, status);
  }
  return respond(request, { ok: true }, 200);
}
