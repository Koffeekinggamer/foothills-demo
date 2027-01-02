import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVisualize } from '../functions/api/visualize.js';
import { handleVisualizeLead } from '../functions/api/visualize-lead.js';
import { handleVisualizePhoto } from '../functions/api/visualize-photo.js';
import { memoryLimits } from '../functions/_lib/visualize-memory-limits.js';
import { etParts, MONTHLY_HARD_STOP_MICROS, LEDGER_OBJECT_NAME } from '../workers/visualizer-limits/src/ledger.js';
import {
  JPEG_B64,
  memoryKv,
  seedPreviewRecord,
  turnstileOk,
  visualizeHeaders,
  visualizerEnv,
} from './visualize-test-helpers.mjs';

const HANDLE = 'arts-crafts-pub-table';

function renderBody(extra = {}) {
  return {
    handle: HANDLE,
    finish: 'as-shown',
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
    'cf-turnstile-response': 'ok',
    photoToken: extra.photoToken || 'skip',
    ...extra,
  };
}

function chatOk() {
  return new Response(JSON.stringify({
    choices: [{ message: { content: JSON.stringify({ is_room: true, person_dominant: false, reason: 'room' }) } }],
  }), { status: 200, headers: { 'content-type': 'application/json' } });
}

async function withMocks(fn, { openaiTimeout = false, openaiStatus, openaiInvalid = false, classify = true } = {}) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    calls.push(href);
    if (href.includes('turnstile')) {
      return new Response(JSON.stringify({
        success: true,
        hostname: 'foothillsamishfurniture.com',
        action: globalThis.__vizTurnstileAction || 'room_visualizer',
      }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href.includes('/catalog/') || href.includes('/swatches/')) {
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
    }
    if (href.includes('/chat/completions')) {
      if (!classify) throw new Error('classify should be cached or skipped');
      return chatOk();
    }
    if (href.includes('/images/edits')) {
      if (openaiTimeout) {
        const err = new Error('aborted');
        err.name = 'AbortError';
        throw err;
      }
      if (openaiStatus) {
        return new Response(JSON.stringify({ error: { code: 'insufficient_quota', message: 'quota' } }), {
          status: openaiStatus,
          headers: { 'content-type': 'application/json' },
        });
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
    if (href.includes('resend.com')) {
      return new Response('{"id":"email_test"}', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}

async function post(handler, path, fields, env, opts = {}) {
  globalThis.__vizTurnstileAction = path.includes('lead')
    ? 'room_visualizer_lead'
    : path.includes('photo')
      ? 'room_visualizer_photo'
      : 'room_visualizer';
  const request = new Request(`https://${opts.host || 'foothillsamishfurniture.com'}${path}`, {
    method: 'POST',
    headers: visualizeHeaders({
      ip: opts.ip || '203.0.113.9',
      cookie: opts.cookie,
      origin: opts.origin !== undefined ? opts.origin : `https://${opts.host || 'foothillsamishfurniture.com'}`,
      tester: opts.tester,
      contentType: opts.contentType,
    }),
    body: opts.rawBody ?? JSON.stringify(fields),
  });
  const response = await handler({ request, env });
  return { status: response.status, payload: await response.json(), headers: response.headers };
}

test('missing config stops paid calls', async () => {
  await withMocks(async (calls) => {
    const missingLimits = visualizerEnv({ VISUALIZER_LIMITS: false });
    const a = await post(handleVisualize, '/api/visualize', renderBody(), missingLimits);
    assert.equal(a.status, 503);
    const missingTurnstile = visualizerEnv({ TURNSTILE_SECRET_KEY: '' });
    const b = await post(handleVisualize, '/api/visualize', renderBody(), missingTurnstile);
    assert.equal(b.status, 503);
    const missingSecret = visualizerEnv({ VISUALIZER_TOKEN_SECRET: '' });
    const c = await post(handleVisualizePhoto, '/api/visualize-photo', {
      image: `data:image/jpeg;base64,${JPEG_B64}`,
      'cf-turnstile-response': 'ok',
    }, missingSecret);
    assert.equal(c.status, 503);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
    assert.equal(calls.includes('https://api.openai.com/v1/chat/completions'), false);
  });
});

test('the global daily cap stops further renders', async () => {
  const limits = memoryLimits();
  const env = visualizerEnv({ VISUALIZER_LIMITS: limits });
  const windows = etParts();
  limits.state.dayKey = windows.dayKey;
  limits.state.hourKey = windows.hourKey;
  limits.state.monthKey = windows.monthKey;
  limits.state.clients['public-site'] = {
    dayKey: windows.dayKey,
    hourKey: windows.hourKey,
    rendersDay: 75,
    rendersHour: 0,
    classifyDay: 0,
    leadsDay: 0,
    concurrent: 0,
    visitors: {},
    prefixes: {},
  };
  await withMocks(async (calls) => {
    const blocked = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.10' });
    assert.equal(blocked.status, 429);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  });
});

test('simultaneous requests cannot exceed the concurrent cap', async () => {
  const limits = memoryLimits();
  const env = visualizerEnv({ VISUALIZER_LIMITS: limits });
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (target) => {
    const href = String(target);
    calls.push(href);
    if (href.includes('turnstile')) {
      return new Response(JSON.stringify(turnstileOk('room_visualizer')), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (href.includes('/catalog/') || href.includes('/swatches/')) {
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200, headers: { 'content-type': 'image/webp' },
      });
    }
    if (href.includes('/chat/completions')) return chatOk();
    if (href.includes('/images/edits')) {
      await gate;
      return new Response(JSON.stringify({ data: [{ b64_json: JPEG_B64 }] }), {
        status: 200, headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const pending = [1, 2, 3, 4].map((n) => post(handleVisualize, '/api/visualize', renderBody(), env, { ip: `198.51.100.${n}` }));
    await new Promise((resolve) => setTimeout(resolve, 50));
    release();
    const results = await Promise.all(pending);
    const ok = results.filter((row) => row.status === 200);
    const blocked = results.filter((row) => row.status === 429 || row.status === 409);
    assert.equal(ok.length, 3);
    assert.equal(blocked.length, 1);
    assert.equal(calls.filter((href) => href.includes('/images/edits')).length, 3);
  } finally {
    globalThis.fetch = original;
  }
});

test('timeouts stay counted', async () => {
  const env = visualizerEnv();
  await withMocks(async () => {
    const timed = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.40' });
    assert.equal(timed.status, 504);
  }, { openaiTimeout: true });
  await withMocks(async (calls) => {
    const retry = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.40' });
    assert.equal(retry.status, 429);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  });
});

test('a timeout commits the reservation as spent', async () => {
  const limits = memoryLimits();
  const env = visualizerEnv({ VISUALIZER_LIMITS: limits });
  await withMocks(async () => {
    const timed = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.41' });
    assert.equal(timed.status, 504);
  }, { openaiTimeout: true });
  const render = Object.values(limits.state.reservations).find((row) => row.kind === 'render');
  assert.equal(render.status, 'committed');
  assert.equal(render.costMicros, 200_000);
  assert.equal(limits.state.monthReservedMicros, 0);
  assert.ok(limits.state.monthSpentMicros >= 200_000);
});

test('an invalid image payload commits the reservation as spent', async () => {
  const limits = memoryLimits();
  const env = visualizerEnv({ VISUALIZER_LIMITS: limits });
  await withMocks(async () => {
    const invalid = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.42' });
    assert.equal(invalid.status, 502);
    assert.equal(invalid.payload.code, 'invalid_response');
  }, { openaiInvalid: true });
  const render = Object.values(limits.state.reservations).find((row) => row.kind === 'render');
  assert.equal(render.status, 'committed');
  assert.equal(render.costMicros, 200_000);
  assert.equal(limits.state.monthReservedMicros, 0);
  assert.ok(limits.state.monthSpentMicros >= 200_000);
});

test('photo and lead endpoints enforce their own limits', async () => {
  const limits = memoryLimits();
  const kv = memoryKv();
  const env = visualizerEnv({
    VISUALIZER_LIMITS: limits,
    VISUALIZER_KV: kv,
    RESEND_API_KEY: 'k',
    LEAD_FROM_EMAIL: 'leads@example.com',
  });
  await withMocks(async () => {
    const jpegBytes = Buffer.from(JPEG_B64, 'base64');
    for (let i = 0; i < 10; i++) {
      const unique = Buffer.concat([jpegBytes, Buffer.from([0xff, 0xfe, 0x00, 0x04, i, 0])]);
      const photo = await post(handleVisualizePhoto, '/api/visualize-photo', {
        image: `data:image/jpeg;base64,${unique.toString('base64')}`,
        imageType: 'image/jpeg',
        'cf-turnstile-response': 'ok',
      }, env, { ip: '198.51.100.50' });
      assert.equal(photo.status, 200, `photo ${i + 1}`);
    }
    const eleventhBytes = Buffer.concat([jpegBytes, Buffer.from([0xff, 0xfe, 0x00, 0x04, 99, 0])]);
    const eleventh = await post(handleVisualizePhoto, '/api/visualize-photo', {
      image: `data:image/jpeg;base64,${eleventhBytes.toString('base64')}`,
      imageType: 'image/jpeg',
      'cf-turnstile-response': 'ok',
    }, env, { ip: '198.51.100.50' });
    assert.equal(eleventh.status, 429);
  });

  await seedPreviewRecord(env, '198.51.100.51');
  const leadFields = {
    name: 'Pat',
    email: 'pat@example.com',
    handle: HANDLE,
    finish: 'as-shown',
    roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
    previewImage: `data:image/jpeg;base64,${JPEG_B64}`,
    'cf-turnstile-response': 'ok',
  };
  await withMocks(async () => {
    for (let i = 0; i < 3; i++) {
      const lead = await post(handleVisualizeLead, '/api/visualize-lead', {
        ...leadFields,
        email: `pat${i}@example.com`,
      }, env, { ip: '198.51.100.51' });
      assert.equal(lead.status, 200, `lead ${i + 1}`);
    }
    const fourth = await post(handleVisualizeLead, '/api/visualize-lead', {
      ...leadFields,
      email: 'pat-extra@example.com',
    }, env, { ip: '198.51.100.51' });
    assert.equal(fourth.status, 429);
  });
});

test('monthly hard stop at 480 dollars blocks paid calls', async () => {
  const limits = memoryLimits();
  const monthWindows = etParts();
  limits.state.monthKey = monthWindows.monthKey;
  limits.state.dayKey = monthWindows.dayKey;
  limits.state.hourKey = monthWindows.hourKey;
  limits.state.monthSpentMicros = MONTHLY_HARD_STOP_MICROS;
  const env = visualizerEnv({ VISUALIZER_LIMITS: limits });
  await withMocks(async (calls) => {
    const blocked = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.60' });
    assert.equal(blocked.status, 429);
    assert.match(blocked.payload.error, /this month|call/i);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  });
});

test('IPv6 visitors aggregate on /64 and a looser /48 cap', async () => {
  const limits = memoryLimits();
  const env = visualizerEnv({ VISUALIZER_LIMITS: limits });
  await withMocks(async () => {
    const first = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '2001:db8:abcd:0012::1' });
    assert.equal(first.status, 200);
    const same64 = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '2001:db8:abcd:0012::99' });
    assert.equal(same64.status, 429);
    assert.equal(same64.payload.needsLead, true);
  });

  const prefixLimits = memoryLimits();
  const prefixWindows = etParts();
  prefixLimits.state.dayKey = prefixWindows.dayKey;
  prefixLimits.state.hourKey = prefixWindows.hourKey;
  prefixLimits.state.monthKey = prefixWindows.monthKey;
  prefixLimits.state.clients['public-site'] = {
    dayKey: prefixWindows.dayKey,
    hourKey: prefixWindows.hourKey,
    rendersDay: 0,
    rendersHour: 0,
    classifyDay: 0,
    leadsDay: 0,
    concurrent: 0,
    visitors: {},
    prefixes: {},
  };
  const prefixEnv = visualizerEnv({ VISUALIZER_LIMITS: prefixLimits });
  const { hmacNetworkKey } = await import('../functions/_lib/visualize-ip.js');
  const prefixKey = await hmacNetworkKey(prefixEnv, '2001:0db8:abcd::/48', 'prefix-key');
  prefixLimits.state.clients['public-site'].prefixes[prefixKey] = { dayKey: prefixWindows.dayKey, renders: 24, classify: 0 };
  await withMocks(async (calls) => {
    const blocked = await post(handleVisualize, '/api/visualize', renderBody(), prefixEnv, { ip: '2001:db8:abcd:00ff::1' });
    assert.equal(blocked.status, 429);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  });
});

test('preview without tester secret makes no paid call', async () => {
  const env = visualizerEnv({ PUBLIC_SITE_MODE: 'staging', VISUALIZER_TESTER_SECRET: 'tester-secret' });
  await withMocks(async (calls) => {
    const blocked = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.70' });
    assert.equal(blocked.status, 503);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
    const pages = await post(handleVisualize, '/api/visualize', renderBody(), visualizerEnv(), {
      ip: '198.51.100.71',
      host: 'foothills-site.pages.dev',
    });
    assert.equal(pages.status, 503);
  });
});

test('kill switch and circuit breaker stop paid calls', async () => {
  await withMocks(async (calls) => {
    const killed = await post(handleVisualize, '/api/visualize', renderBody(), visualizerEnv({ VISUALIZER_DISABLED: '1' }), { ip: '198.51.100.72' });
    assert.equal(killed.status, 503);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  });

  const env = visualizerEnv();
  await withMocks(async () => {
    const quota = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.73' });
    assert.equal(quota.status, 502);
  }, { openaiStatus: 429 });
  await withMocks(async (calls) => {
    const blocked = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.74' });
    assert.equal(blocked.status, 503);
    assert.equal(blocked.payload.code, 'quota_paused');
    assert.equal(blocked.payload.reason, 'quota');
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  });

  const limits = env.VISUALIZER_LIMITS;
  const stub = limits.get(limits.idFromName('visualizer-spend'));
  const team = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      source: 'team',
      actor: 'lexi@foothillsamishfurniture.com',
      monthKey: etParts().monthKey,
      daily: { key: 'lexi@foothillsamishfurniture.com', limit: 60 },
    }),
  });
  const teamBody = await team.json();
  assert.equal(team.status, 503);
  assert.equal(teamBody.ok, false);
  assert.equal(teamBody.code, 'quota_paused');
  assert.equal(teamBody.reason, 'quota');
});

