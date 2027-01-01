import { readSignedUnlockId, signUnlockId } from './visualize-sign.js';
import { clientIp, utcDateKey } from './visualize-validate.js';

export const FREE_PREVIEWS = 1;
export const TOTAL_PREVIEWS = 6;
export const UNLOCK_TTL_SECONDS = 7 * 24 * 60 * 60;
export const UNLOCK_COOKIE = 'viz_unlock';
export const KV_MISSING_ERROR = 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.';
export const LEAD_GATE_ERROR = 'Fill out the information below to receive your hi-res image and 5 more previews.';
export const LIMIT_ERROR = "You have reached today's preview limit. Please try again tomorrow, or call (864) 457-2400.";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IP_TTL_SECONDS = 60 * 60 * 24;

export function kvStore(env) {
  const kv = env?.VISUALIZER_KV;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') return null;
  return kv;
}

export function ipKey(ip, now = new Date()) {
  return `vis:ip:${ip}:${utcDateKey(now)}`;
}

export function unlockKey(id) {
  return `vis:unlock:${id}`;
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
    return { used };
  } catch {
    return null;
  }
}

async function readCount(kv, key) {
  return Number(await kv.get(key) || 0) || 0;
}

export async function inspectRenderGate(env, request) {
  const kv = kvStore(env);
  if (!kv) {
    console.error('VISUALIZER_KV is missing; blocking visualizer renders');
    return { ok: false, missingKv: true, remaining: 0, needsLead: false, error: KV_MISSING_ERROR, status: 503 };
  }

  const ip = clientIp(request);
  const ipCount = await readCount(kv, ipKey(ip));
  const unlockId = await readUnlockId(request, env);
  const unlock = unlockId ? parseUnlock(await kv.get(unlockKey(unlockId))) : null;
  const unlocked = !!unlock;

  if (unlocked) {
    const used = Math.max(unlock.used, ipCount);
    const remaining = Math.max(0, TOTAL_PREVIEWS - used);
    if (remaining <= 0) {
      return {
        ok: false,
        remaining: 0,
        needsLead: false,
        unlocked: true,
        error: LIMIT_ERROR,
        status: 429,
      };
    }
    return {
      ok: true,
      remaining,
      needsLead: false,
      unlocked: true,
      ip,
      ipCount,
      unlockId,
      unlockUsed: unlock.used,
    };
  }

  if (ipCount >= FREE_PREVIEWS) {
    const needsLead = ipCount < TOTAL_PREVIEWS;
    return {
      ok: false,
      remaining: 0,
      needsLead,
      unlocked: false,
      error: needsLead ? LEAD_GATE_ERROR : LIMIT_ERROR,
      status: 429,
    };
  }

  return {
    ok: true,
    remaining: FREE_PREVIEWS - ipCount,
    needsLead: false,
    unlocked: false,
    ip,
    ipCount,
    unlockId: '',
    unlockUsed: 0,
  };
}

export async function chargeRender(env, gate) {
  const kv = kvStore(env);
  if (!kv || !gate?.ok) {
    return { remaining: 0, needsLead: false };
  }
  const nextIp = (gate.ipCount || 0) + 1;
  await kv.put(ipKey(gate.ip), String(nextIp), { expirationTtl: IP_TTL_SECONDS });

  if (gate.unlocked && gate.unlockId) {
    const used = (gate.unlockUsed || 0) + 1;
    await kv.put(unlockKey(gate.unlockId), JSON.stringify({ used }), { expirationTtl: UNLOCK_TTL_SECONDS });
    const remaining = Math.max(0, TOTAL_PREVIEWS - Math.max(used, nextIp));
    return { remaining, needsLead: false };
  }

  const remaining = Math.max(0, FREE_PREVIEWS - nextIp);
  return { remaining, needsLead: remaining === 0 };
}

export async function createUnlock(env, request) {
  const kv = kvStore(env);
  if (!kv) {
    console.error('VISUALIZER_KV is missing; lead saved without a preview unlock');
    return { ok: false, remaining: 0, needsLead: false };
  }
  const ip = clientIp(request);
  const ipCount = await readCount(kv, ipKey(ip));
  const used = Math.min(TOTAL_PREVIEWS, ipCount);
  const id = crypto.randomUUID();
  await kv.put(unlockKey(id), JSON.stringify({ used }), { expirationTtl: UNLOCK_TTL_SECONDS });
  return {
    ok: true,
    id,
    remaining: Math.max(0, TOTAL_PREVIEWS - used),
    needsLead: false,
    cookie: await unlockCookieHeader(env, id),
  };
}
