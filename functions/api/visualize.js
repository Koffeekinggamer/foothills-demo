import { diningTable } from '../_lib/dining-tables.js';
import { finishAllowed, offeredFinishIdsForHandle } from '../_lib/table-woods.js';
import { NATURAL_STAIN_ID, stainAllowed, stainById, stainChipPath, stainPromptFor, stainRenderLabel } from '../../src/data/table-stains.mjs';
import { isTwoToneFinish, resolveTwoToneChoice, twoToneRenderOptions } from '../../src/data/visualizer-two-tone.mjs';
import catalog from '../../src/data/catalog.json' with { type: 'json' };
import { chargeUnlockUse, inspectUnlock, recordPreview } from '../_lib/visualize-gate.js';
import { resolveRoomPhoto, ROOM_PHOTO_ERROR } from '../_lib/visualize-room-check.js';
import { editRoomImage, isKeepShownFinish, toDataUrl } from '../_lib/visualize-provider.js';
import { honeypotTripped } from '../_lib/validate.js';
import { visitorNetwork } from '../_lib/visualize-ip.js';
import { paidCallGate, UNAVAILABLE } from '../_lib/visualize-guard.js';
import { checkVisualizerTurnstile } from '../_lib/visualize-turnstile.js';
import {
  BODY_PHOTO_MAX,
  readJsonCapped,
  requireJsonOrigin,
} from '../_lib/visualize-request.js';
import {
  commitBudget,
  releaseBudget,
  reserveBudget,
  retryHeaders,
  tripBudgetCircuit,
} from '../_lib/visualize-budget.js';
import { isQuotaOrBillingError } from '../_lib/visualize-pricing.js';
import { renderCostUsd } from '../_lib/visualize-budget.js';
import { previewCookieHeader, signPreviewReceipt } from '../_lib/visualize-sign.js';
import {
  dataUrl,
  FINISH_SWATCH,
  finishLabel,
  json,
  parseHandle,
  parseImage,
  parseNote,
} from '../_lib/visualize-validate.js';

const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';
const TABLE_ERROR = 'Choose a dining table from the Foothills collection.';
const FINISH_ERROR = 'Choose a wood species and stain tone.';
const OFFERED_ERROR = 'Choose a wood species offered for that table.';
const STAIN_ERROR = 'Choose a stain offered for that wood.';
const IMAGE_FETCH_ERROR = 'We could not load that table photo. Please try another table, or call (864) 457-2400.';
const PREVIEW_MODELS = ['gpt-image-2.6-sunburst', 'gpt-image-1.5'];
const PREVIEW_QUALITIES = ['high', 'medium', 'auto'];

function shownWoodForHandle(handle) {
  return catalog.products?.[String(handle || '')]?.wood || '';
}

function isProduction(env) {
  return String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase() === 'production';
}