test('team daily counters ignore a client dayKey and use the Durable Object New York day', async () => {
  const limits = memoryLimits();
  const stub = limits.get(limits.idFromName('visualizer-spend'));
  const monthKey = etParts().monthKey;
  const first = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      source: 'team',
      actor: 'lexi@foothillsamishfurniture.com',
      monthKey,
      daily: { key: 'lexi@foothillsamishfurniture.com', dayKey: '1999-01-01', limit: 1 },
    }),
  });
  const firstBody = await first.json();
  assert.equal(firstBody.ok, true);
  assert.equal(firstBody.dailyCount, 1);
  await stub.fetch('https://visualizer-limits/commit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reservationId: firstBody.reservationId }),
  });

  const blocked = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      source: 'team',
      actor: 'lexi@foothillsamishfurniture.com',
      monthKey,
      daily: { key: 'lexi@foothillsamishfurniture.com', limit: 1 },
    }),
  });
  const blockedBody = await blocked.json();
  assert.equal(blockedBody.ok, false);
  assert.equal(blockedBody.code, 'daily_limit');
  assert.equal(blockedBody.dailyCount, 1);
  assert.equal(blockedBody.dailyLimit, 1);
});

test('a #64 payload with no clientId, kind, or source reserves as team-app render', async () => {
  const limits = memoryLimits();
  const stub = limits.get(limits.idFromName('visualizer-spend'));
  const reserved = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      actor: 'lexi@foothillsamishfurniture.com',
      monthKey: etParts().monthKey,
      daily: { key: 'lexi@foothillsamishfurniture.com', dayKey: '1999-01-01', limit: 60 },
    }),
  });
  const hold = await reserved.json();
  assert.equal(hold.ok, true);
  assert.equal(hold.dailyCount, 1);
  const row = limits.state.reservations[hold.reservationId];
  assert.equal(row.clientId, 'team-app');
  assert.equal(row.kind, 'render');
  assert.equal(limits.state.clients['public-site'], undefined);
  assert.equal(limits.state.clients['team-app'].rendersDay, 1);
});

