import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import test from 'node:test';
import { handleTeamSpend } from '../functions/api/team/spend.js';
import { handleTeamVisualize } from '../functions/api/team/visualize.js';

const JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const HANDLE = 'arts-crafts-pub-table';
const TEAM_DOMAIN = 'https://foothills.cloudflareaccess.com';
const AUD = 'team-visualizer-aud';
const KID = 'team-kid';
const STAFF = 'lexi@foothillsamishfurniture.com';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = publicKey.export({ format: 'jwk' });
jwk.kid = KID;
jwk.alg = 'RS256';
jwk.use = 'sig';

function b64url(value) {
  const buf = Buffer.isBuffer(value) ? value : Buffer.from(typeof value === 'string' ? value : JSON.stringify(value));
  return buf.toString('base64url');
}

function staffJwt(email = STAFF) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', kid: KID, typ: 'JWT' };
  const payload = {
    aud: [AUD],
    email,
    exp: now + 3600,
    iat: now,
    iss: TEAM_DOMAIN,
    nbf: now - 10,
    sub: 'staff-1',
  };
  const body = `${b64url(header)}.${b64url(payload)}`;
  const signature = sign('RSA-SHA256', Buffer.from(body), privateKey);
  return `${body}.${signature.toString('base64url')}`;
}

function memoryKv() {
  const store = new Map();
  return {
    store,
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async put(key, value) { store.set(key, String(value)); },
  };
}

function memoryLedger({ spentUsd = 0, failReserve = false } = {}) {
  const reservations = new Map();
  let spent = spentUsd;
  let seq = 0;
  return {
    reservations,
    get spentUsd() { return spent; },
    async reserve({ estimatedCostUsd }) {
      if (failReserve) return { ok: false, code: 'unavailable' };
      const cost = Number(estimatedCostUsd) || 0;
      if (spent + cost > 480) {
        return { ok: false, code: 'budget', spentUsd: spent, budgetUsd: 500, stopAtUsd: 480 };
      }
      const reservationId = `r${++seq}`;
      reservations.set(reservationId, cost);
      spent += cost;
      return { ok: true, reservationId, spentUsd: spent, budgetUsd: 500, stopAtUsd: 480 };
    },
    async commit({ reservationId }) {
      reservations.delete(reservationId);
      return { ok: true, spentUsd: spent, budgetUsd: 500, stopAtUsd: 480 };
    },
    async release({ reservationId }) {
      const cost = reservations.get(reservationId) || 0;
      reservations.delete(reservationId);
      spent = Math.max(0, spent - cost);
      return { ok: true, spentUsd: spent };
    },
    async status() {
      return { ok: true, spentUsd: spent, budgetUsd: 500, stopAtUsd: 480, monthKey: '2027-01' };
    },
  };
}

function body(extra = {}) {
  return {
    handle: HANDLE,
    finish: 'as-shown',
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
    ...extra,
  };
}

function baseEnv(extra = {}) {
  return {
    OPENAI_API_KEY: 'test-openai',
    CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
    CF_ACCESS_AUD: AUD,
    VISUALIZER_KV: memoryKv(),
    VISUALIZER_LIMITS: memoryLedger(),
    PUBLIC_SITE_MODE: 'production',
    ...extra,
  };
}

