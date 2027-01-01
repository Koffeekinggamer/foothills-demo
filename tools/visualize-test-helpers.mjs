import { memoryLimits } from '../functions/_lib/visualize-memory-limits.js';
import { visitorNetwork } from '../functions/_lib/visualize-ip.js';
import { recordPreview } from '../functions/_lib/visualize-gate.js';

export const JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

export function uniqueJpegB64(tag = 1) {
  const bytes = Buffer.from(JPEG_B64, 'base64');
  const unique = Buffer.concat([bytes, Buffer.from([0xff, 0xfe, 0x00, 0x04, tag & 0xff, (tag >> 8) & 0xff])]);
  return unique.toString('base64');
}

export function memoryKv() {
  const store = new Map();
  return {
    store,
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async put(key, value) { store.set(key, String(value)); },
  };
}

export function visualizerEnv(extra = {}) {
  const kv = extra.VISUALIZER_KV === false ? undefined : (extra.VISUALIZER_KV || memoryKv());
  const limits = extra.VISUALIZER_LIMITS === false ? undefined : (extra.VISUALIZER_LIMITS || memoryLimits());
  const env = {
    OPENAI_API_KEY: 'test-openai',
    TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
    VISUALIZER_TOKEN_SECRET: 'token-secret',
    PUBLIC_SITE_MODE: 'production',
    ...extra,
  };
  if (kv) env.VISUALIZER_KV = kv;
  else delete env.VISUALIZER_KV;
  if (limits) env.VISUALIZER_LIMITS = limits;
  else delete env.VISUALIZER_LIMITS;
  return env;
}

export function turnstileOk(action, hostname = 'foothillsamishfurniture.com') {
  return { success: true, action, hostname };
}

export function visualizeHeaders({ ip = '203.0.113.9', cookie, origin = 'https://foothillsamishfurniture.com', tester, contentType = 'application/json' } = {}) {
  return {
    accept: 'application/json',
    'content-type': contentType,
    origin,
    'cf-connecting-ip': ip,
    ...(cookie ? { cookie } : {}),
    ...(tester ? { 'x-visualizer-tester-secret': tester } : {}),
  };
}

export async function seedPreviewRecord(env, ip = '203.0.113.9') {
  const request = new Request('https://foothillsamishfurniture.com/api/visualize', {
    headers: { 'cf-connecting-ip': ip },
  });
  const network = await visitorNetwork(env, request);
  if (!network.ok) throw new Error('could not seed preview record');
  const recorded = await recordPreview(env, network.networkKey);
  if (!recorded) throw new Error('could not sign preview record');
  return network;
}

export function cookieFrom(headers, name = 'viz_unlock') {
  const raw = headers.get('set-cookie') || '';
  const match = raw.match(new RegExp(`${name}=([^;]+)`));
  return match ? `${name}=${match[1]}` : '';
}
