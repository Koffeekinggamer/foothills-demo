/** Visualizer Turnstile: fail closed, action, hostname allowlist, token length, timeout. */

import { isPagesDevHost, requestHost } from './visualize-request.js';

export const TURNSTILE_TIMEOUT_MS = 8000;
export const TURNSTILE_TOKEN_MAX = 2048;
export const PRODUCTION_TURNSTILE_HOSTS = [
  'foothillsamishfurniture.com',
  'www.foothillsamishfurniture.com',
];

function extraHosts(env) {
  return String(env?.VISUALIZER_TURNSTILE_HOSTS || '')
    .split(',')
    .map((row) => row.trim().toLowerCase())
    .filter(Boolean);
}

export function allowedTurnstileHosts(env, request, { tester = false } = {}) {
  const hosts = new Set(PRODUCTION_TURNSTILE_HOSTS);
  for (const host of extraHosts(env)) hosts.add(host);
  const requestHostname = requestHost(request);
  if (tester && (isPagesDevHost(requestHostname) || requestHostname === 'localhost' || requestHostname === '127.0.0.1')) {
    hosts.add(requestHostname);
  }
  if (requestHostname === 'localhost' || requestHostname === '127.0.0.1') hosts.add(requestHostname);
  return hosts;
}

export async function checkVisualizerTurnstile(env, token, request, expectedAction, { tester = false } = {}) {
  const secret = String(env?.TURNSTILE_SECRET_KEY || '').trim();
  if (!secret) return { ok: false, missing: true };
  const turnstileToken = typeof token === 'string' ? token.trim() : '';
  if (!turnstileToken || turnstileToken.length > TURNSTILE_TOKEN_MAX) return { ok: false };
  const body = new URLSearchParams({ secret, response: turnstileToken });
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) body.set('remoteip', ip);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TURNSTILE_TIMEOUT_MS);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false };
    const data = await res.json();
    if (data?.success !== true) return { ok: false };
    if (String(data.action || '') !== String(expectedAction || '')) return { ok: false };
    const hostname = String(data.hostname || '').trim().toLowerCase();
    if (!hostname || !allowedTurnstileHosts(env, request, { tester }).has(hostname)) return { ok: false };
    return { ok: true };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}
