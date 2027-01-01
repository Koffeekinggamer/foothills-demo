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

function memoryLedger({ spentUsd = 0, failReserve = false, dailyCount = 0 } = {}) {
  const reservations = new Map();
  let spent = spentUsd;
  let daily = dailyCount;
  let seq = 0;
  let chain = Promise.resolve();
  const lock = (fn) => {
    const run = chain.then(fn, fn);
    chain = run.then(() => {}, () => {});
    return run;
  };
  return {
    reservations,
    get spentUsd() { return spent; },
    get dailyCount() { return daily; },
    reserve(payload) {
      return lock(async () => {
        if (failReserve) return { ok: false, code: 'unavailable' };
        const dailyReq = payload?.daily;
        if (dailyReq && daily >= Number(dailyReq.limit || 60)) {
          return { ok: false, code: 'daily_limit', dailyCount: daily, dailyLimit: dailyReq.limit };
        }
        const cost = Number(payload?.estimatedCostUsd) || 0;
        if (spent + cost > 480) {
          return { ok: false, code: 'budget', spentUsd: spent, budgetUsd: 500, stopAtUsd: 480 };
        }
        const reservationId = `r${++seq}`;
        reservations.set(reservationId, { cost, daily: !!dailyReq });
        spent += cost;
        if (dailyReq) daily += 1;
        return { ok: true, reservationId, spentUsd: spent, budgetUsd: 500, stopAtUsd: 480, dailyCount: daily };
      });
    },
    commit({ reservationId }) {
      return lock(async () => {
        reservations.delete(reservationId);
        return { ok: true, spentUsd: spent, budgetUsd: 500, stopAtUsd: 480 };
      });
    },
    release({ reservationId }) {
      return lock(async () => {
        const held = reservations.get(reservationId);
        reservations.delete(reservationId);
        spent = Math.max(0, spent - (held?.cost || 0));
        if (held?.daily) daily = Math.max(0, daily - 1);
        return { ok: true, spentUsd: spent, dailyCount: daily };
      });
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

let fetchDepth = 0;
const originalFetch = globalThis.fetch;

function installTeamFetch(calls) {
  fetchDepth += 1;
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
}

function restoreTeamFetch() {
  fetchDepth = Math.max(0, fetchDepth - 1);
  if (fetchDepth === 0) globalThis.fetch = originalFetch;
}

async function postTeam(fields, env, { jwt = staffJwt(), headers = {}, path = '/api/team/visualize', omitOrigin = false, rawBody, streamBody = false } = {}) {
  const calls = [];
  installTeamFetch(calls);
  try {
    const requestHeaders = {
      accept: 'application/json',
      'content-type': 'application/json',
      origin: 'https://foothillsamishfurniture.com',
      ...headers,
    };
    if (omitOrigin) delete requestHeaders.origin;
    if (jwt) requestHeaders['Cf-Access-Jwt-Assertion'] = jwt;
    const payloadBody = path.endsWith('/spend')
      ? undefined
      : (rawBody ?? JSON.stringify(fields));
    const requestInit = {
      method: path.endsWith('/spend') ? 'GET' : 'POST',
      headers: requestHeaders,
    };
    if (payloadBody !== undefined && streamBody) {
      const bytes = new TextEncoder().encode(payloadBody);
      requestInit.body = new ReadableStream({
        start(controller) {
          controller.enqueue(bytes);
          controller.close();
        },
      });
      requestInit.duplex = 'half';
    } else if (payloadBody !== undefined) {
      requestInit.body = payloadBody;
    }
    const request = new Request(`https://foothillsamishfurniture.com${path}`, requestInit);
    const handler = path.endsWith('/spend') ? handleTeamSpend : handleTeamVisualize;
    const response = await handler({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, calls };
  } finally {
    restoreTeamFetch();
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

test('unset, empty, and unknown site modes fail closed without a ledger', async () => {
  for (const mode of [undefined, '', 'demo']) {
    const env = baseEnv({
      PUBLIC_SITE_MODE: mode,
      VISUALIZER_LIMITS: undefined,
      VISUALIZER_TESTER_SECRET: 'preview-secret',
    });
    if (mode === undefined) delete env.PUBLIC_SITE_MODE;
    const { status, payload, calls } = await postTeam(body(), env, {
      headers: { 'X-Visualizer-Tester-Secret': 'preview-secret' },
    });
    assert.equal(status, 503, `mode ${JSON.stringify(mode)}`);
    assert.match(payload.error, /team renders paused/i);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  }
});

test('unset, empty, and unknown site modes still require the tester secret before a paid call', async () => {
  for (const mode of [undefined, '', 'demo']) {
    const env = baseEnv({ PUBLIC_SITE_MODE: mode, VISUALIZER_TESTER_SECRET: 'preview-secret' });
    if (mode === undefined) delete env.PUBLIC_SITE_MODE;
    const blocked = await postTeam(body(), env);
    assert.equal(blocked.status, 403, `mode ${JSON.stringify(mode)}`);
    assert.equal(blocked.calls.includes('https://api.openai.com/v1/images/edits'), false);
  }
});

test('five parallel team renders at 59 of 60 allow exactly one success', async () => {
  const env = baseEnv({ VISUALIZER_LIMITS: memoryLedger({ dailyCount: 59 }) });
  const results = await Promise.all(Array.from({ length: 5 }, () => postTeam(body(), env)));
  const passed = results.filter((row) => row.status === 200);
  const blocked = results.filter((row) => row.status === 429);
  assert.equal(passed.length, 1);
  assert.equal(blocked.length, 4);
  assert.equal(results.filter((row) => row.calls.includes('https://api.openai.com/v1/images/edits')).length, 1);
});

test('a streamed team body without Content-Length is rejected past the size cap', async () => {
  const huge = JSON.stringify(body({ pad: 'x'.repeat(6 * 1024 * 1024) }));
  const { status, calls } = await postTeam(body(), baseEnv(), { rawBody: huge, streamBody: true });
  assert.equal(status, 413);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a team POST without an Origin header is rejected', async () => {
  const { status, calls } = await postTeam(body(), baseEnv(), { omitOrigin: true });
  assert.equal(status, 403);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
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
