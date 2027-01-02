import { deliverLead, subscribeOmnisend } from '../_lib/deliver.js';
import { diningTable } from '../_lib/dining-tables.js';
import { finishAllowed, offeredFinishIdsForHandle } from '../_lib/table-woods.js';
import { isTwoToneFinish, resolveTwoToneChoice, twoToneLeadLines } from '../../src/data/visualizer-two-tone.mjs';
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import { canonicalProductUrl } from '../_lib/validate.js';
import { createUnlock, hasPreviewRecord, inspectUnlock, kvStore, networkUnlockKey } from '../_lib/visualize-gate.js';
import { visitorNetwork } from '../_lib/visualize-ip.js';
import { missingConfig, UNAVAILABLE, visualizerDisabled } from '../_lib/visualize-guard.js';
import { checkVisualizerTurnstile } from '../_lib/visualize-turnstile.js';
import { BODY_LEAD_MAX, readJsonCapped, requireJsonOrigin } from '../_lib/visualize-request.js';
import { commitBudget, releaseBudget, reserveBudget, retryHeaders } from '../_lib/visualize-budget.js';
import { hmacNetworkKey } from '../_lib/visualize-ip.js';
import { readPreviewCookie, readPreviewReceipt } from '../_lib/visualize-sign.js';
import {
  bytesToBase64,
  finishLabel,
  json,
  parseHandle,
  parseImage,
  parseLeadFields,
  parseNote,
} from '../_lib/visualize-validate.js';

const STORE_FAIL = 'The form is not connected yet. Please call (864) 457-2400.';
const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';
const PREVIEW_FIRST = 'Generate a room preview before sending this form.';

function shownWoodForHandle(handle) {
  return catalog.products?.[String(handle || '')]?.wood || '';
}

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

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

