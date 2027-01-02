import { diningTable } from '../../_lib/dining-tables.js';
import { finishAllowed } from '../../_lib/table-woods.js';
import { verifyTeamAccess } from '../../_lib/team-access.js';
import { fetchSiteImage } from '../../_lib/visualize-assets.js';
import {
  TEAM_PAUSED,
  commitTeamBudget,
  releaseTeamBudget,
  reserveTeamBudget,
  retryHeaders,
  tripBudgetCircuit,
} from '../../_lib/visualize-budget.js';
import {
  limitsBinding,
  visualizerDisabled,
} from '../../_lib/visualize-guard.js';
import { isQuotaOrBillingError } from '../../_lib/visualize-pricing.js';
import { editRoomImage, isKeepShownFinish, toDataUrl } from '../../_lib/visualize-provider.js';
import { BODY_PHOTO_MAX, readJsonCapped } from '../../_lib/visualize-request.js';
import {
  FINISH_SWATCH,
  dataUrl,
  finishLabel,
  json,
  parseHandle,
  parseImage,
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
const TEAM_DAILY_CAP_ERROR = "Today's team render limit is reached. Please try again tomorrow.";
const CONCURRENT_ERROR = 'Team previews are busy right now. Please wait a few seconds and try again.';
const BUDGET_ERROR = 'Room previews are temporarily paused. Please try again later or check with the store admin.';
const DISABLED_ERROR = 'Team renders paused. The visualizer is turned off.';
const QUOTA_ERROR = 'Room previews are temporarily paused. Please try again later or check with the store admin.';
const TEAM_HEADERS = { vary: 'Cf-Access-Jwt-Assertion, Origin' };

function teamJson(data, status, extraHeaders) {
  return json(data, status, extraHeaders ? { ...TEAM_HEADERS, ...extraHeaders } : TEAM_HEADERS);
}

function isJsonContentType(request) {
  const type = String(request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  return type === 'application/json';
}

async function readJson(request) {
  return readJsonCapped(request, BODY_PHOTO_MAX, 'That photo is too large. Please choose an image under 4 MB.');
}

async function teamPaidCallGate(env) {
  if (visualizerDisabled(env)) {
    return { ok: false, status: 503, error: DISABLED_ERROR, code: 'disabled' };
  }
  if (!limitsBinding(env)) {
    return { ok: false, status: 503, error: TEAM_PAUSED, code: 'not_configured' };
  }
  // Reached only after verifyTeamAccess accepted a staff Access JWT (signature, iss, aud,
  // exp, allowed email domain). That sign-in is stronger than the tester secret, which a
  // staff browser cannot send, so preview hosts, non-main branches, and locked modes do
  // not need the tester secret on the team path. Spend still goes through the ledger.
  return { ok: true };
}

function denyReserve(hold) {
  const extra = retryHeaders(hold);
  if (hold.code === 'quota_paused') {
    return teamJson({ ok: false, error: QUOTA_ERROR, code: 'quota_paused', reason: hold.reason }, 503, extra);
  }
  if (hold.code === 'daily_limit') {
    return teamJson({ ok: false, error: DAILY_ERROR, code: 'daily_limit' }, 429, extra);
  }
  if (hold.code === 'daily_cap') {
    return teamJson({ ok: false, error: TEAM_DAILY_CAP_ERROR, code: 'daily_cap' }, 429, extra);
  }
  if (hold.code === 'concurrent_cap') {
    return teamJson({ ok: false, error: CONCURRENT_ERROR, code: 'concurrent_cap' }, 429, extra);
  }
  if (hold.code === 'budget') {
    return teamJson({ ok: false, error: BUDGET_ERROR, code: 'budget' }, 429, extra);
  }
  return teamJson({ ok: false, error: TEAM_PAUSED, code: hold.code || 'paused' }, 503, extra);
}

export async function handleTeamVisualize(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return teamJson({ ok: false, error: 'Method not allowed' }, 405);

  const access = await verifyTeamAccess(request, env);
  if (!access.ok) return teamJson({ ok: false, error: access.error }, 401);
  if (!teamOriginAllowed(request)) return teamJson({ ok: false, error: 'Bad origin' }, 403);
  if (!isJsonContentType(request)) return teamJson({ ok: false, error: 'Send this request as JSON.' }, 415);

  const gate = await teamPaidCallGate(env);
  if (!gate.ok) return teamJson({ ok: false, error: gate.error, code: gate.code }, gate.status);

  const incoming = await readJson(request);
  if (incoming.error) return teamJson({ ok: false, error: incoming.error }, incoming.status);
  const body = incoming.body;

  const handle = parseHandle(body.handle || body.product);
  const table = handle ? diningTable(handle) : null;
  if (!table) return teamJson({ ok: false, error: TABLE_ERROR }, 400);

  const finishId = String(body.finish || body.wood || '');
  const finish = finishLabel(finishId);
  if (!finish) return teamJson({ ok: false, error: FINISH_ERROR }, 400);
  if (!finishAllowed(handle, finishId)) return teamJson({ ok: false, error: OFFERED_ERROR }, 400);

  const keepShown = isKeepShownFinish(finish);
  const stainId = keepShown ? '' : String(body.stain || NATURAL_STAIN_ID);
  const stain = stainId ? stainById(stainId) : null;
  if (!keepShown && (!stain || !stainAllowed(finishId, stainId))) {
    return teamJson({ ok: false, error: STAIN_ERROR }, 400);
  }

  const room = parseImage(body.image || body.roomImage || body.room_image, body.imageType || body.mime);
  if (room.error) return teamJson({ ok: false, error: room.error }, 400);

  const hold = await reserveTeamBudget(env, { email: access.email });
  if (!hold.ok) return denyReserve(hold);

  let paid = false;
  try {
    const tableImage = await fetchSiteImage(request, env, table.image, '/catalog/', IMAGE_FETCH_ERROR);
    if (tableImage.error) {
      await releaseTeamBudget(env, hold.reservationId);
      return teamJson({ ok: false, error: tableImage.error }, 502);
    }

    let swatchDataUrl = '';
    let stainHasChip = true;
    if (!keepShown) {
      const stainChip = stain && stain.id !== NATURAL_STAIN_ID ? stainChipPath(finishId, stain.id) : '';
      stainHasChip = !stain || stain.id === NATURAL_STAIN_ID || Boolean(stainChip);
      const chipPath = stainChip || FINISH_SWATCH[finishId] || stainChipPath(finishId, NATURAL_STAIN_ID);
      const prefix = String(chipPath || '').startsWith('stains/') ? '/stains/' : '/swatches/';
      const swatchImage = chipPath ? await fetchSiteImage(request, env, chipPath, prefix, IMAGE_FETCH_ERROR) : { error: IMAGE_FETCH_ERROR };
      if (swatchImage.error) {
        await releaseTeamBudget(env, hold.reservationId);
        return teamJson({ ok: false, error: swatchImage.error }, 502);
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
      return teamJson({ ok: false, error: rendered.error, code: rendered.code }, rendered.status);
    }
    await commitTeamBudget(env, hold.reservationId);

    return teamJson({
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
    return teamJson({ ok: false, error: TEAM_PAUSED }, 503);
  }
}

export function onRequest(context) {
  return handleTeamVisualize(context);
}