function previewOverrides(tester, body) {
  if (!tester) return {};
  const model = String(body?.previewModel || '').trim();
  const quality = String(body?.previewQuality || '').trim();
  const overrides = {};
  if (PREVIEW_MODELS.includes(model)) overrides.model = model;
  if (PREVIEW_QUALITIES.includes(quality)) overrides.quality = quality;
  return overrides;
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

function fail(result) {
  return json({
    ok: false,
    error: result.error,
    remaining: result.remaining,
    needsLead: result.needsLead,
    queuedFinish: result.queuedFinish,
    code: result.code,
    reason: result.reason,
  }, result.status || 429, retryHeaders(result));
}

export async function handleVisualize(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const origin = requireJsonOrigin(request, env);
  if (!origin.ok) return json({ ok: false, error: origin.error }, origin.status);

  const gate = await paidCallGate(env, request);
  if (!gate.ok) return json({ ok: false, error: gate.error, code: gate.code }, gate.status);

  const incoming = await readJsonCapped(request, BODY_PHOTO_MAX, 'That photo is too large. Please choose an image under 4 MB.');
  if (incoming.error) return json({ ok: false, error: incoming.error }, incoming.status);
  const body = incoming.body;
  if (honeypotTripped(body)) return json({ ok: false, error: VERIFY_ERROR }, 400);

  const turnstile = await checkVisualizerTurnstile(
    env,
    body['cf-turnstile-response'] || body.turnstile,
    request,
    'room_visualizer',
    { tester: gate.tester },
  );
  if (turnstile.missing) return json({ ok: false, error: UNAVAILABLE }, 503);
  if (!turnstile.ok) return json({ ok: false, error: VERIFY_ERROR }, 400);

  const network = await visitorNetwork(env, request);
  if (!network.ok) return json({ ok: false, error: network.error }, network.status);

  const handle = parseHandle(body.handle || body.product);
  const table = handle ? diningTable(handle) : null;
  if (!table) return json({ ok: false, error: TABLE_ERROR }, 400);

  const finishId = String(body.finish || body.wood || '');
  const finish = finishLabel(finishId);
  if (!finish) return json({ ok: false, error: FINISH_ERROR }, 400);
  if (!finishAllowed(handle, finishId)) return json({ ok: false, error: OFFERED_ERROR }, 400);

  const keepShown = isKeepShownFinish(finish);
  const twoToneOn = isTwoToneFinish(finishId);
  let twoToneChoice = null;
  if (twoToneOn) {
    const resolved = resolveTwoToneChoice(body, offeredFinishIdsForHandle(handle), shownWoodForHandle(handle));
    if (resolved.error) return json({ ok: false, error: resolved.error }, 400);
    twoToneChoice = resolved;
  }
  const stainId = keepShown ? '' : String(twoToneChoice ? twoToneChoice.topStain : (body.stain || NATURAL_STAIN_ID));
  const stainSpecies = twoToneChoice ? twoToneChoice.top : finishId;
  const stain = stainId ? stainById(stainId) : null;
  if (!keepShown && (!stain || !stainAllowed(stainSpecies, stainId))) {
    return json({ ok: false, error: STAIN_ERROR }, 400);
  }

  const noted = parseNote(body.note);
  if (noted.error) return json({ ok: false, error: noted.error }, 400);

  const room = parseImage(body.image || body.roomImage || body.room_image, body.imageType || body.mime);
  if (room.error) return json({ ok: false, error: room.error }, 400);

  const unlock = await inspectUnlock(env, request);
  const preview = previewOverrides(gate.tester, body);

  const reserved = await reserveBudget(env, {
    kind: 'render',
    networkKey: network.networkKey,
    prefixKey: network.prefixKey,
    unlocked: unlock.unlocked,
    finish: finishId,
    estimatedCostUsd: renderCostUsd(env),
  });
  if (!reserved.ok) return fail(reserved);

  let paid = false;
  try {
    const roomCheck = await resolveRoomPhoto(env, room, body.photoToken || body.roomToken, network);
    if (roomCheck.limited) {
      await releaseBudget(env, reserved.reservationId);
      return fail(roomCheck);
    }
    if (!roomCheck.ok) {
      await releaseBudget(env, reserved.reservationId);
      return json({ ok: false, error: ROOM_PHOTO_ERROR }, 400);
    }

    const tableImage = await fetchTableImage(request, env, table);
    if (tableImage.error) {
      await releaseBudget(env, reserved.reservationId);
      return json({ ok: false, error: tableImage.error }, 502);
    }

    let swatchDataUrl = '';
    let stainHasChip = true;
    if (!keepShown) {
      const stainChip = stain && stain.id !== NATURAL_STAIN_ID ? stainChipPath(stainSpecies, stain.id) : '';
      stainHasChip = !stain || stain.id === NATURAL_STAIN_ID || Boolean(stainChip);
      const chipPath = stainChip || FINISH_SWATCH[stainSpecies] || stainChipPath(stainSpecies, NATURAL_STAIN_ID);
      const prefix = chipPath.startsWith('stains/') ? '/stains/' : '/swatches/';
      const swatchImage = chipPath ? await fetchSiteImage(request, env, chipPath, prefix) : { error: IMAGE_FETCH_ERROR };
      if (swatchImage.error) {
        await releaseBudget(env, reserved.reservationId);
        return json({ ok: false, error: swatchImage.error }, 502);
      }
      swatchDataUrl = toDataUrl(swatchImage.type, swatchImage.bytes);
    }

    const started = Date.now();
    paid = true;
    const rendered = await editRoomImage(env, {
      roomDataUrl: dataUrl(room.type, room.bytes),
      tableDataUrl: toDataUrl(tableImage.type, tableImage.bytes),
      swatchDataUrl,
      finishLabel: finish,
      stainLabel: stain ? stainRenderLabel(twoToneChoice ? (twoToneRenderOptions(twoToneChoice).topFinishLabel || finish) : finish, stain.id) : '',
      stainPrompt: stain && stain.id !== NATURAL_STAIN_ID ? stainPromptFor(stainSpecies, stain.id) : '',
      stainType: stain ? stain.type : '',
      stainHasChip,
      twoTone: twoToneChoice ? twoToneRenderOptions(twoToneChoice) : null,
      note: '',
      tableTitle: table.title,
      tableHandle: handle,
      model: preview.model,
      quality: preview.quality,
    });
    const durationMs = Date.now() - started;
    if (!rendered.ok) {
      if (rendered.code === 'not_configured') {
        paid = false;
        await releaseBudget(env, reserved.reservationId);
      } else {
        await commitBudget(env, reserved.reservationId);
        if (isQuotaOrBillingError(rendered)) await tripBudgetCircuit(env, rendered.code || 'quota');
      }
      const payload = { ok: false, error: rendered.error, code: rendered.code };
      if (!isProduction(env) && rendered.debug) payload.debug = rendered.debug;
      return json(payload, rendered.status);
    }

    const charged = await commitBudget(env, reserved.reservationId);
    if (unlock.unlocked && unlock.unlockId) await chargeUnlockUse(env, unlock.unlockId);
    await recordPreview(env, network.networkKey);
    const receipt = await signPreviewReceipt(env, network.networkKey);
    const payload = {
      ok: true,
      handle,
      title: table.title,
      finish,
      stain: stain ? stain.id : '',
      top: twoToneChoice ? twoToneChoice.top : '',
      topStain: twoToneChoice ? twoToneChoice.topStain : '',
      base: twoToneChoice ? twoToneChoice.base : '',
      mime: rendered.mime,
      image: rendered.b64,
      remaining: charged.remaining,
      needsLead: charged.needsLead,
    };
    if (!isProduction(env)) {
      payload.debug = {
        model: rendered.model,
        quality: rendered.quality,
        durationMs,
      };
    }
    const headers = {};
    const cookies = [];
    if (receipt) cookies.push(previewCookieHeader(receipt));
    if (cookies.length) headers['set-cookie'] = cookies[0];
    return json(payload, 200, headers);
  } catch (err) {
    if (paid) await commitBudget(env, reserved.reservationId);
    else await releaseBudget(env, reserved.reservationId);
    console.error('[visualize] render failed', err?.message || err);
    return json({ ok: false, error: UNAVAILABLE }, 503);
  }
}

export function onRequest(context) {
  return handleVisualize(context);
}