async function postTeam(fields, env, { jwt = staffJwt(), headers = {}, path = '/api/team/visualize' } = {}) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    calls.push(href);
    if (href === `${TEAM_DOMAIN}/cdn-cgi/access/certs`) {
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href.endsWith('/catalog/arts-crafts-pub-table.webp') || href.includes('/swatches/') || href.includes('/stains/')) {
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
    }
    if (href === 'https://api.openai.com/v1/images/edits') {
      return new Response(JSON.stringify({ data: [{ b64_json: JPEG_B64 }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const requestHeaders = {
      accept: 'application/json',
      'content-type': 'application/json',
      origin: 'https://foothillsamishfurniture.com',
      ...headers,
    };
    if (jwt) requestHeaders['Cf-Access-Jwt-Assertion'] = jwt;
    const request = new Request(`https://foothillsamishfurniture.com${path}`, {
      method: path.endsWith('/spend') ? 'GET' : 'POST',
      headers: requestHeaders,
      body: path.endsWith('/spend') ? undefined : JSON.stringify(fields),
    });
    const handler = path.endsWith('/spend') ? handleTeamSpend : handleTeamVisualize;
    const response = await handler({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, calls };
  } finally {
    globalThis.fetch = original;
  }
}

test('team visualize rejects a missing Access JWT before the provider', async () => {
  const { status, calls } = await postTeam(body(), baseEnv(), { jwt: '' });
  assert.equal(status, 401);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a valid staff request returns a full-resolution render with no visitor cap', async () => {
  const env = baseEnv();
  for (let i = 0; i < 6; i++) {
    const { status, payload } = await postTeam(body(), env);
    assert.equal(status, 200, `render ${i + 1}`);
    assert.equal(payload.ok, true);
    assert.equal(payload.image, JPEG_B64);
  }
});

test('production fails closed when the spend ledger binding is missing', async () => {
  const env = baseEnv({ VISUALIZER_LIMITS: undefined });
  const { status, payload, calls } = await postTeam(body(), env);
  assert.equal(status, 503);
  assert.equal(payload.ok, false);
  assert.match(payload.error, /team renders paused/i);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('the monthly stop refuses a new team render', async () => {
  const env = baseEnv({ VISUALIZER_LIMITS: memoryLedger({ spentUsd: 480 }) });
  const { status, payload, calls } = await postTeam(body(), env);
  assert.equal(status, 429);
  assert.match(payload.error, /month|spend|paused|budget/i);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('the daily soft limit allows 60 renders and blocks the 61st', async () => {
  const env = baseEnv();
  for (let i = 0; i < 60; i++) {
    const { status } = await postTeam(body(), env);
    assert.equal(status, 200, `daily render ${i + 1}`);
  }
  const blocked = await postTeam(body(), env);
  assert.equal(blocked.status, 429);
  assert.match(blocked.payload.error, /today|daily|limit/i);
  assert.equal(blocked.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('VISUALIZER_DISABLED stops team renders', async () => {
  const { status, payload, calls } = await postTeam(body(), baseEnv({ VISUALIZER_DISABLED: 'true' }));
  assert.equal(status, 503);
  assert.match(payload.error, /paused|disabled|unavailable/i);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('preview deployments make no paid calls without the tester secret', async () => {
  const env = baseEnv({
    PUBLIC_SITE_MODE: 'staging',
    VISUALIZER_TESTER_SECRET: 'preview-secret',
  });
  const blocked = await postTeam(body(), env);
  assert.equal(blocked.status, 403);
  assert.equal(blocked.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const allowed = await postTeam(body(), env, {
    headers: { 'X-Visualizer-Tester-Secret': 'preview-secret' },
  });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.payload.ok, true);
});

test('walnut stain other than Natural is rejected', async () => {
  const { status, payload, calls } = await postTeam(body({
    finish: 'natural-walnut',
    stain: 'michaels',
  }), baseEnv());
  assert.equal(status, 400);
  assert.match(payload.error, /stain|natural|walnut/i);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('spend status fails closed in production when the ledger binding is missing', async () => {
  const env = baseEnv({ VISUALIZER_LIMITS: undefined });
  const { status, payload } = await postTeam({}, env, { path: '/api/team/spend' });
  assert.equal(status, 503);
  assert.equal(payload.ok, false);
  assert.match(payload.error, /team renders paused/i);
});

test('spend status reports month-to-date spend against the $500 budget', async () => {
  const env = baseEnv({ VISUALIZER_LIMITS: memoryLedger({ spentUsd: 12.5 }) });
  const { status, payload } = await postTeam({}, env, { path: '/api/team/spend' });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.spentUsd, 12.5);
  assert.equal(payload.budgetUsd, 500);
  assert.equal(payload.stopAtUsd, 480);
});
