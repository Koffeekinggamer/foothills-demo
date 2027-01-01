/** Cloudflare Access JWT check for staff-only team APIs. */

export const STAFF_EMAIL_DOMAINS = ['foothillsamishfurniture.com', 'millerbilt.com'];

const UNAUTH = { ok: false, status: 401, error: 'Staff sign-in is required.' };

function teamIssuer(domain) {
  const raw = String(domain || '').trim().replace(/\/+$/, '');
  if (!raw) return '';
  if (/^https:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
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
  const email = String(value || '').trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1 || at === email.length - 1) return '';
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

async function fetchJwks(issuer, fetchImpl) {
  const res = await fetchImpl(`${issuer}/cdn-cgi/access/certs`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return [];
  const body = await res.json();
  return Array.isArray(body?.keys) ? body.keys : [];
}

export async function verifyTeamAccess(request, env, { fetchImpl = fetch, now = Date.now() } = {}) {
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

  let keys;
  try {
    keys = await fetchJwks(issuer, fetchImpl);
  } catch {
    return UNAUTH;
  }
  const kid = String(header?.kid || '');
  const candidates = kid ? keys.filter((key) => String(key.kid || '') === kid) : keys;
  if (!candidates.length) return UNAUTH;

  const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const signature = decodePart(parts[2]);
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
  if (payload.nbf != null && Number(payload.nbf) > nowSec + 60) return UNAUTH;
  if (String(payload.iss || '') !== issuer) return UNAUTH;
  if (!audienceMatches(payload.aud, audience)) return UNAUTH;

  const email = staffEmail(payload.email);
  if (!email) return UNAUTH;
  return { ok: true, email, payload };
}
