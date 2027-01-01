import { clientIp, json, sameOrigin, utcDateKey } from '../_lib/visualize-validate.js';
import { ipKey, kvStore, readUnlockId, unlockKey, UNLOCK_COOKIE } from '../_lib/visualize-gate.js';

function resetAllowed(env) {
  const mode = String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase();
  if (mode === 'production') return false;
  const branch = String(env?.CF_PAGES_BRANCH || '').trim();
  if (branch === 'main') return false;
  return true;
}

async function secretsMatch(given, expected) {
  const left = String(given || '');
  const right = String(expected || '');
  if (!right) return false;
  const encoder = new TextEncoder();
  const [leftHash, rightHash] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(left)),
    crypto.subtle.digest('SHA-256', encoder.encode(right)),
  ]);
  const a = new Uint8Array(leftHash);
  const b = new Uint8Array(rightHash);
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length && i < b.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0 && left.length === right.length;
}

function clearCookie() {
  return `${UNLOCK_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export async function handleVisualizeReset(context) {
  const { request, env } = context;
  if (!resetAllowed(env)) return json({ ok: false, error: 'Not found' }, 404);
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  if (!sameOrigin(request)) return json({ ok: false, error: 'Bad origin' }, 403);

  const expected = String(env?.VISUALIZER_TESTER_SECRET || '').trim();
  const given = String(request.headers.get('x-visualizer-tester-secret') || '').trim();
  if (!(await secretsMatch(given, expected))) {
    return json({ ok: false, error: 'Unauthorized' }, 401);
  }

  const kv = kvStore(env);
  if (!kv) return json({ ok: false, error: 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.' }, 503);

  const ip = clientIp(request);
  const date = utcDateKey();
  if (typeof kv.delete === 'function') {
    await kv.delete(ipKey(ip));
    const unlockId = await readUnlockId(request, env);
    if (unlockId) await kv.delete(unlockKey(unlockId));
  }

  return json({ ok: true, cleared: true, date }, 200, { 'set-cookie': clearCookie() });
}

export function onRequest(context) {
  return handleVisualizeReset(context);
}
