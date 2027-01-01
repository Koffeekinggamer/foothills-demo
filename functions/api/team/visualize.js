import { diningTable } from '../../_lib/dining-tables.js';
import { finishAllowed } from '../../_lib/table-woods.js';
import { verifyTeamAccess } from '../../_lib/team-access.js';
import {
  TEAM_PAUSED,
  commitTeamBudget,
  releaseTeamBudget,
  reserveTeamBudget,
  tripBudgetCircuit,
} from '../../_lib/visualize-budget.js';
import {
  isPreviewDeployment,
  isTesterRequest,
  limitsBinding,
  visualizerDisabled,
} from '../../_lib/visualize-guard.js';
import { isPagesDevHost, requestHost } from '../../_lib/visualize-request.js';
import { isQuotaOrBillingError } from '../../_lib/visualize-pricing.js';
import { editRoomImage, isKeepShownFinish, toDataUrl } from '../../_lib/visualize-provider.js';
import {
  FINISH_SWATCH,
  dataUrl,
  finishLabel,
  json,
  parseHandle,
  parseImage,
  readJsonBody,
  teamOriginAllowed,
} from '../../_lib/visualize-validate.js';
import {
  NATURAL_STAIN_ID,
  stainAllowed,
  stainById,
  stainChipPath,
  stainPromptFor,
  stainRenderLabel,
} from '../../../src/data/table-stains.mjs';

const TABLE_ERROR = 'Choose a dining table from the Foothills collection.';
const FINISH_ERROR = 'Choose a wood species and stain tone.';
const OFFERED_ERROR = 'Choose a wood species offered for that table.';
const STAIN_ERROR = 'Choose a stain offered for that wood. Walnut is Natural only.';
const IMAGE_FETCH_ERROR = 'We could not load that table photo. Please try another table.';
const DAILY_ERROR = "This staff account has reached today's team render limit.";
const BUDGET_ERROR = 'Visualizer renders are paused for the rest of this month.';
const DISABLED_ERROR = 'Team renders paused. The visualizer is turned off.';
const PREVIEW_ERROR = 'Preview deployments do not make paid renders unless a tester secret is present.';
const QUOTA_ERROR = 'Team renders paused after an OpenAI quota or billing error. Please try again later.';

async function readJson(request) {
  return readJsonBody(request);
}

async function teamPaidCallGate(env, request) {
  if (visualizerDisabled(env)) {
    return { ok: false, status: 503, error: DISABLED_ERROR, code: 'disabled' };
  }
  if (!limitsBinding(env)) {
    return { ok: false, status: 503, error: TEAM_PAUSED, code: 'not_configured' };
  }
  const tester = await isTesterRequest(env, request);
  const host = requestHost(request);
  const branch = String(env?.CF_PAGES_BRANCH || '').trim();
  const mode = String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase();
  const previewHost = isPagesDevHost(host);
  const previewBranch = Boolean(branch && branch !== 'main');
  const lockedMode = mode !== 'production' && mode !== 'development';
  if ((previewHost || previewBranch || lockedMode || isPreviewDeployment(env, request)) && !tester) {
    return { ok: false, status: 403, error: PREVIEW_ERROR, code: 'preview_paid_blocked' };
  }
  return { ok: true, tester };
}

function denyReserve(hold) {
  if (hold.code === 'quota_paused') {
    return json({ ok: false, error: QUOTA_ERROR, code: 'quota_paused', reason: hold.reason }, 503);
  }
  if (hold.code === 'daily_limit') {
    return json({ ok: false, error: DAILY_ERROR, code: 'daily_limit' }, 429);
  }
  if (hold.code === 'budget') {
    return json({ ok: false, error: BUDGET_ERROR, code: 'budget' }, 429);
  }
  return json({ ok: false, error: TEAM_PAUSED, code: hold.code || 'paused' }, 503);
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

export async function handleTeamVisualize(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const access = await verifyTeamAccess(request, env);
  if (!access.ok) return json({ ok: false, error: access.error }, 401);
  if (!teamOriginAllowed(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  const gate = await teamPaidCallGate(env, request);
  if (!gate.ok) return json({ ok: false, error: gate.error, code: gate.code }, gate.status);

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

  const room = parseImage(body.image || body.roomImage || body.room_image, body.imageType || body.mime);
  if (room.error) return json({ ok: false, error: room.error }, 400);

  const hold = await reserveTeamBudget(env, { email: access.email });
  if (!hold.ok) return denyReserve(hold);

  let paid = false;
  try {
    const tableImage = await fetchSiteImage(request, env, table.image, '/catalog/');
    if (tableImage.error) {
      await releaseTeamBudget(env, hold.reservationId);
      return json({ ok: false, error: tableImage.error }, 502);
    }

    let swatchDataUrl = '';
    let stainHasChip = true;
    if (!keepShown) {
      const stainChip = stain && stain.id !== NATURAL_STAIN_ID ? stainChipPath(finishId, stain.id) : '';
      stainHasChip = !stain || stain.id === NATURAL_STAIN_ID || Boolean(stainChip);
      const chipPath = stainChip || FINISH_SWATCH[finishId] || stainChipPath(finishId, NATURAL_STAIN_ID);
      const prefix = String(chipPath || '').startsWith('stains/') ? '/stains/' : '/swatches/';
      const swatchImage = chipPath ? await fetchSiteImage(request, env, chipPath, prefix) : { error: IMAGE_FETCH_ERROR };
      if (swatchImage.error) {
        await releaseTeamBudget(env, hold.reservationId);
        return json({ ok: false, error: swatchImage.error }, 502);
      }
      swatchDataUrl = toDataUrl(swatchImage.type, swatchImage.bytes);
    }

    paid = true;
    const rendered = await editRoomImage(env, {
      roomDataUrl: dataUrl(room.type, room.bytes),
      tableDataUrl: toDataUrl(tableImage.type, tableImage.bytes),
      swatchDataUrl,
      finishLabel: finish,
      stainLabel: stain ? stainRenderLabel(finish, stain.id) : '',
      stainPrompt: stain && stain.id !== NATURAL_STAIN_ID ? stainPromptFor(finishId, stain.id) : '',
      stainType: stain ? stain.type : '',
      stainHasChip,
      note: '',
      tableTitle: table.title,
      tableHandle: handle,
    });
    if (!rendered.ok) {
      if (rendered.code === 'not_configured') {
        paid = false;
        await releaseTeamBudget(env, hold.reservationId);
      } else {
        await commitTeamBudget(env, hold.reservationId);
        if (isQuotaOrBillingError(rendered)) await tripBudgetCircuit(env, rendered.code || 'quota');
      }
      return json({ ok: false, error: rendered.error, code: rendered.code }, rendered.status);
    }
    await commitTeamBudget(env, hold.reservationId);

    return json({
      ok: true,
      handle,
      title: table.title,
      finish,
      stain: stain ? stain.id : '',
      mime: rendered.mime,
      image: rendered.b64,
    }, 200);
  } catch (err) {
    if (paid) await commitTeamBudget(env, hold.reservationId);
    else await releaseTeamBudget(env, hold.reservationId);
    console.error('[team-visualize] render failed', err?.message || err);
    return json({ ok: false, error: TEAM_PAUSED }, 503);
  }
}

export function onRequest(context) {
  return handleTeamVisualize(context);
}
