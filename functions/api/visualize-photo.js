import { classifyRoomPhoto, mintRoomToken, photoHash, ROOM_PHOTO_ERROR } from '../_lib/visualize-room-check.js';
import { dataUrl, json, parseImage } from '../_lib/visualize-validate.js';
import { visitorNetwork } from '../_lib/visualize-ip.js';
import { paidCallGate, UNAVAILABLE } from '../_lib/visualize-guard.js';
import { checkVisualizerTurnstile } from '../_lib/visualize-turnstile.js';
import { BODY_PHOTO_MAX, readJsonCapped, requireJsonOrigin } from '../_lib/visualize-request.js';
import { retryHeaders } from '../_lib/visualize-budget.js';

const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';

export async function handleVisualizePhoto(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  const origin = requireJsonOrigin(request, env);
  if (!origin.ok) return json({ ok: false, error: origin.error }, origin.status);

  const gate = await paidCallGate(env, request);
  if (!gate.ok) return json({ ok: false, error: gate.error, code: gate.code }, gate.status);

  const incoming = await readJsonCapped(request, BODY_PHOTO_MAX, 'That photo is too large. Please choose an image under 4 MB.');
  if (incoming.error) return json({ ok: false, error: incoming.error }, incoming.status);

  const turnstile = await checkVisualizerTurnstile(
    env,
    incoming.body['cf-turnstile-response'] || incoming.body.turnstile,
    request,
    'room_visualizer_photo',
    { tester: gate.tester },
  );
  if (turnstile.missing) return json({ ok: false, error: UNAVAILABLE }, 503);
  if (!turnstile.ok) return json({ ok: false, error: VERIFY_ERROR }, 400);

  const network = await visitorNetwork(env, request);
  if (!network.ok) return json({ ok: false, error: network.error }, network.status);

  const room = parseImage(incoming.body.image || incoming.body.roomImage, incoming.body.imageType || incoming.body.mime);
  if (room.error) return json({ ok: false, error: room.error }, 400);

  const hash = await photoHash(room.bytes);
  const checked = await classifyRoomPhoto(env, dataUrl(room.type, room.bytes), {
    networkKey: network.networkKey,
    prefixKey: network.prefixKey,
    hash,
  });
  if (checked.limited) {
    return json({ ok: false, error: checked.error, code: checked.code, reason: checked.reason }, checked.status || 429, retryHeaders(checked));
  }
  if (!checked.ok) return json({ ok: false, error: ROOM_PHOTO_ERROR }, 400);

  const token = await mintRoomToken(env, hash, 'ok');
  if (!token) return json({ ok: false, error: UNAVAILABLE }, 503);
  return json({ ok: true, token, hash }, 200);
}

export function onRequest(context) {
  return handleVisualizePhoto(context);
}
