import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import test from 'node:test';
import { handleTeamSpend } from '../functions/api/team/spend.js';
import { handleTeamVisualize } from '../functions/api/team/visualize.js';
import { memoryLimits } from '../functions/_lib/visualize-memory-limits.js';
import { CLIENT_CAPS, commit, emptyState, etParts, release, reserve } from '../workers/visualizer-limits/src/ledger.js';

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

function fakeLimits(reserveBody, { status = 200, commitBody = { ok: true }, commitStatus = 200 } = {}) {
  const ops = [];
  return {
    ops,
    idFromName(name) { return String(name || 'visualizer-spend'); },
    get() {
      return {
        async fetch(input) {
          const url = new URL(typeof input === 'string' ? input : input.url);
          const op = url.pathname.replace(/^\//, '');
          ops.push(op);
          if (op === 'reserve') {
            return new Response(JSON.stringify(reserveBody), {
              status,
              headers: { 'content-type': 'application/json' },
            });
          }
          if (op === 'commit') {
            return new Response(JSON.stringify(commitBody), {
              status: commitStatus,
              headers: { 'content-type': 'application/json' },
            });
          }
          return new Response(JSON.stringify({ ok: true }), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          });
        },
      };
    },
  };
}

function seedTeamDaily(limits, email, count) {
  const dayKey = etParts().dayKey;
  limits.state.teamDaily[`${email}:${dayKey}`] = count;
}

function reservationRows(limits) {
  return Object.values(limits.state.reservations);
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
    VISUALIZER_LIMITS: memoryLimits(),
    PUBLIC_SITE_MODE: 'production',
    ...extra,
  };
}

let fetchDepth = 0;
const originalFetch = globalThis.fetch;

