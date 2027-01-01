import { classifyRoomPhoto, mintRoomToken, photoHash, ROOM_PHOTO_ERROR } from '../_lib/visualize-room-check.js';
import { dataUrl, json, parseImage, sameOrigin } from '../_lib/visualize-validate.js';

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

export async function handleVisualizePhoto(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  if (!sameOrigin(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  const incoming = await readJson(request);
  if (incoming.error) return json({ ok: false, error: incoming.error }, incoming.status);

  const room = parseImage(incoming.body.image || incoming.body.roomImage, incoming.body.imageType || incoming.body.mime);
  if (room.error) return json({ ok: false, error: room.error }, 400);

  const checked = await classifyRoomPhoto(env, dataUrl(room.type, room.bytes));
  if (!checked.ok) return json({ ok: false, error: ROOM_PHOTO_ERROR }, 400);

  const hash = await photoHash(room.bytes);
  const token = await mintRoomToken(env, hash, 'ok');
  return json({ ok: true, token, hash }, 200);
}

export function onRequest(context) {
  return handleVisualizePhoto(context);
}
