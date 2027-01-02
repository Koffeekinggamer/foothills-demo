/** Cloudflare Access JWT check for staff-only team APIs. */

export const STAFF_EMAIL_DOMAINS = ['foothillsamishfurniture.com', 'millerbilt.com'];

const UNAUTH = { ok: false, status: 401, error: 'Staff sign-in is required.' };
const JWKS_TTL_MS = 10 * 60 * 1000;
const JWKS_FORCE_MIN_MS = 60 * 1000;
const JWKS_TIMEOUT_MS = 5 * 1000;
const jwksCache = new Map();
const jwksInflight = new Map();
const jwksForcedAt = new Map();

export function resetTeamJwksCache() {
  jwksCache.clear();
  jwksInflight.clear();
  jwksForcedAt.clear();
}

function teamIssuer(domain) {
  const raw = String(domain || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  if (/^http:\/\//i.test(raw)) return '';
  const candidate = /^https:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || !url.hostname) return '';
    if (url.pathname && url.pathname !== '/') return '';
    if (url.search || url.hash) return '';
    return url.origin;
  } catch {
    return '';
  }
}

function decodePart(part) {
  const padded = String(part || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = padded.length % 4 === 0 ? '' : '='.repeat(4 - (padded.length % 4));
  const bin = atob(padded + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function decodeJson(part) {
  return JSON.parse(new TextDecoder().decode(decodePart(part)));
}

function audienceMatches(aud, expected) {
  if (Array.isArray(aud)) return aud.map(String).includes(expected);
  return String(aud || '') === expected;
}

export function staffEmail(value) {
  const raw = String(value || '');
  if (/[\r\n]/.test(raw)) return '';
  const email = raw.trim().toLowerCase();
  if (!email || /\s/.test(email)) return '';
  const at = email.lastIndexOf('@');
  if (at < 1 || at === email.length - 1) return '';
  if (email.indexOf('@') !== at) return '';
  const domain = email.slice(at + 1);
  if (!STAFF_EMAIL_DOMAINS.includes(domain)) return '';
  return email;
}

async function importJwk(jwk) {
  return crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
}

function cacheTtlMs(header) {
  const raw = String(header || '');
  if (/(?:^|,)\s*(?:no-store|no-cache)\b/i.test(raw)) return 0;
  const match = /(?:^|,)\s*max-age=(\d+)/i.exec(raw);
  if (!match) return JWKS_TTL_MS;
  const seconds = Number(match[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.min(seconds * 1000, JWKS_TTL_MS);
}

function cachedKeys(issuer) {
  const hit = jwksCache.get(issuer);
  if (hit && hit.expiresAt > Date.now()) return hit.keys;
  return null;
}

async function fetchJwks(issuer, fetchImpl, timeoutMs = JWKS_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(`${issuer}/cdn-cgi/access/certs`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error('jwks');
    const body = await res.json();
    const keys = Array.isArray(body?.keys) ? body.keys : [];
    const ttl = cacheTtlMs(res.headers.get('cache-control'));
    if (ttl > 0) {
      jwksCache.set(issuer, { keys, expiresAt: Date.now() + ttl });
    } else {
      jwksCache.delete(issuer);
    }
    return keys;
  } finally {
    clearTimeout(timer);
  }
}

async function loadJwks(issuer, fetchImpl, { force = false, timeoutMs = JWKS_TIMEOUT_MS } = {}) {
  if (!force) {
    const hit = cachedKeys(issuer);
    if (hit) return hit;
  } else {
    const last = jwksForcedAt.get(issuer) || 0;
    if (Date.now() - last < JWKS_FORCE_MIN_MS) {
      const hit = cachedKeys(issuer) || jwksCache.get(issuer)?.keys;
      if (hit) return hit;
      throw new Error('jwks');
    }
    jwksForcedAt.set(issuer, Date.now());
  }

  const pending = jwksInflight.get(issuer);
  if (pending) return pending;

  const request = fetchJwks(issuer, fetchImpl, timeoutMs).finally(() => {
    if (jwksInflight.get(issuer) === request) jwksInflight.delete(issuer);
  });
  jwksInflight.set(issuer, request);
  return request;
}

function isUsableRsaSigJwk(key) {
  if (!key || typeof key !== 'object') return false;
  if (String(key.kty || '') !== 'RSA') return false;
  if (key.alg && String(key.alg) !== 'RS256') return false;
  if (key.use && String(key.use) !== 'sig') return false;
  return true;
}

function keysForKid(keys, kid) {
  const usable = keys.filter(isUsableRsaSigJwk);
  return kid ? usable.filter((key) => String(key.kid || '') === kid) : usable;
}

export async function verifyTeamAccess(
  request,
  env,
  { fetchImpl = fetch, now = Date.now(), jwksTimeoutMs = JWKS_TIMEOUT_MS } = {},
) {
  const issuer = teamIssuer(env?.CF_ACCESS_TEAM_DOMAIN);
  const audience = String(env?.CF_ACCESS_AUD || '').trim();
  if (!issuer || !audience) return UNAUTH;

  const token = String(request?.headers?.get('Cf-Access-Jwt-Assertion') || '').trim();
  if (!token) return UNAUTH;
  const parts = token.split('.');
  if (parts.length !== 3) return UNAUTH;

  let header;
  let payload;
  try {
    header = decodeJson(parts[0]);
    payload = decodeJson(parts[1]);
  } catch {
    return UNAUTH;
  }
  if (String(header?.alg || '') !== 'RS256') return UNAUTH;

  const kid = String(header?.kid || '');
  let keys;
  try {
    keys = await loadJwks(issuer, fetchImpl, { timeoutMs: jwksTimeoutMs });
    if (kid && !keysForKid(keys, kid).length) {
      keys = await loadJwks(issuer, fetchImpl, { force: true, timeoutMs: jwksTimeoutMs });
    }
  } catch {
    return UNAUTH;
  }
  const candidates = keysForKid(keys, kid);
  if (!candidates.length) return UNAUTH;

  const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  let signature;
  try {
    signature = decodePart(parts[2]);
  } catch {
    return UNAUTH;
  }
  let verified = false;
  for (const jwk of candidates) {
    try {
      const key = await importJwk(jwk);
      verified = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, signature, signed);
      if (verified) break;
    } catch {
      verified = false;
    }
  }
  if (!verified) return UNAUTH;

  const nowSec = Math.floor(Number(now) / 1000);
  if (!Number.isFinite(payload?.exp) || payload.exp <= nowSec) return UNAUTH;
  if (!Number.isFinite(payload?.iat) || payload.iat > nowSec + 60) return UNAUTH;
  if (payload.nbf != null) {
    const nbf = Number(payload.nbf);
    if (!Number.isFinite(nbf) || nbf > nowSec + 60) return UNAUTH;
  }
  if (String(payload.iss || '') !== issuer) return UNAUTH;
  if (!audienceMatches(payload.aud, audience)) return UNAUTH;

  const email = staffEmail(payload.email);
  if (!email) return UNAUTH;
  return { ok: true, email, payload };
}
