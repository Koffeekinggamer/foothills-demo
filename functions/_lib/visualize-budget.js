/** Pages client for the VISUALIZER_LIMITS Durable Object. Fail closed.
 *  Speaks the PR #64 ledger contract: idFromName('visualizer-spend') and
 *  POST /reserve /commit /release /status.
 */

import { alertBudget, limitsBinding, UNAVAILABLE } from './visualize-guard.js';
import { LEDGER_OBJECT_NAME, etParts } from '../../workers/visualizer-limits/src/ledger.js';

export const PUBLIC_CLIENT_ID = 'public-site';
export const DEFAULT_RENDER_COST_USD = 0.2;
export const DEFAULT_CLASSIFY_COST_USD = 0.005;

export function renderCostUsd(env) {
  const raw = Number(env?.VISUALIZER_RENDER_COST_USD);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_RENDER_COST_USD;
}

export function classifyCostUsd(env) {
  const raw = Number(env?.VISUALIZER_CLASSIFY_COST_USD);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_CLASSIFY_COST_USD;
}

async function callLimits(env, op, payload) {
  const binding = limitsBinding(env);
  if (!binding) return { ok: false, status: 503, error: UNAVAILABLE, code: 'not_configured' };
  try {
    const id = binding.idFromName(LEDGER_OBJECT_NAME);
    const stub = binding.get(id);
    const response = await stub.fetch(`https://visualizer-limits/${op}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload || {}),
    });
    const data = await response.json().catch(() => null);
    if (!data || typeof data !== 'object') return { ok: false, status: 503, error: UNAVAILABLE, code: 'limits_error' };
    if (data.ok === false) {
      return {
        ...data,
        status: data.status || response.status || 429,
        error: data.error || UNAVAILABLE,
      };
    }
    return data;
  } catch (err) {
    console.error('[visualize] limits call failed', err?.message || err);
    return { ok: false, status: 503, error: UNAVAILABLE, code: 'limits_error' };
  }
}

export async function reserveBudget(env, payload) {
  const kind = String(payload?.kind || 'render');
  const estimatedCostUsd = payload?.estimatedCostUsd != null
    ? Number(payload.estimatedCostUsd)
    : (kind === 'classify' ? classifyCostUsd(env) : (kind === 'lead' || kind === 'unlock' ? 0 : renderCostUsd(env)));
  const result = await callLimits(env, 'reserve', {
    estimatedCostUsd,
    source: 'public',
    actor: payload?.actor || payload?.networkKey || '',
    monthKey: payload?.monthKey || etParts().monthKey,
    clientId: PUBLIC_CLIENT_ID,
    ...payload,
    estimatedCostUsd,
  });
  if (result.ok) await alertBudget(env, result.alerts);
  return result;
}

export async function commitBudget(env, reservationId) {
  const result = await callLimits(env, 'commit', { reservationId });
  if (result.ok) await alertBudget(env, result.alerts);
  return result;
}

export async function releaseBudget(env, reservationId) {
  if (!reservationId) return { ok: true };
  return callLimits(env, 'release', { reservationId });
}

export async function readLedgerStatus(env) {
  return callLimits(env, 'status', {});
}

export async function tripBudgetCircuit(env, reason) {
  return callLimits(env, 'trip', { reason });
}

export async function readClassifyCache(env, hash) {
  const result = await callLimits(env, 'cache-get', { hash });
  return result.ok ? result.cached : null;
}

export async function writeClassifyCache(env, hash, verdict, reason) {
  return callLimits(env, 'cache-put', { hash, verdict, reason });
}

export async function queueNetworkFinish(env, networkKey, finish) {
  return callLimits(env, 'queue', { clientId: PUBLIC_CLIENT_ID, networkKey, finish });
}

export async function resetVisitorBudget(env, networkKey) {
  return callLimits(env, 'reset-visitor', { clientId: PUBLIC_CLIENT_ID, networkKey });
}

export function retryHeaders(result) {
  if (!result?.retryAfter) return undefined;
  return { 'retry-after': String(result.retryAfter) };
}
