import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVisualize } from '../functions/api/visualize.js';
import { handleVisualizeLead } from '../functions/api/visualize-lead.js';
import { handleVisualizeReset } from '../functions/api/visualize-reset.js';
import { previewRecordKey } from '../functions/_lib/visualize-gate.js';
import { signUnlockId } from '../functions/_lib/visualize-sign.js';
import { visitorNetwork } from '../functions/_lib/visualize-ip.js';
import {
  JPEG_B64,
  memoryKv,
  seedPreviewRecord,
  turnstileOk,
  visualizeHeaders,
  visualizerEnv,
} from './visualize-test-helpers.mjs';

const HANDLE = 'arts-crafts-pub-table';
const SECRET = 'tester-secret';

function previewEnv(extra = {}) {
  const kv = extra.VISUALIZER_KV || memoryKv();
  if (typeof kv.delete !== 'function') kv.delete = async (key) => { kv.store.delete(key); };
  return visualizerEnv({
    VISUALIZER_KV: kv,
    VISUALIZER_TESTER_SECRET: SECRET,
    PUBLIC_SITE_MODE: 'preview',
    CF_PAGES_BRANCH: 'cursor/visualizer-render-gate-2920',
    RESEND_API_KEY: 'test-key',
    LEAD_FROM_EMAIL: 'leads@foothillsamishfurniture.com',
    ...extra,
    VISUALIZER_KV: kv,
  });
}

async function postReset(env, { secret, ip = '203.0.113.44', cookie = '' } = {}) {
  const headers = visualizeHeaders({ ip, cookie, tester: secret });
  const request = new Request('https://foothillsamishfurniture.com/api/visualize-reset', {
    method: 'POST',
    headers,
  });
  const response = await handleVisualizeReset({ request, env });
  return { status: response.status, payload: await response.json(), headers: response.headers };
}

test('visualize reset is 404 on production', async () => {
  const production = await postReset(previewEnv({
    PUBLIC_SITE_MODE: 'production',
    CF_PAGES_BRANCH: 'main',
  }), { secret: SECRET });
  assert.equal(production.status, 404);

  const main = await postReset(previewEnv({
    PUBLIC_SITE_MODE: 'staging',
    CF_PAGES_BRANCH: 'main',
  }), { secret: SECRET });
  assert.equal(main.status, 404);
});

test('visualize reset is 401 without the tester secret', async () => {
  const missing = await postReset(previewEnv());
  assert.equal(missing.status, 401);
  const wrong = await postReset(previewEnv(), { secret: 'nope' });
  assert.equal(wrong.status, 401);
});

test('visualize reset clears the caller preview counters and unlock cookie', async () => {
  const kv = memoryKv();
  kv.delete = async (key) => { kv.store.delete(key); };
  const env = previewEnv({ VISUALIZER_KV: kv });
  const ip = '203.0.113.44';
  const network = await visitorNetwork(env, new Request('https://foothillsamishfurniture.com/api/visualize-reset', {
    headers: { 'cf-connecting-ip': ip },
  }));
  await kv.put(previewRecordKey(network.networkKey), JSON.stringify({ at: Date.now() }));
  const id = '11111111-1111-4111-8111-111111111111';
  await kv.put(`vis:unlock:${id}`, JSON.stringify({ used: 1 }));
  const signed = await signUnlockId(env, id);
  const reset = await postReset(env, { secret: SECRET, ip, cookie: `viz_unlock=${signed}` });
  assert.equal(reset.status, 200);
  assert.equal(reset.payload.ok, true);
  assert.equal(kv.store.has(previewRecordKey(network.networkKey)), false);
  assert.equal(kv.store.has(`vis:unlock:${id}`), false);
  assert.match(reset.headers.get('set-cookie') || '', /viz_unlock=;/);
  assert.match(reset.headers.get('set-cookie') || '', /Max-Age=0/);
});

