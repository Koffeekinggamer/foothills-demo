import { checkTurnstile } from '../_lib/deliver.js';
import { diningTable } from '../_lib/dining-tables.js';
import { finishAllowed } from '../_lib/table-woods.js';
import { NATURAL_STAIN_ID, stainAllowed, stainById, stainChipPath, stainPromptFor, stainRenderLabel } from '../../src/data/table-stains.mjs';
import { editRoomImage, isKeepShownFinish, toDataUrl } from '../_lib/visualize-provider.js';
import { honeypotTripped } from '../_lib/validate.js';
import {
  clientIp,
  dataUrl,
  FINISH_SWATCH,
  finishLabel,
  json,
  parseHandle,
  parseImage,
  parseNote,
  sameOrigin,
  utcDateKey,
} from '../_lib/visualize-validate.js';

const DAILY_LIMIT = 5;
const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';
const LIMIT_ERROR = "You have reached today's preview limit. Please try again tomorrow, or call (864) 457-2400.";
const TABLE_ERROR = 'Choose a dining table from the Foothills collection.';
const FINISH_ERROR = 'Choose a wood species and stain tone.';
const OFFERED_ERROR = 'Choose a wood species offered for that table.';
const STAIN_ERROR = 'Choose a stain offered for that wood.';
const IMAGE_FETCH_ERROR = 'We could not load that table photo. Please try another table, or call (864) 457-2400.';
const PREVIEW_MODELS = ['gpt-image-2.6-sunburst', 'gpt-image-1.5'];
const PREVIEW_QUALITIES = ['high', 'medium', 'auto'];

function isProduction(env) {
  return String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase() === 'production';
}

function previewOverrides(env, body) {
  if (isProduction(env)) return {};
  const model = String(body?.previewModel || '').trim();
  const quality = String(body?.previewQuality || '').trim();
  const overrides = {};
  if (PREVIEW_MODELS.includes(model)) overrides.model = model;
  if (PREVIEW_QUALITIES.includes(quality)) overrides.quality = quality;
  return overrides;
}

async function readJson(request) {
  const length = Number(request.headers.get('content-length') || 0);
  if (length > 6 * 1024 * 1024) return { error: 'That photo is too large. Please choose an image under 4 MB.', status: 413 };
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object') return { error: 'We could not read that request.', status: 400 };
    return { body };
  } catch {
    return { error: 'We could not read that request.', status: 400 };
  }
}

async function rateLimit(env, ip) {
  const kv = env?.VISUALIZER_KV;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') return { ok: true, skipped: true };
  const key = `vis:ip:${ip}:${utcDateKey()}`;
  const current = Number(await kv.get(key) || 0);
  if (current >= DAILY_LIMIT) return { ok: false };
  await kv.put(key, String(current + 1), { expirationTtl: 60 * 60 * 24 });
  return { ok: true, key, count: current + 1 };
}

