/** Visitor network keys: CF-Connecting-IP only, IPv6 /64 and /48, HMAC stored. */

import { hmacSign, visualizerPurposeSecret } from './visualize-sign.js';

export const IP_MISSING_ERROR = 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.';

function stripZone(ip) {
  return String(ip || '').trim().split('%')[0];
}

function parseIpv4(ip) {
  const parts = String(ip || '').split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((part) => Number(part));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums;
}

function expandIpv6(ip) {
  const raw = stripZone(ip).toLowerCase();
  if (!raw.includes(':')) return null;
  if (raw.includes('.')) {
    const last = raw.lastIndexOf(':');
    const v4 = parseIpv4(raw.slice(last + 1));
    if (!v4) return null;
    const head = raw.slice(0, last);
    const mapped = `${head}:${((v4[0] << 8) | v4[1]).toString(16)}:${((v4[2] << 8) | v4[3]).toString(16)}`;
    return expandIpv6(mapped);
  }
  const halves = raw.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  if (left.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  if (right.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  const fill = 8 - left.length - right.length;
  if (halves.length === 1 && left.length !== 8) return null;
  if (halves.length === 2 && fill < 0) return null;
  const mid = halves.length === 2 ? Array(fill).fill('0') : [];
  return [...left, ...mid, ...right].map((part) => part.padStart(4, '0'));
}

export function normalizeNetwork(ip) {
  const raw = stripZone(ip);
  if (!raw) return null;
  const v4 = parseIpv4(raw);
  if (v4) {
    const exact = v4.join('.');
    return { family: 4, network: exact, prefix: exact, raw: exact };
  }
  const hextets = expandIpv6(raw);
  if (!hextets) return null;
  const network = `${hextets.slice(0, 4).join(':')}::/64`;
  const prefix = `${hextets.slice(0, 3).join(':')}::/48`;
  return { family: 6, network, prefix, raw };
}

export function connectingIp(request) {
  return String(request?.headers?.get('cf-connecting-ip') || '').trim();
}

function bytesToHex(bytes) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function hmacNetworkKey(env, value, purpose = 'network-key') {
  const secret = await visualizerPurposeSecret(env, purpose);
  if (!secret || !value) return '';
  return bytesToHex(await hmacSign(secret, String(value)));
}

export async function visitorNetwork(env, request) {
  const ip = connectingIp(request);
  if (!ip) return { ok: false, status: 503, error: IP_MISSING_ERROR };
  const normalized = normalizeNetwork(ip);
  if (!normalized) return { ok: false, status: 503, error: IP_MISSING_ERROR };
  const networkKey = await hmacNetworkKey(env, normalized.network, 'network-key');
  const prefixKey = await hmacNetworkKey(env, normalized.prefix, 'prefix-key');
  if (!networkKey || !prefixKey) return { ok: false, status: 503, error: IP_MISSING_ERROR };
  return { ok: true, ip, networkKey, prefixKey, family: normalized.family };
}