test('team daily limit allows 60 renders and denies the 61st', async () => {
  const limits = memoryLimits();
  const stub = limits.get(limits.idFromName('visualizer-spend'));
  const monthKey = etParts().monthKey;
  const payload = {
    estimatedCostUsd: 0.2,
    actor: 'lexi@foothillsamishfurniture.com',
    monthKey,
    daily: { key: 'lexi@foothillsamishfurniture.com', limit: 100 },
  };
  let lastHold;
  for (let i = 1; i <= 60; i += 1) {
    const reserved = await stub.fetch('https://visualizer-limits/reserve', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    lastHold = await reserved.json();
    assert.equal(lastHold.ok, true, `team reserve ${i}`);
    assert.equal(lastHold.dailyCount, i);
    if (i < 60) {
      await stub.fetch('https://visualizer-limits/commit', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ reservationId: lastHold.reservationId }),
      });
    }
  }

  const blocked = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const blockedBody = await blocked.json();
  assert.equal(blockedBody.ok, false);
  assert.equal(blockedBody.code, 'daily_limit');
  assert.equal(blockedBody.dailyCount, 60);
  assert.equal(blockedBody.dailyLimit, 60);

  const committed = await stub.fetch('https://visualizer-limits/commit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reservationId: lastHold.reservationId }),
  });
  const commitBody = await committed.json();
  assert.equal(commitBody.ok, true);
  assert.equal(commitBody.dailyCount, 60);

  const released = await stub.fetch('https://visualizer-limits/release', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reservationId: lastHold.reservationId }),
  });
  const releaseBody = await released.json();
  assert.equal(releaseBody.ok, true);
  assert.equal(releaseBody.already, 'committed');
  assert.equal(releaseBody.dailyCount, 60);
});