function installTeamFetch(calls, { openaiTimeout = false, openaiInvalid = false, missingCatalog = false } = {}) {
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
      if (missingCatalog && href.includes('/catalog/')) {
        return new Response('missing', { status: 404 });
      }
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
    }
    if (href === 'https://api.openai.com/v1/images/edits') {
      if (openaiTimeout) {
        const err = new Error('aborted');
        err.name = 'AbortError';
        throw err;
      }
      if (openaiInvalid) {
        return new Response(JSON.stringify({ data: [{}] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }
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

async function postTeam(fields, env, {
  jwt = staffJwt(),
  headers = {},
  path = '/api/team/visualize',
  omitOrigin = false,
  rawBody,
  streamBody = false,
  host = 'https://foothillsamishfurniture.com',
  openaiTimeout = false,
  openaiInvalid = false,
  missingCatalog = false,
} = {}) {
  const calls = [];
  installTeamFetch(calls, { openaiTimeout, openaiInvalid, missingCatalog });
  try {
    const requestHeaders = {
      accept: 'application/json',
      'content-type': 'application/json',
      origin: host,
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
    const request = new Request(`${host}${path}`, requestInit);
    const handler = path.endsWith('/spend') ? handleTeamSpend : handleTeamVisualize;
    const response = await handler({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, calls, headers: response.headers };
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
  const limits = memoryLimits();
  limits.state.monthSpentMicros = 480_000_000;
  const env = baseEnv({ VISUALIZER_LIMITS: limits });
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

test('preview deployments allow paid team calls for a verified staff JWT without the tester secret', async () => {
  const env = baseEnv({
    PUBLIC_SITE_MODE: 'staging',
    VISUALIZER_TESTER_SECRET: 'preview-secret',
  });
  const staff = await postTeam(body(), env);
  assert.equal(staff.status, 200);
  assert.equal(staff.payload.ok, true);

  const noJwt = await postTeam(body(), env, { jwt: '' });
  assert.equal(noJwt.status, 401);
  assert.equal(noJwt.calls.includes('https://api.openai.com/v1/images/edits'), false);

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

test('rustic walnut stain other than Natural is rejected', async () => {
  const { status, payload, calls } = await postTeam(body({
    finish: 'rustic-walnut',
    stain: 'onyx',
  }), baseEnv());
  assert.equal(status, 400);
  assert.match(payload.error, /stain|natural|walnut/i);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('spend status fails closed in production when the ledger binding is missing', async () => {
  const env = baseEnv({ VISUALIZER_LIMITS: undefined, VISUALIZER_TESTER_SECRET: 'admin-secret' });
  const { status, payload } = await postTeam({}, env, { path: '/api/team/spend', headers: { 'x-visualizer-tester-secret': 'admin-secret' } });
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

test('unset, empty, and unknown site modes allow a verified staff JWT without the tester secret', async () => {
  for (const mode of [undefined, '', 'demo']) {
    const env = baseEnv({ PUBLIC_SITE_MODE: mode, VISUALIZER_TESTER_SECRET: 'preview-secret' });
    if (mode === undefined) delete env.PUBLIC_SITE_MODE;
    const staff = await postTeam(body(), env);
    assert.equal(staff.status, 200, `mode ${JSON.stringify(mode)}`);
    const noJwt = await postTeam(body(), env, { jwt: '' });
    assert.equal(noJwt.status, 401, `mode ${JSON.stringify(mode)}`);
    assert.equal(noJwt.calls.includes('https://api.openai.com/v1/images/edits'), false);
  }
});

test('five parallel team renders at 59 of 60 allow exactly one success', async () => {
  const limits = memoryLimits();
  seedTeamDaily(limits, STAFF, 59);
  const env = baseEnv({ VISUALIZER_LIMITS: limits });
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

test('spend status reports month-to-date spend against the $500 budget for admin requests', async () => {
  const limits = memoryLimits();
  limits.state.monthKey = etParts().monthKey;
  limits.state.monthSpentMicros = 12_500_000;
  const { status, payload } = await postTeam({}, baseEnv({ VISUALIZER_LIMITS: limits, VISUALIZER_TESTER_SECRET: 'admin-secret' }), { path: '/api/team/spend', headers: { 'x-visualizer-tester-secret': 'admin-secret' } });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.spentUsd, 12.5);
  assert.equal(payload.budgetUsd, 500);
  assert.equal(payload.stopAtUsd, 480);
});

test('a tripped quota circuit pauses team renders with quota_paused', async () => {
  const limits = memoryLimits();
  limits.state.circuitUntil = Date.now() + 60_000;
  limits.state.circuitReason = 'quota';
  const { status, payload, calls } = await postTeam(body(), baseEnv({ VISUALIZER_LIMITS: limits }));
  assert.equal(status, 503);
  assert.equal(payload.ok, false);
  assert.equal(payload.code, 'quota_paused');
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('team reserve uses the Durable Object day and does not send a client dayKey', async () => {
  const limits = memoryLimits();
  const seen = [];
  const inner = limits.get(limits.idFromName('visualizer-spend'));
  limits.get = () => ({
    fetch(input, init) {
      const request = typeof input === 'string' ? new Request(input, init) : input;
      return request.clone().json().then((payload) => {
        seen.push(payload);
        return inner.fetch(request);
      });
    },
  });
  const { status } = await postTeam(body(), baseEnv({ VISUALIZER_LIMITS: limits }));
  assert.equal(status, 200);
  const reserve = seen.find((row) => row && row.daily);
  assert.ok(reserve);
  assert.equal(reserve.daily.key, STAFF);
  assert.equal(reserve.daily.limit, 60);
  assert.equal(Object.hasOwn(reserve.daily, 'dayKey'), false);
  assert.equal(reserve.clientId, 'team-app');
});

test('a reservation without a reservationId fails closed before the provider', async () => {
  const env = baseEnv({ VISUALIZER_LIMITS: fakeLimits({ ok: true, dailyCount: 1 }) });
  const { status, payload, calls } = await postTeam(body(), env);
  assert.equal(status, 503);
  assert.equal(payload.ok, false);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a ledger success body on a non-OK HTTP status fails closed', async () => {
  const env = baseEnv({
    VISUALIZER_LIMITS: fakeLimits({ ok: true, reservationId: 'r1', dailyCount: 1 }, { status: 500 }),
  });
  const { status, calls } = await postTeam(body(), env);
  assert.equal(status, 503);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a team dailyCount above the staff limit fails closed', async () => {
  const env = baseEnv({
    VISUALIZER_LIMITS: fakeLimits({ ok: true, reservationId: 'r1', dailyCount: 61 }),
  });
  const { status, calls } = await postTeam(body(), env);
  assert.equal(status, 503);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('preview hosts allow a verified staff JWT without the tester secret even when PUBLIC_SITE_MODE is production', async () => {
  const env = baseEnv({
    PUBLIC_SITE_MODE: 'production',
    VISUALIZER_TESTER_SECRET: 'preview-secret',
  });
  const staff = await postTeam(body(), env, { host: 'https://foothills-site.pages.dev' });
  assert.equal(staff.status, 200);
  const noJwt = await postTeam(body(), env, { host: 'https://foothills-site.pages.dev', jwt: '' });
  assert.equal(noJwt.status, 401);
  assert.equal(noJwt.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const allowed = await postTeam(body(), env, {
    host: 'https://foothills-site.pages.dev',
    headers: { 'X-Visualizer-Tester-Secret': 'preview-secret' },
  });
  assert.equal(allowed.status, 200);
});

test('a non-main Pages branch allows a verified staff JWT without the tester secret even when PUBLIC_SITE_MODE is production', async () => {
  const env = baseEnv({
    PUBLIC_SITE_MODE: 'production',
    CF_PAGES_BRANCH: 'cursor/team-room-visualizer-1b2f',
    VISUALIZER_TESTER_SECRET: 'preview-secret',
  });
  const staff = await postTeam(body(), env);
  assert.equal(staff.status, 200);
  const noJwt = await postTeam(body(), env, { jwt: '' });
  assert.equal(noJwt.status, 401);
  assert.equal(noJwt.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a provider timeout commits the team reservation as spent', async () => {
  const limits = memoryLimits();
  const { status } = await postTeam(body(), baseEnv({ VISUALIZER_LIMITS: limits }), { openaiTimeout: true });
  assert.equal(status, 504);
  const render = reservationRows(limits).find((row) => row.kind === 'render');
  assert.equal(render.status, 'committed');
  assert.equal(limits.state.monthReservedMicros, 0);
  assert.ok(limits.state.monthSpentMicros >= 200_000);
});

test('invalid provider output commits the team reservation as spent', async () => {
  const limits = memoryLimits();
  const { status, payload } = await postTeam(body(), baseEnv({ VISUALIZER_LIMITS: limits }), { openaiInvalid: true });
  assert.equal(status, 502);
  assert.equal(payload.code, 'invalid_response');
  const render = reservationRows(limits).find((row) => row.kind === 'render');
  assert.equal(render.status, 'committed');
});

test('a missing image key releases the team reservation', async () => {
  const limits = memoryLimits();
  const env = baseEnv({ VISUALIZER_LIMITS: limits, OPENAI_API_KEY: '' });
  const { status, payload } = await postTeam(body(), env);
  assert.equal(status, 503);
  assert.equal(payload.code, 'not_configured');
  const render = reservationRows(limits).find((row) => row.kind === 'render');
  assert.equal(render.status, 'released');
  assert.equal(limits.state.monthSpentMicros, 0);
});

test('a post-call provider exception commits the team reservation as spent', async () => {
  const limits = memoryLimits();
  const env = baseEnv({ VISUALIZER_LIMITS: limits });
  const calls = [];
  installTeamFetch(calls);
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    if (String(target) === 'https://api.openai.com/v1/images/edits') {
      throw new Error('provider exploded');
    }
    return original(target, init);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/team/visualize', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        origin: 'https://foothillsamishfurniture.com',
        'Cf-Access-Jwt-Assertion': staffJwt(),
      },
      body: JSON.stringify(body()),
    });
    const response = await handleTeamVisualize({ request, env });
    assert.equal(response.status, 502);
  } finally {
    restoreTeamFetch();
  }
  const render = reservationRows(limits).find((row) => row.kind === 'render');
  assert.equal(render.status, 'committed');
});

test('a malformed commit response does not silently succeed the team ledger write', async () => {
  const limits = fakeLimits(
    { ok: true, reservationId: 'r1', dailyCount: 1 },
    { commitBody: { spentUsd: 0.2 }, commitStatus: 200 },
  );
  const { status, payload } = await postTeam(body(), baseEnv({ VISUALIZER_LIMITS: limits }));
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(limits.ops.includes('commit'), true);
  assert.equal(limits.ops.includes('release'), false);
});

test('a catalog fetch failure before the provider releases the team reservation', async () => {
  const limits = memoryLimits();
  const { status } = await postTeam(body(), baseEnv({ VISUALIZER_LIMITS: limits }), { missingCatalog: true });
  assert.equal(status, 502);
  const render = reservationRows(limits).find((row) => row.kind === 'render');
  assert.equal(render.status, 'released');
  assert.equal(limits.state.monthSpentMicros, 0);
});

// Preview team renders: a server-verified staff Access JWT is enough on preview hosts.

function forgedStaffJwt() {
  const { privateKey: otherKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64url({ alg: 'RS256', kid: KID, typ: 'JWT' })}.${b64url({
    aud: [AUD], email: STAFF, exp: now + 3600, iat: now, iss: TEAM_DOMAIN, nbf: now - 10, sub: 'staff-1',
  })}`;
  return `${body}.${sign('RSA-SHA256', Buffer.from(body), otherKey).toString('base64url')}`;
}

const PREVIEW_HOST = 'https://cursor-team-room-visualizer.foothills-site.pages.dev';

function previewEnv(extra = {}) {
  return baseEnv({
    PUBLIC_SITE_MODE: 'staging',
    CF_PAGES_BRANCH: 'cursor/team-room-visualizer-1b2f',
    VISUALIZER_TESTER_SECRET: 'preview-secret',
    ...extra,
  });
}

test('a verified staff Access JWT allows a team render on a preview host without the tester secret', async () => {
  const { status, payload, calls } = await postTeam(body(), previewEnv(), { host: PREVIEW_HOST });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('a verified staff Access JWT allows a team render on a non-main branch and staging mode', async () => {
  const { status, payload } = await postTeam(body(), previewEnv(), { host: 'https://foothillsamishfurniture.com' });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
});

test('a preview team render without an Access JWT is refused before the provider', async () => {
  const { status, calls } = await postTeam(body(), previewEnv(), { host: PREVIEW_HOST, jwt: '' });
  assert.equal(status, 401);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a preview team render without an Access JWT is refused even with the tester secret', async () => {
  const { status, calls } = await postTeam(body(), previewEnv(), {
    host: PREVIEW_HOST,
    jwt: '',
    headers: { 'X-Visualizer-Tester-Secret': 'preview-secret' },
  });
  assert.equal(status, 401);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a preview team render with a forged Access JWT is refused before the provider', async () => {
  const { status, calls } = await postTeam(body(), previewEnv(), { host: PREVIEW_HOST, jwt: forgedStaffJwt() });
  assert.equal(status, 401);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a preview team render with a staff JWT for a non-staff email domain is refused', async () => {
  const { status, calls } = await postTeam(body(), previewEnv(), { host: PREVIEW_HOST, jwt: staffJwt('someone@gmail.com') });
  assert.equal(status, 401);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('the tester secret still lets automation render on preview when a staff JWT is present', async () => {
  const { status } = await postTeam(body(), previewEnv(), {
    host: PREVIEW_HOST,
    headers: { 'X-Visualizer-Tester-Secret': 'preview-secret' },
  });
  assert.equal(status, 200);
});

test('a verified staff JWT on preview still pauses on quota_paused from the shared ledger', async () => {
  const limits = fakeLimits({ ok: false, code: 'quota_paused', status: 503, reason: 'quota' }, { status: 503 });
  const { status, payload, calls } = await postTeam(body(), previewEnv({ VISUALIZER_LIMITS: limits }), { host: PREVIEW_HOST });
  assert.equal(status, 503);
  assert.equal(payload.code, 'quota_paused');
  assert.deepEqual(limits.ops, ['reserve']);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a verified staff JWT on preview still fails closed when the shared ledger is missing', async () => {
  const { status, calls } = await postTeam(body(), previewEnv({ VISUALIZER_LIMITS: undefined }), { host: PREVIEW_HOST });
  assert.equal(status, 503);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a verified staff JWT on preview still reserves on the shared ledger before rendering', async () => {
  const limits = memoryLimits();
  const { status } = await postTeam(body(), previewEnv({ VISUALIZER_LIMITS: limits }), { host: PREVIEW_HOST });
  assert.equal(status, 200);
  const rows = reservationRows(limits);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, 'committed');
  assert.equal(rows[0].clientId, 'team-app');
});

test('the public visualizer guard still blocks paid calls on preview hosts without the tester secret', async () => {
  const { paidCallGate } = await import('../functions/_lib/visualize-guard.js');
  const env = {
    PUBLIC_SITE_MODE: 'staging',
    CF_PAGES_BRANCH: 'cursor/team-room-visualizer-1b2f',
    VISUALIZER_TESTER_SECRET: 'preview-secret',
    VISUALIZER_KV: memoryKv(),
    VISUALIZER_LIMITS: memoryLimits(),
    TURNSTILE_SECRET_KEY: 'turnstile',
    VISUALIZER_TOKEN_SECRET: 'token-secret',
  };
  const request = new Request(`${PREVIEW_HOST}/api/visualize`, {
    method: 'POST',
    headers: { 'Cf-Access-Jwt-Assertion': staffJwt() },
  });
  const gate = await paidCallGate(env, request);
  assert.equal(gate.ok, false);
  assert.equal(gate.code, 'preview_host');
});

test('team visualize rejects non-JSON Content-Type with 415 before the provider', async () => {
  const { status, calls } = await postTeam(body(), baseEnv(), {
    headers: { 'content-type': 'text/plain' },
  });
  assert.equal(status, 415);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('team visualize and spend responses include Vary for Access JWT and Origin', async () => {
  const env = baseEnv();
  const spend = await postTeam(null, { ...env, VISUALIZER_TESTER_SECRET: 'admin-secret' }, { path: '/api/team/spend', headers: { 'x-visualizer-tester-secret': 'admin-secret' } });
  assert.equal(spend.status, 200);
  assert.match(String(spend.headers.get('vary') || ''), /Cf-Access-Jwt-Assertion/i);
  assert.match(String(spend.headers.get('vary') || ''), /Origin/i);

  const viz = await postTeam(body(), env);
  assert.equal(viz.status, 200);
  assert.match(String(viz.headers.get('vary') || ''), /Cf-Access-Jwt-Assertion/i);
  assert.match(String(viz.headers.get('vary') || ''), /Origin/i);
});

test('team ledger enforces concurrentRenders cap and returns Retry-After', async () => {
  const state = emptyState();
  const now = Date.now();
  const cap = CLIENT_CAPS['team-app'].concurrentRenders;
  const ids = [];
  for (let i = 0; i < cap; i++) {
    const res = reserve(state, {
      clientId: 'team-app',
      source: 'team',
      kind: 'render',
      actor: `staff${i}@foothillsamishfurniture.com`,
      networkKey: `staff${i}@foothillsamishfurniture.com`,
      daily: { key: `staff${i}@foothillsamishfurniture.com`, limit: 60 },
      estimatedCostUsd: 0.2,
    }, now);
    assert.equal(res.ok, true, `concurrent slot ${i + 1}`);
    ids.push(res.reservationId);
  }
  const blocked = reserve(state, {
    clientId: 'team-app',
    source: 'team',
    kind: 'render',
    actor: 'overflow@foothillsamishfurniture.com',
    networkKey: 'overflow@foothillsamishfurniture.com',
    daily: { key: 'overflow@foothillsamishfurniture.com', limit: 60 },
    estimatedCostUsd: 0.2,
  }, now);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'concurrent_cap');
  assert.equal(blocked.status, 429);
  assert.ok(blocked.retryAfter > 0);

  // Releasing one slot allows the next reservation
  assert.equal(release(state, ids[0], now).ok, true);
  const afterRelease = reserve(state, {
    clientId: 'team-app',
    source: 'team',
    kind: 'render',
    actor: 'overflow@foothillsamishfurniture.com',
    networkKey: 'overflow@foothillsamishfurniture.com',
    daily: { key: 'overflow@foothillsamishfurniture.com', limit: 60 },
    estimatedCostUsd: 0.2,
  }, now);
  assert.equal(afterRelease.ok, true);
  assert.equal(commit(state, afterRelease.reservationId, now).ok, true);
});

test('team ledger enforces client-wide rendersPerDay cap across staff and prunes stale teamDaily keys', async () => {
  const state = emptyState();
  const day1 = Date.UTC(2027, 0, 1, 15, 0, 0);
  const dayCap = CLIENT_CAPS['team-app'].rendersPerDay;
  for (let i = 0; i < dayCap; i++) {
    const staff = `staff${i % 5}@foothillsamishfurniture.com`;
    const res = reserve(state, {
      clientId: 'team-app',
      source: 'team',
      kind: 'render',
      actor: staff,
      networkKey: staff,
      daily: { key: staff, limit: 60 },
      estimatedCostUsd: 0.2,
    }, day1);
    assert.equal(res.ok, true, `day render ${i + 1}`);
    assert.equal(commit(state, res.reservationId, day1).ok, true);
  }
  const blocked = reserve(state, {
    clientId: 'team-app',
    source: 'team',
    kind: 'render',
    actor: 'staff9@foothillsamishfurniture.com',
    networkKey: 'staff9@foothillsamishfurniture.com',
    daily: { key: 'staff9@foothillsamishfurniture.com', limit: 60 },
    estimatedCostUsd: 0.2,
  }, day1);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'daily_cap');
  assert.equal(blocked.status, 429);

  // Next day rollover prunes previous day's teamDaily keys
  const day2 = day1 + 24 * 60 * 60 * 1000;
  const nextDay = reserve(state, {
    clientId: 'team-app',
    source: 'team',
    kind: 'render',
    actor: 'staff0@foothillsamishfurniture.com',
    networkKey: 'staff0@foothillsamishfurniture.com',
    daily: { key: 'staff0@foothillsamishfurniture.com', limit: 60 },
    estimatedCostUsd: 0.2,
  }, day2);
  assert.equal(nextDay.ok, true);
  const oldKeys = Object.keys(state.teamDaily).filter((k) => !k.endsWith(`:${etParts(day2).dayKey}`));
  assert.deepEqual(oldKeys, []);
});

test('spend status returns 403 with no budget numbers for regular staff browsers', async () => {
  const limits = memoryLimits();
  limits.state.monthKey = etParts().monthKey;
  limits.state.monthSpentMicros = 12_400_000;
  const { status, payload } = await postTeam({}, baseEnv({ VISUALIZER_LIMITS: limits, VISUALIZER_TESTER_SECRET: 'admin-secret' }), { path: '/api/team/spend' });
  assert.equal(status, 403);
  assert.equal(payload.ok, false);
  assert.equal('spentUsd' in payload, false);
  assert.equal('budgetUsd' in payload, false);
  assert.equal('stopAtUsd' in payload, false);
});
