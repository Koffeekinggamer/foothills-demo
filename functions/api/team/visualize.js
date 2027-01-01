import { diningTable } from '../../_lib/dining-tables.js';
import { finishAllowed } from '../../_lib/table-woods.js';
import { verifyTeamAccess } from '../../_lib/team-access.js';
import {
  BUDGET_ERROR,
  TEAM_PAUSED,
  commitRender,
  nyDayKey,
  releaseRender,
  reserveRender,
} from '../../_lib/visualize-ledger.js';
import { testerSecretAllowed, visualizerDisabled } from '../../_lib/visualize-guard.js';
import { editRoomImage, isKeepShownFinish, toDataUrl } from '../../_lib/visualize-provider.js';
import {
  FINISH_SWATCH,
  dataUrl,
  finishLabel,
  json,
  parseHandle,
  parseImage,
  parseNote,
  sameOrigin,
} from '../../_lib/visualize-validate.js';
import {
  NATURAL_STAIN_ID,
  stainAllowed,
  stainById,
  stainChipPath,
  stainPromptFor,
  stainRenderLabel,
} from '../../../src/data/table-stains.mjs';

const DAILY_LIMIT = 60;
const TABLE_ERROR = 'Choose a dining table from the Foothills collection.';
const FINISH_ERROR = 'Choose a wood species and stain tone.';
const OFFERED_ERROR = 'Choose a wood species offered for that table.';
const STAIN_ERROR = 'Choose a stain offered for that wood. Walnut is Natural only.';
const IMAGE_FETCH_ERROR = 'We could not load that table photo. Please try another table.';
const DAILY_ERROR = "This staff account has reached today's team render limit.";
const DISABLED_ERROR = 'Team renders paused. The visualizer is turned off.';
const PREVIEW_ERROR = 'Preview deployments do not make paid renders unless a tester secret is present.';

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

async function dailyLimit(env, email) {
  const kv = env?.VISUALIZER_KV;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') {
    if (String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase() === 'production') return { ok: false, paused: true };
    return { ok: true, skipped: true };
  }
  const key = `team:day:${email}:${nyDayKey()}`;
  const current = Number(await kv.get(key) || 0);
  if (current >= DAILY_LIMIT) return { ok: false };
  return { ok: true, kv, key, current };
}

async function recordDailyRender(limited) {
  if (!limited?.kv || !limited.key) return;
  await limited.kv.put(limited.key, String((limited.current || 0) + 1), { expirationTtl: 60 * 60 * 48 });
}

export async function handleTeamVisualize(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const access = await verifyTeamAccess(request, env);
  if (!access.ok) return json({ ok: false, error: access.error }, 401);
  if (!sameOrigin(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  if (visualizerDisabled(env)) return json({ ok: false, error: DISABLED_ERROR, code: 'disabled' }, 503);
  if (!testerSecretAllowed(request, env)) return json({ ok: false, error: PREVIEW_ERROR, code: 'preview_paid_blocked' }, 403);

  const incoming = await readJson(request);
  if (incoming.error) return json({ ok: false, error: incoming.error }, incoming.status);
  const body = incoming.body;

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

  const limited = await dailyLimit(env, access.email);
  if (limited.paused) return json({ ok: false, error: TEAM_PAUSED, code: 'paused' }, 503);
  if (!limited.ok) return json({ ok: false, error: DAILY_ERROR, code: 'daily_limit' }, 429);

  const hold = await reserveRender(env, { source: 'team', actor: access.email });
  if (!hold.ok) {
    if (hold.budget) return json({ ok: false, error: BUDGET_ERROR, code: 'budget' }, 429);
    return json({ ok: false, error: TEAM_PAUSED, code: 'paused' }, 503);
  }

  const tableImage = await fetchSiteImage(request, env, table.image, '/catalog/');
  if (tableImage.error) {
    await releaseRender(hold);
    return json({ ok: false, error: tableImage.error }, 502);
  }

  let swatchDataUrl = '';
  if (!keepShown) {
    const chipPath = stain && stain.id !== NATURAL_STAIN_ID
      ? stainChipPath(finishId, stain.id)
      : (FINISH_SWATCH[finishId] || stainChipPath(finishId, NATURAL_STAIN_ID));
    const prefix = String(chipPath || '').startsWith('stains/') ? '/stains/' : '/swatches/';
    const swatchImage = chipPath ? await fetchSiteImage(request, env, chipPath, prefix) : { error: IMAGE_FETCH_ERROR };
    if (swatchImage.error) {
      await releaseRender(hold);
      return json({ ok: false, error: swatchImage.error }, 502);
    }
    swatchDataUrl = toDataUrl(swatchImage.type, swatchImage.bytes);
  }

  const rendered = await editRoomImage(env, {
    roomDataUrl: dataUrl(room.type, room.bytes),
    tableDataUrl: toDataUrl(tableImage.type, tableImage.bytes),
    swatchDataUrl,
    finishLabel: finish,
    stainLabel: stain ? stainRenderLabel(finish, stain.id) : '',
    stainPrompt: stain && stain.id !== NATURAL_STAIN_ID ? stainPromptFor(finishId, stain.id) : '',
    stainType: stain ? stain.type : '',
    note: noted.note,
    tableTitle: table.title,
    tableHandle: handle,
  });
  if (!rendered.ok) {
    await releaseRender(hold);
    return json({ ok: false, error: rendered.error, code: rendered.code }, rendered.status);
  }
  await commitRender(hold);
  await recordDailyRender(limited);

  return json({
    ok: true,
    handle,
    title: table.title,
    finish,
    stain: stain ? stain.id : '',
    mime: rendered.mime,
    image: rendered.b64,
  }, 200);
}

export function onRequest(context) {
  return handleTeamVisualize(context);
}