test('the Durable Object serves /status with the shared ledger fields', async () => {
  const limits = memoryLimits();
  const stub = limits.get(limits.idFromName('visualizer-spend'));
  const reserved = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      source: 'public',
      actor: '203.0.113.9',
      monthKey: etParts().monthKey,
    }),
  });
  const hold = await reserved.json();
  await stub.fetch('https://visualizer-limits/commit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reservationId: hold.reservationId }),
  });
  const status = await stub.fetch('https://visualizer-limits/status', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  const body = await status.json();
  assert.equal(status.status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.spentUsd, 0.2);
  assert.equal(body.budgetUsd, 500);
  assert.equal(body.stopAtUsd, 480);
  assert.equal(body.monthKey, etParts().monthKey);
});

test('missing VISUALIZER_TOKEN_SECRET returns 503 on every endpoint even when OPENAI_API_KEY is set', async () => {
  const { handleVisualizeReset } = await import('../functions/api/visualize-reset.js');
  const { visualizerRootSecret, visualizerPurposeSecret } = await import('../functions/_lib/visualize-sign.js');
  const env = visualizerEnv({
    VISUALIZER_TOKEN_SECRET: '',
    OPENAI_API_KEY: 'test-openai',
    VISUALIZER_TESTER_SECRET: 'tester-secret',
    PUBLIC_SITE_MODE: 'preview',
    CF_PAGES_BRANCH: 'cursor/visualizer-abuse-hardening-87d5',
    RESEND_API_KEY: 'k',
    LEAD_FROM_EMAIL: 'leads@example.com',
  });
  assert.equal(visualizerRootSecret(env), '');
  assert.equal(await visualizerPurposeSecret(env, 'photo-token'), '');
  assert.equal(await visualizerPurposeSecret(env, 'unlock-cookie'), '');
  assert.equal(await visualizerPurposeSecret(env, 'network-key'), '');
  assert.equal(await visualizerPurposeSecret(env, 'preview-record'), '');
  assert.equal(await visualizerPurposeSecret(env, 'preview-receipt'), '');

  await withMocks(async (calls) => {
    const render = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.80', tester: 'tester-secret' });
    assert.equal(render.status, 503);
    const photo = await post(handleVisualizePhoto, '/api/visualize-photo', {
      image: `data:image/jpeg;base64,${JPEG_B64}`,
      imageType: 'image/jpeg',
      'cf-turnstile-response': 'ok',
    }, env, { ip: '198.51.100.81', tester: 'tester-secret' });
    assert.equal(photo.status, 503);
    const lead = await post(handleVisualizeLead, '/api/visualize-lead', {
      name: 'Pat',
      email: 'pat@example.com',
      handle: HANDLE,
      finish: 'as-shown',
      'cf-turnstile-response': 'ok',
    }, env, { ip: '198.51.100.82' });
    assert.equal(lead.status, 503);
    const reset = await post(handleVisualizeReset, '/api/visualize-reset', {}, env, {
      ip: '198.51.100.83',
      tester: 'tester-secret',
    });
    assert.equal(reset.status, 503);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
    assert.equal(calls.includes('https://api.openai.com/v1/chat/completions'), false);
  });
});