async function fetchSiteImage(request, env, path, allowedPrefix) {
  const origin = new URL(request.url).origin;
  const clean = `/${String(path || '').replace(/^\/+/, '')}`;
  if (!clean.startsWith(allowedPrefix) || clean.includes('..')) return { error: IMAGE_FETCH_ERROR };
  const url = new URL(clean, origin);
  if (url.origin !== origin) return { error: IMAGE_FETCH_ERROR };
  try {
    const accept = { Accept: 'image/webp,image/jpeg,image/png' };
    const assetRes = env?.ASSETS && typeof env.ASSETS.fetch === 'function'
      ? await env.ASSETS.fetch(new Request(url, { headers: accept }))
      : await fetch(url, { redirect: 'manual', headers: accept });
    if (!assetRes.ok) return { error: IMAGE_FETCH_ERROR };
    const type = String(assetRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (type !== 'image/jpeg' && type !== 'image/png' && type !== 'image/webp') return { error: IMAGE_FETCH_ERROR };
    const bytes = new Uint8Array(await assetRes.arrayBuffer());
    if (!bytes.length || bytes.length > 4 * 1024 * 1024) return { error: IMAGE_FETCH_ERROR };
    return { type, bytes };
  } catch {
    return { error: IMAGE_FETCH_ERROR };
  }
}

async function fetchTableImage(request, env, table) {
  return fetchSiteImage(request, env, table.image, '/catalog/');
}

export async function handleVisualize(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  if (!sameOrigin(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  const incoming = await readJson(request);
  if (incoming.error) return json({ ok: false, error: incoming.error }, incoming.status);
  const body = incoming.body;
  if (honeypotTripped(body)) return json({ ok: false, error: VERIFY_ERROR }, 400);

  const turnstile = await checkTurnstile(env, body['cf-turnstile-response'] || body.turnstile, request);
  if (!turnstile.ok) return json({ ok: false, error: VERIFY_ERROR }, 400);

  const handle = parseHandle(body.handle || body.product);
  const table = handle ? diningTable(handle) : null;
  if (!table) return json({ ok: false, error: TABLE_ERROR }, 400);

  const finishId = String(body.finish || body.wood || '');
  const finish = finishLabel(finishId);
  if (!finish) return json({ ok: false, error: FINISH_ERROR }, 400);
  if (!finishAllowed(handle, finishId)) return json({ ok: false, error: OFFERED_ERROR }, 400);

  const keepShown = isKeepShownFinish(finish);
  const stainId = keepShown ? '' : String(body.stain || NATURAL_STAIN_ID);
  const stain = stainId ? stainById(stainId) : null;
  if (!keepShown && (!stain || !stainAllowed(finishId, stainId))) {
    return json({ ok: false, error: STAIN_ERROR }, 400);
  }

  const noted = parseNote(body.note);
  if (noted.error) return json({ ok: false, error: noted.error }, 400);

  const room = parseImage(body.image || body.roomImage || body.room_image, body.imageType || body.mime);
  if (room.error) return json({ ok: false, error: room.error }, 400);

  const limited = await rateLimit(env, clientIp(request));
  if (!limited.ok) return json({ ok: false, error: LIMIT_ERROR }, 429);

  const tableImage = await fetchTableImage(request, env, table);
  if (tableImage.error) return json({ ok: false, error: tableImage.error }, 502);

  let swatchDataUrl = '';
  let stainHasChip = true;
  if (!keepShown) {
    const stainChip = stain && stain.id !== NATURAL_STAIN_ID ? stainChipPath(finishId, stain.id) : '';
    stainHasChip = !stain || stain.id === NATURAL_STAIN_ID || Boolean(stainChip);
    const chipPath = stainChip || FINISH_SWATCH[finishId] || stainChipPath(finishId, NATURAL_STAIN_ID);
    const prefix = chipPath.startsWith('stains/') ? '/stains/' : '/swatches/';
    const swatchImage = chipPath ? await fetchSiteImage(request, env, chipPath, prefix) : { error: IMAGE_FETCH_ERROR };
    if (swatchImage.error) return json({ ok: false, error: swatchImage.error }, 502);
    swatchDataUrl = toDataUrl(swatchImage.type, swatchImage.bytes);
  }

  const preview = previewOverrides(env, body);
  const started = Date.now();
  const rendered = await editRoomImage(env, {
    roomDataUrl: dataUrl(room.type, room.bytes),
    tableDataUrl: toDataUrl(tableImage.type, tableImage.bytes),
    swatchDataUrl,
    finishLabel: finish,
    stainLabel: stain ? stainRenderLabel(finish, stain.id) : '',
    stainPrompt: stain && stain.id !== NATURAL_STAIN_ID ? stainPromptFor(finishId, stain.id) : '',
    stainType: stain ? stain.type : '',
    stainHasChip,
    note: noted.note,
    tableTitle: table.title,
    tableHandle: handle,
    model: preview.model,
    quality: preview.quality,
  });
  const durationMs = Date.now() - started;
  if (!rendered.ok) {
    const payload = { ok: false, error: rendered.error, code: rendered.code };
    if (!isProduction(env) && rendered.debug) payload.debug = rendered.debug;
    return json(payload, rendered.status);
  }

  const payload = {
    ok: true,
    handle,
    title: table.title,
    finish,
    stain: stain ? stain.id : '',
    mime: rendered.mime,
    image: rendered.b64,
  };
  if (!isProduction(env)) {
    payload.debug = {
      model: rendered.model,
      quality: rendered.quality,
      durationMs,
    };
  }
  return json(payload, 200);
}

export function onRequest(context) {
  return handleVisualize(context);
}
