import { checkTurnstile, deliverLead, subscribeOmnisend } from '../_lib/deliver.js';
import { diningTable } from '../_lib/dining-tables.js';
import { finishAllowed } from '../_lib/table-woods.js';
import { canonicalProductUrl } from '../_lib/validate.js';
import { createUnlock } from '../_lib/visualize-gate.js';
import {
  bytesToBase64,
  finishLabel,
  json,
  parseHandle,
  parseImage,
  parseLeadFields,
  parseNote,
  sameOrigin,
} from '../_lib/visualize-validate.js';

const STORE_FAIL = 'The form is not connected yet. Please call (864) 457-2400.';
const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';

function previewSkipsEmail(env) {
  const mode = String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase();
  if (mode === 'preview') return true;
  if (mode === 'production') return false;
  const branch = String(env?.CF_PAGES_BRANCH || '').trim();
  if (!branch || branch === 'main') return false;
  const from = String(env?.LEAD_FROM_EMAIL || '').trim();
  const key = String(env?.RESEND_API_KEY || '').trim();
  return !from || !key;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

async function sendShopperCopy(env, { email, name, title, pageUrl, finish, previewB64 }) {
  const from = String(env.LEAD_FROM_EMAIL || '').trim();
  const key = String(env.RESEND_API_KEY || '').trim();
  if (!key || !from) return false;
  const text = [
    `Hello ${name},`,
    '',
    `Here is your Foothills room preview of the ${title}, finished in ${finish}.`,
    pageUrl ? `Piece: ${pageUrl}` : '',
    '',
    'This preview is a guide. Wood, size, and finish are confirmed with a specialist.',
    'Book a visit: https://foothillsamishfurniture.com/pages/book',
    'Call (864) 457-2400.',
  ].filter(Boolean).join('\n');
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [email],
        subject: `Your Foothills room preview: ${title}`,
        text,
        attachments: [{ filename: 'foothills-room-preview.jpg', content: previewB64 }],
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function handleVisualizeLead(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  if (!sameOrigin(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  const length = Number(request.headers.get('content-length') || 0);
  if (length > 12 * 1024 * 1024) return json({ ok: false, error: 'Those photos are too large. Please try a smaller image.' }, 413);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'We could not read that form.' }, 400); }
  if (!body || typeof body !== 'object') return json({ ok: false, error: 'We could not read that form.' }, 400);

  const lead = parseLeadFields(body);
  if (lead.honeypot) return json({ ok: true, emailedShopper: false }, 200);
  if (lead.error) return json({ ok: false, error: lead.error }, 400);

  const turnstile = await checkTurnstile(env, body['cf-turnstile-response'] || body.turnstile, request);
  if (!turnstile.ok) return json({ ok: false, error: VERIFY_ERROR }, 400);

  const handle = parseHandle(body.handle || body.product);
  const table = handle ? diningTable(handle) : null;
  if (!table) return json({ ok: false, error: 'Choose a dining table from the Foothills collection.' }, 400);

  const finishId = String(body.finish || body.wood || '');
  const finish = finishLabel(finishId);
  if (!finish) return json({ ok: false, error: 'Choose a wood species and stain tone.' }, 400);
  if (!finishAllowed(handle, finishId)) return json({ ok: false, error: 'Choose a wood species offered for that table.' }, 400);

  const noted = parseNote(body.note);
  if (noted.error) return json({ ok: false, error: noted.error }, 400);

  const roomRaw = body.roomImage || body.room_image;
  const previewRaw = body.previewImage || body.preview_image;
  const room = roomRaw ? parseImage(roomRaw, body.roomType) : null;
  if (room?.error) return json({ ok: false, error: room.error }, 400);
  const preview = previewRaw ? parseImage(previewRaw, body.previewType) : null;
  if (preview?.error) return json({ ok: false, error: 'We could not read the room preview. Please generate it again.' }, 400);

  const pageUrl = canonicalProductUrl(handle);
  const roomB64 = room ? bytesToBase64(room.bytes) : '';
  const previewB64 = preview ? bytesToBase64(preview.bytes) : '';
  const attached = [roomB64 ? 'room-photo.jpg' : '', previewB64 ? 'foothills-room-preview.jpg' : ''].filter(Boolean);
  const text = [
    `Piece: ${table.title}`,
    `Page: ${pageUrl}`,
    `Handle: ${handle}`,
    `Finish: ${finish}`,
    noted.note ? `Note: ${noted.note}` : 'Note: (none)',
    '',
    'Form: room visualizer',
    `Name: ${lead.name}`,
    `Email: ${lead.email}`,
    `Phone: ${lead.phone || '(not given)'}`,
    '',
    `Photos attached: ${attached.length ? attached.join(' and ') : 'none'}`,
    '',
    'Sent from the See It in My Space visualizer.',
  ].join('\n');
  const html = [
    `<p><strong>${escapeHtml(table.title)}</strong><br><a href="${escapeHtml(pageUrl)}">${escapeHtml(pageUrl)}</a></p>`,
    `<p>Finish: ${escapeHtml(finish)}<br>Note: ${escapeHtml(noted.note || '(none)')}</p>`,
    `<p>Form: room visualizer<br>Name: ${escapeHtml(lead.name)}<br>Email: ${escapeHtml(lead.email)}<br>Phone: ${escapeHtml(lead.phone || '(not given)')}</p>`,
    `<p>Photos attached: ${attached.length ? attached.join(' and ') : 'none'}</p>`,
    '<p>Sent from the See It in My Space visualizer.</p>',
  ].join('\n');

  const skipEmail = previewSkipsEmail(env);
  let emailedShopper = false;
  if (!skipEmail) {
    const attachments = [];
    if (roomB64) attachments.push({ filename: 'room-photo.jpg', content: roomB64 });
    if (previewB64) attachments.push({ filename: 'foothills-room-preview.jpg', content: previewB64 });
    const sent = await deliverLead(env, {
      subject: `Room preview: ${table.title}`,
      text,
      html,
      replyTo: lead.email,
      attachments,
    });
    if (!sent.ok) {
      const status = sent.code === 'not_configured' ? 503 : 502;
      return json({ ok: false, code: sent.code, error: STORE_FAIL }, status);
    }

    const optIn = body.omnisend === true || body.omnisend === 'true' || body.omnisend === 'on' || body.newsletter === true;
    if (optIn) {
      try { await subscribeOmnisend(env, lead.email, ['website-signup', 'room-visualizer']); } catch { /* signup is optional */ }
    }

    if (previewB64) {
      emailedShopper = await sendShopperCopy(env, {
        email: lead.email,
        name: lead.name,
        title: table.title,
        pageUrl,
        finish,
        previewB64,
      });
    }
  }

  const unlock = await createUnlock(env, request);
  const payload = {
    ok: true,
    emailedShopper,
    remaining: unlock.remaining,
    needsLead: false,
  };
  if (skipEmail) payload.emailSkipped = true;
  if (unlock.cookie) return json(payload, 200, { 'set-cookie': unlock.cookie });
  return json(payload, 200);
}

export function onRequest(context) {
  return handleVisualizeLead(context);
}
