import { hmacSign, readSignedUnlockId, signUnlockId, timingSafeEqualText, visualizerPurposeSecret } from './visualize-sign.js';

export const FREE_PREVIEWS = 1;
export const TOTAL_PREVIEWS = 6;
export const UNLOCK_TTL_SECONDS = 7 * 24 * 60 * 60;
export const UNLOCK_COOKIE = 'viz_unlock';
export const KV_MISSING_ERROR = 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.';
export const LEAD_GATE_ERROR = 'Fill out the information below to receive your hi-res image and 5 more previews.';
export const LIMIT_ERROR = "You have reached today's preview limit. Please try again tomorrow, or call (864) 457-2400.";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function kvStore(env) {
  const kv = env?.VISUALIZER_KV;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') return null;
  return kv;
}

export function unlockKey(id) {
  return `vis:unlock:${id}`;
}

export function previewRecordKey(networkKey) {
  return `vis:preview:${networkKey}`;
}

export function networkUnlockKey(networkKey) {
  return `vis:net-unlock:${networkKey}`;
}

export async function readUnlockId(request, env) {
  const cookie = String(request?.headers?.get('cookie') || '');
  const match = cookie.match(/(?:^|;\s*)viz_unlock=([^;]+)/);
  if (!match) return '';
  let value = match[1].trim();
  try { value = decodeURIComponent(value); } catch { /* keep the raw cookie value */ }
  const id = await readSignedUnlockId(env, value);
  return UUID_RE.test(id) ? id : '';
}

export async function unlockCookieHeader(env, id) {
  const signed = await signUnlockId(env, id);
  if (!signed) return '';
  return `${UNLOCK_COOKIE}=${signed}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${UNLOCK_TTL_SECONDS}`;
}

function parseUnlock(raw) {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw);
    const used = Number(data?.used);
    if (!Number.isFinite(used) || used < 0) return null;
    return { used, networkKey: String(data?.networkKey || '') };
  } catch {
    return null;
  }
}

export async function inspectUnlock(env, request) {
  const kv = kvStore(env);
  if (!kv) return { unlocked: false, unlockId: '', unlockUsed: 0 };
  const unlockId = await readUnlockId(request, env);
  const unlock = unlockId ? parseUnlock(await kv.get(unlockKey(unlockId))) : null;
  return {
    unlocked: !!unlock,
    unlockId: unlock ? unlockId : '',
    unlockUsed: unlock ? unlock.used : 0,
  };
}

function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function previewRecordMac(env, networkKey, at) {
  const secret = await visualizerPurposeSecret(env, 'preview-record');
  if (!secret || !networkKey || !Number.isFinite(at)) return '';
  return bytesToHex(await hmacSign(secret, `preview:${networkKey}:${at}`));
}

export async function recordPreview(env, networkKey) {
  const kv = kvStore(env);
  if (!kv || !networkKey) return false;
  const at = Date.now();
  const mac = await previewRecordMac(env, networkKey, at);
  if (!mac) return false;
  await kv.put(previewRecordKey(networkKey), JSON.stringify({ at, mac }), { expirationTtl: UNLOCK_TTL_SECONDS });
  return true;
}

export async function hasPreviewRecord(env, networkKey) {
  const kv = kvStore(env);
  if (!kv || !networkKey) return false;
  const raw = await kv.get(previewRecordKey(networkKey));
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    const at = Number(data?.at);
    const mac = String(data?.mac || '');
    if (!Number.isFinite(at) || !mac) return false;
    const expected = await previewRecordMac(env, networkKey, at);
    if (!expected) return false;
    return timingSafeEqualText(mac, expected);
  } catch {
    return false;
  }
}

export async function chargeUnlockUse(env, unlockId) {
  const kv = kvStore(env);
  if (!kv || !unlockId) return;
  const current = parseUnlock(await kv.get(unlockKey(unlockId))) || { used: 0 };
  await kv.put(unlockKey(unlockId), JSON.stringify({ used: current.used + 1, networkKey: current.networkKey || '' }), {
    expirationTtl: UNLOCK_TTL_SECONDS,
  });
}

export async function createUnlock(env, { networkKey, used = 1, reuseId = '' } = {}) {
  const kv = kvStore(env);
  if (!kv) {
    console.error('VISUALIZER_KV is missing; lead saved without a preview unlock');
    return { ok: false, remaining: 0, needsLead: false };
  }
  if (reuseId && UUID_RE.test(reuseId)) {
    const existing = parseUnlock(await kv.get(unlockKey(reuseId)));
    if (existing) {
      return {
        ok: true,
        id: reuseId,
        remaining: Math.max(0, TOTAL_PREVIEWS - existing.used),
        needsLead: false,
        cookie: await unlockCookieHeader(env, reuseId),
        reused: true,
      };
    }
  }
  if (networkKey) {
    const mapped = String(await kv.get(networkUnlockKey(networkKey)) || '');
    if (UUID_RE.test(mapped)) {
      const existing = parseUnlock(await kv.get(unlockKey(mapped)));
      if (existing) {
        return {
          ok: true,
          id: mapped,
          remaining: Math.max(0, TOTAL_PREVIEWS - existing.used),
          needsLead: false,
          cookie: await unlockCookieHeader(env, mapped),
          reused: true,
        };
      }
    }
  }
  const id = crypto.randomUUID();
  const startUsed = Math.min(TOTAL_PREVIEWS, Math.max(0, Number(used) || 0));
  await kv.put(unlockKey(id), JSON.stringify({ used: startUsed, networkKey: networkKey || '' }), {
    expirationTtl: UNLOCK_TTL_SECONDS,
  });
  if (networkKey) {
    await kv.put(networkUnlockKey(networkKey), id, { expirationTtl: UNLOCK_TTL_SECONDS });
  }
  return {
    ok: true,
    id,
    remaining: Math.max(0, TOTAL_PREVIEWS - startUsed),
    needsLead: false,
    cookie: await unlockCookieHeader(env, id),
    reused: false,
  };
}