async function sendShopperCopy(env, { email, name, title, pageUrl, finish, previewB64, top, base }) {
  const from = String(env.LEAD_FROM_EMAIL || '').trim();
  const key = String(env.RESEND_API_KEY || '').trim();
  if (!key || !from) return false;
  const text = [
    `Hello ${name},`,
    '',
    top && base
      ? `Here is your Foothills room preview of the ${title}, finished in two-tone. Top: ${top}. Base: ${base}.`
      : `Here is your Foothills room preview of the ${title}, finished in ${finish}.`,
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

  const origin = requireJsonOrigin(request, env);
  if (!origin.ok) return json({ ok: false, error: origin.error }, origin.status);

  if (visualizerDisabled(env) || missingConfig(env)) {
    return json({ ok: false, error: UNAVAILABLE }, 503);
  }

  const incoming = await readJsonCapped(request, BODY_LEAD_MAX, 'Those photos are too large. Please try a smaller image.');
  if (incoming.error) return json({ ok: false, error: incoming.error }, incoming.status);
  const body = incoming.body;

  const lead = parseLeadFields(body);
  if (lead.honeypot) return json({ ok: true, emailedShopper: false }, 200);
  if (lead.error) return json({ ok: false, error: lead.error }, 400);

  const turnstile = await checkVisualizerTurnstile(
    env,
    body['cf-turnstile-response'] || body.turnstile,
    request,
    'room_visualizer_lead',
  );
  if (turnstile.missing) return json({ ok: false, error: UNAVAILABLE }, 503);
  if (!turnstile.ok) return json({ ok: false, error: VERIFY_ERROR }, 400);

  const network = await visitorNetwork(env, request);
  if (!network.ok) return json({ ok: false, error: network.error }, network.status);

  const receiptOk = await readPreviewReceipt(env, readPreviewCookie(request), network.networkKey);
  const recordOk = await hasPreviewRecord(env, network.networkKey);
  if (!receiptOk && !recordOk) return json({ ok: false, error: PREVIEW_FIRST }, 403);

  const handle = parseHandle(body.handle || body.product);
  const table = handle ? diningTable(handle) : null;
  if (!table) return json({ ok: false, error: 'Choose a dining table from the Foothills collection.' }, 400);

  const finishId = String(body.finish || body.wood || '');
  const finish = finishLabel(finishId);
  if (!finish) return json({ ok: false, error: 'Choose a wood species and stain tone.' }, 400);
  if (!finishAllowed(handle, finishId)) return json({ ok: false, error: 'Choose a wood species offered for that table.' }, 400);

  let twoToneChoice = null;
  if (isTwoToneFinish(finishId)) {
    const resolved = resolveTwoToneChoice(body, offeredFinishIdsForHandle(handle), shownWoodForHandle(handle));
    if (resolved.error) return json({ ok: false, error: resolved.error }, 400);
    twoToneChoice = resolved;
  }
  const twoToneLines = twoToneChoice ? twoToneLeadLines(twoToneChoice) : null;

  const noted = parseNote(body.note);
  if (noted.error) return json({ ok: false, error: noted.error }, 400);

  const roomRaw = body.roomImage || body.room_image;
  const previewRaw = body.previewImage || body.preview_image;
  const room = roomRaw ? parseImage(roomRaw, body.roomType) : null;
  if (room?.error) return json({ ok: false, error: room.error }, 400);
  const preview = previewRaw ? parseImage(previewRaw, body.previewType) : null;
  if (preview?.error) return json({ ok: false, error: 'We could not read the room preview. Please generate it again.' }, 400);

  const emailKey = await hmacNetworkKey(env, normalizeEmail(lead.email), 'email-key');
  const reserved = await reserveBudget(env, {
    kind: 'lead',
    networkKey: network.networkKey,
    prefixKey: network.prefixKey,
    emailKey,
    estimatedCostUsd: 0,
  });
  if (!reserved.ok) {
    return json({ ok: false, error: reserved.error, code: reserved.code, reason: reserved.reason }, reserved.status || 429, retryHeaders(reserved));
  }

  const existingUnlock = await inspectUnlock(env, request);
  const kv = kvStore(env);
  const mappedUnlock = kv ? String(await kv.get(networkUnlockKey(network.networkKey)) || '') : '';
  let unlockAttempt = { ok: true, reuse: false, unlockId: existingUnlock.unlockId || mappedUnlock };
  if (!existingUnlock.unlocked && !mappedUnlock) {
    unlockAttempt = await reserveBudget(env, {
      kind: 'unlock',
      networkKey: network.networkKey,
      prefixKey: network.prefixKey,
      emailKey,
      unlockId: existingUnlock.unlockId || '',
    });
    if (!unlockAttempt.ok && !unlockAttempt.reuse) {
      await commitBudget(env, reserved.reservationId);
      return json({ ok: false, error: unlockAttempt.error, code: unlockAttempt.code }, unlockAttempt.status || 429, retryHeaders(unlockAttempt));
    }
  } else {
    unlockAttempt = { ok: true, reuse: true, unlockId: existingUnlock.unlockId || mappedUnlock };
  }

  const pageUrl = canonicalProductUrl(handle);
  const roomB64 = room ? bytesToBase64(room.bytes) : '';
  const previewB64 = preview ? bytesToBase64(preview.bytes) : '';
  const attached = [roomB64 ? 'room-photo.jpg' : '', previewB64 ? 'foothills-room-preview.jpg' : ''].filter(Boolean);
  const text = [
    `Piece: ${table.title}`,
    `Page: ${pageUrl}`,
    `Handle: ${handle}`,
    `Finish: ${twoToneLines ? twoToneLines.wood : finish}`,
    ...(twoToneLines ? [`Top: ${twoToneLines.top}`, `Base: ${twoToneLines.base}`] : []),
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
    twoToneLines
      ? `<p>Finish: ${escapeHtml(twoToneLines.wood)}<br>Top: ${escapeHtml(twoToneLines.top)}<br>Base: ${escapeHtml(twoToneLines.base)}<br>Note: ${escapeHtml(noted.note || '(none)')}</p>`
      : `<p>Finish: ${escapeHtml(finish)}<br>Note: ${escapeHtml(noted.note || '(none)')}</p>`,
    `<p>Form: room visualizer<br>Name: ${escapeHtml(lead.name)}<br>Email: ${escapeHtml(lead.email)}<br>Phone: ${escapeHtml(lead.phone || '(not given)')}</p>`,
    `<p>Photos attached: ${attached.length ? attached.join(' and ') : 'none'}</p>`,
    '<p>Sent from the See It in My Space visualizer.</p>',
  ].join('\n');

  const skipEmail = previewSkipsEmail(env);
  const reuse = !!(unlockAttempt.reuse || existingUnlock.unlocked);
  let emailedShopper = false;
  if (!skipEmail && !reuse) {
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
      await releaseBudget(env, reserved.reservationId);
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
        finish: twoToneLines ? twoToneLines.wood : finish,
        previewB64,
        top: twoToneLines ? twoToneLines.top : '',
        base: twoToneLines ? twoToneLines.base : '',
      });
    }
  }

  await commitBudget(env, reserved.reservationId);

  const unlock = await createUnlock(env, {
    networkKey: network.networkKey,
    used: 1,
    reuseId: unlockAttempt.unlockId || existingUnlock.unlockId || '',
  });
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