test('ledger contract matches the team app reserve commit release and status shapes', async () => {
  const limits = memoryLimits();
  assert.equal(LEDGER_OBJECT_NAME, 'visualizer-spend');
  const stub = limits.get(limits.idFromName('visualizer-spend'));
  const monthKey = etParts().monthKey;
  const reserved = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      source: 'public',
      actor: '203.0.113.9',
      monthKey,
    }),
  });
  const hold = await reserved.json();
  assert.equal(hold.ok, true);
  assert.equal(typeof hold.reservationId, 'string');
  assert.equal(hold.spentUsd, 0.2);
  assert.equal(hold.budgetUsd, 500);
  assert.equal(hold.stopAtUsd, 480);

  const team = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      source: 'team',
      actor: 'lexi@foothillsamishfurniture.com',
      monthKey,
      daily: { key: 'lexi@foothillsamishfurniture.com', limit: 60 },
    }),
  });
  const teamHold = await team.json();
  assert.equal(teamHold.ok, true);
  assert.equal(teamHold.dailyCount, 1);

  const committed = await stub.fetch('https://visualizer-limits/commit', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reservationId: hold.reservationId }),
  });
  const commitBody = await committed.json();
  assert.equal(commitBody.ok, true);
  assert.equal(commitBody.spentUsd, 0.4);

  const released = await stub.fetch('https://visualizer-limits/release', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ reservationId: teamHold.reservationId }),
  });
  const releaseBody = await released.json();
  assert.equal(releaseBody.ok, true);
  assert.equal(releaseBody.spentUsd, 0.2);
  assert.equal(releaseBody.dailyCount, 0);

  const status = await stub.fetch('https://visualizer-limits/status', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({}),
  });
  const statusBody = await status.json();
  assert.equal(statusBody.ok, true);
  assert.equal(statusBody.spentUsd, 0.2);
  assert.equal(statusBody.budgetUsd, 500);
  assert.equal(statusBody.stopAtUsd, 480);
  assert.equal(statusBody.monthKey, monthKey);

  limits.state.monthSpentMicros = 480_000_000;
  limits.state.monthReservedMicros = 0;
  const blocked = await stub.fetch('https://visualizer-limits/reserve', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      estimatedCostUsd: 0.2,
      source: 'team',
      actor: 'lexi@foothillsamishfurniture.com',
      monthKey,
      daily: { key: 'lexi@foothillsamishfurniture.com', limit: 60 },
    }),
  });
  const budget = await blocked.json();
  assert.equal(budget.ok, false);
  assert.equal(budget.code, 'budget');
  assert.equal(budget.budgetUsd, 500);
  assert.equal(budget.stopAtUsd, 480);
});

test('lead requires a first preview and missing origin is rejected', async () => {
  const env = visualizerEnv({
    RESEND_API_KEY: 'k',
    LEAD_FROM_EMAIL: 'leads@example.com',
  });
  await withMocks(async (calls) => {
    const lead = await post(handleVisualizeLead, '/api/visualize-lead', {
      name: 'Pat',
      email: 'pat@example.com',
      handle: HANDLE,
      finish: 'as-shown',
      roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
      previewImage: `data:image/jpeg;base64,${JPEG_B64}`,
      'cf-turnstile-response': 'ok',
    }, env, { ip: '198.51.100.75' });
    assert.equal(lead.status, 403);
    const noOrigin = await post(handleVisualize, '/api/visualize', renderBody(), env, { ip: '198.51.100.76', origin: '' });
    assert.equal(noOrigin.status, 403);
    assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
  });
});
