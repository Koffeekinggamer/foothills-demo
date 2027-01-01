/** Shared fail-closed visualizer guards: kill switch, config, preview hosts, tester secret. */

import { visualizerRootSecret, timingSafeEqualText } from './visualize-sign.js';
import { isPagesDevHost, requestHost } from './visualize-request.js';

function kvStore(env) {
  const kv = env?.VISUALIZER_KV;
  if (!kv || typeof kv.get !== 'function' || typeof kv.put !== 'function') return null;
  return kv;
}

export const UNAVAILABLE = 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.';
export const TESTER_HEADER = 'x-visualizer-tester-secret';

export function visualizerDisabled(env) {
  const value = String(env?.VISUALIZER_DISABLED || '').trim().toLowerCase();
  return value === '1' || value === 'true' || value === 'yes' || value === 'on';
}

export function limitsBinding(env) {
  const binding = env?.VISUALIZER_LIMITS;
  if (!binding || typeof binding.get !== 'function' || typeof binding.idFromName !== 'function') return null;
  return binding;
}

export function missingConfig(env) {
  if (!kvStore(env)) return 'VISUALIZER_KV';
  if (!limitsBinding(env)) return 'VISUALIZER_LIMITS';
  if (!String(env?.TURNSTILE_SECRET_KEY || '').trim()) return 'TURNSTILE_SECRET_KEY';
  if (!visualizerRootSecret(env)) return 'VISUALIZER_TOKEN_SECRET';
  return '';
}

export async function isTesterRequest(env, request) {
  const expected = String(env?.VISUALIZER_TESTER_SECRET || '').trim();
  if (!expected) return false;
  const given = String(request?.headers?.get(TESTER_HEADER) || '').trim();
  if (!given) return false;
  return timingSafeEqualText(given, expected);
}

export function isPreviewDeployment(env, request) {
  const host = requestHost(request);
  if (isPagesDevHost(host)) return true;
  const mode = String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase();
  if (mode === 'production') return false;
  if (mode === 'preview' || mode === 'staging' || mode === 'demo') return true;
  const branch = String(env?.CF_PAGES_BRANCH || '').trim();
  if (branch && branch !== 'main') return true;
  return false;
}

export async function paidCallGate(env, request) {
  if (visualizerDisabled(env)) {
    return { ok: false, status: 503, error: UNAVAILABLE, code: 'disabled' };
  }
  const missing = missingConfig(env);
  if (missing) {
    console.error(`visualizer config missing: ${missing}`);
    return { ok: false, status: 503, error: UNAVAILABLE, code: 'not_configured' };
  }
  const tester = await isTesterRequest(env, request);
  const host = requestHost(request);
  if (isPagesDevHost(host) && !tester) {
    return { ok: false, status: 503, error: UNAVAILABLE, code: 'preview_host' };
  }
  if (isPreviewDeployment(env, request) && !tester) {
    return { ok: false, status: 503, error: UNAVAILABLE, code: 'preview_locked' };
  }
  return { ok: true, tester };
}

export async function alertBudget(env, alerts) {
  if (!Array.isArray(alerts) || !alerts.length) return;
  for (const alert of alerts) {
    console.error('[visualize] budget alert', alert);
  }
  const hook = String(env?.VISUALIZER_ALERT_WEBHOOK || '').trim();
  if (!hook) return;
  try {
    await fetch(hook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ source: 'visualizer', alerts, at: new Date().toISOString() }),
    });
  } catch (err) {
    console.error('[visualize] alert hook failed', err?.message || err);
  }
}