test('a returning visitor can unlock and then render the pending preview', async () => {
  const kv = memoryKv();
  const env = previewEnv({ VISUALIZER_KV: kv, PUBLIC_SITE_MODE: 'preview' });
  const ip = '203.0.113.55';
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href.includes('/catalog/') || href.includes('/swatches/')) {
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
    }
    if (href.includes('/chat/completions')) {
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ is_room: true, person_dominant: false, reason: 'dining room with floor visible' }) } }],
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (href.includes('/images/edits')) {
      return new Response(JSON.stringify({ data: [{ b64_json: JPEG_B64 }] }), { status: 200 });
    }
    if (href.includes('turnstile')) {
      const action = href.includes('lead') ? 'room_visualizer_lead' : 'room_visualizer';
      return new Response(JSON.stringify(turnstileOk(globalThis.__vizTurnstileAction || action)), { status: 200 });
    }
    if (href.includes('resend.com')) {
      return new Response('{"id":"email_test"}', { status: 200 });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    globalThis.__vizTurnstileAction = 'room_visualizer';
    const first = await handleVisualize({
      request: new Request('https://foothillsamishfurniture.com/api/visualize', {
        method: 'POST',
        headers: visualizeHeaders({ ip, tester: SECRET }),
        body: JSON.stringify({
          handle: HANDLE,
          finish: 'as-shown',
          image: `data:image/jpeg;base64,${JPEG_B64}`,
          imageType: 'image/jpeg',
          'cf-turnstile-response': 'ok',
        }),
      }),
      env,
    });
    assert.equal(first.status, 200);

    const blocked = await handleVisualize({
      request: new Request('https://foothillsamishfurniture.com/api/visualize', {
        method: 'POST',
        headers: visualizeHeaders({ ip, tester: SECRET }),
        body: JSON.stringify({
          handle: HANDLE,
          finish: 'cherry',
          image: `data:image/jpeg;base64,${JPEG_B64}`,
          imageType: 'image/jpeg',
          'cf-turnstile-response': 'ok',
        }),
      }),
      env,
    });
    assert.equal(blocked.status, 429);

    await seedPreviewRecord(env, ip);
    globalThis.__vizTurnstileAction = 'room_visualizer_lead';
    const lead = await handleVisualizeLead({
      request: new Request('https://foothillsamishfurniture.com/api/visualize-lead', {
        method: 'POST',
        headers: visualizeHeaders({ ip }),
        body: JSON.stringify({
          name: 'Pat',
          email: 'pat@example.com',
          handle: HANDLE,
          finish: 'cherry',
          roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
          'cf-turnstile-response': 'ok',
        }),
      }),
      env,
    });
    assert.equal(lead.status, 200);
    const cookie = (lead.headers.get('set-cookie') || '').match(/viz_unlock=([^;]+)/);
    assert.ok(cookie);

    globalThis.__vizTurnstileAction = 'room_visualizer';
    const again = await handleVisualize({
      request: new Request('https://foothillsamishfurniture.com/api/visualize', {
        method: 'POST',
        headers: visualizeHeaders({ ip, cookie: `viz_unlock=${cookie[1]}`, tester: SECRET }),
        body: JSON.stringify({
          handle: HANDLE,
          finish: 'cherry',
          image: `data:image/jpeg;base64,${JPEG_B64}`,
          imageType: 'image/jpeg',
          'cf-turnstile-response': 'ok',
        }),
      }),
      env,
    });
    const payload = await again.json();
    assert.equal(again.status, 200);
    assert.equal(payload.ok, true);
  } finally {
    globalThis.fetch = original;
  }
});

test('preview reset clears the caller durable object counters', async () => {
  const kv = memoryKv();
  kv.delete = async (key) => { kv.store.delete(key); };
  const env = previewEnv({ VISUALIZER_KV: kv });
  const ip = '203.0.113.66';
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href.includes('/catalog/') || href.includes('/swatches/')) {
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
    }
    if (href.includes('/chat/completions')) {
      return new Response(JSON.stringify({
        choices: [{ message: { content: JSON.stringify({ is_room: true, person_dominant: false, reason: 'dining room with floor visible' }) } }],
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (href.includes('/images/edits')) {
      return new Response(JSON.stringify({ data: [{ b64_json: JPEG_B64 }] }), { status: 200 });
    }
    if (href.includes('turnstile')) {
      return new Response(JSON.stringify(turnstileOk('room_visualizer')), { status: 200 });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const first = await handleVisualize({
      request: new Request('https://foothillsamishfurniture.com/api/visualize', {
        method: 'POST',
        headers: visualizeHeaders({ ip, tester: SECRET }),
        body: JSON.stringify({
          handle: HANDLE,
          finish: 'as-shown',
          image: `data:image/jpeg;base64,${JPEG_B64}`,
          imageType: 'image/jpeg',
          'cf-turnstile-response': 'ok',
        }),
      }),
      env,
    });
    assert.equal(first.status, 200);
    const blocked = await handleVisualize({
      request: new Request('https://foothillsamishfurniture.com/api/visualize', {
        method: 'POST',
        headers: visualizeHeaders({ ip, tester: SECRET }),
        body: JSON.stringify({
          handle: HANDLE,
          finish: 'cherry',
          image: `data:image/jpeg;base64,${JPEG_B64}`,
          imageType: 'image/jpeg',
          'cf-turnstile-response': 'ok',
        }),
      }),
      env,
    });
    assert.equal(blocked.status, 429);
    const reset = await postReset(env, { secret: SECRET, ip });
    assert.equal(reset.status, 200);
    const again = await handleVisualize({
      request: new Request('https://foothillsamishfurniture.com/api/visualize', {
        method: 'POST',
        headers: visualizeHeaders({ ip, tester: SECRET }),
        body: JSON.stringify({
          handle: HANDLE,
          finish: 'cherry',
          image: `data:image/jpeg;base64,${JPEG_B64}`,
          imageType: 'image/jpeg',
          'cf-turnstile-response': 'ok',
        }),
      }),
      env,
    });
    assert.equal(again.status, 200);
  } finally {
    globalThis.fetch = original;
  }
});
