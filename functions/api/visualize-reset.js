import { json } from '../_lib/visualize-validate.js';
import {
  kvStore,
  networkUnlockKey,
  previewRecordKey,
  readUnlockId,
  unlockKey,
  UNLOCK_COOKIE,
} from '../_lib/visualize-gate.js';
import { visitorNetwork } from '../_lib/visualize-ip.js';
import { isTesterRequest, missingConfig, UNAVAILABLE } from '../_lib/visualize-guard.js';
import { allowedOrigins } from '../_lib/visualize-request.js';
import { resetVisitorBudget } from '../_lib/visualize-budget.js';

function resetAllowed(env) {
  const mode = String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase();
  if (mode === 'production') return false;
  const branch = String(env?.CF_PAGES_BRANCH || '').trim();
  if (branch === 'main') return false;
  return true;
}

function originAllowed(request, env) {
  const origin = String(request.headers.get('origin') || '').trim();
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    return allowedOrigins(env, request).has(`${parsed.protocol}//${parsed.host}`);
  } catch {
    return false;
  }
}

function clearCookie() {
  return `${UNLOCK_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`;
}

export async function handleVisualizeReset(context) {
  const { request, env } = context;
  if (!resetAllowed(env)) return json({ ok: false, error: 'Not found' }, 404);
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);
  if (!originAllowed(request, env)) return json({ ok: false, error: 'Bad origin' }, 403);

  if (!(await isTesterRequest(env, request))) {
    const legacy = String(request.headers.get('x-visualizer-tester-secret') || '').trim();
    const expected = String(env?.VISUALIZER_TESTER_SECRET || '').trim();
    if (!legacy || !expected) return json({ ok: false, error: 'Unauthorized' }, 401);
    const headers = new Headers(request.headers);
    headers.set('x-visualizer-tester', legacy);
    if (!(await isTesterRequest(env, new Request(request.url, { headers })))) {
      return json({ ok: false, error: 'Unauthorized' }, 401);
    }
  }

  if (missingConfig(env)) return json({ ok: false, error: UNAVAILABLE }, 503);

  const kv = kvStore(env);
  if (!kv) return json({ ok: false, error: UNAVAILABLE }, 503);

  const network = await visitorNetwork(env, request);
  if (!network.ok) return json({ ok: false, error: network.error }, network.status);

  if (typeof kv.delete === 'function') {
    await kv.delete(previewRecordKey(network.networkKey));
    await kv.delete(networkUnlockKey(network.networkKey));
    const unlockId = await readUnlockId(request, env);
    if (unlockId) await kv.delete(unlockKey(unlockId));
  }

  await resetVisitorBudget(env, network.networkKey);

  return json({ ok: true, cleared: true }, 200, { 'set-cookie': clearCookie() });
}

export function onRequest(context) {
  return handleVisualizeReset(context);
}
