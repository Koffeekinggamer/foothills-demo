import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVisualize } from '../functions/api/visualize.js';
import { handleVisualizeLead } from '../functions/api/visualize-lead.js';
import { handleVisualizeReset } from '../functions/api/visualize-reset.js';
import { signUnlockId } from '../functions/_lib/visualize-sign.js';

const JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const HANDLE = 'arts-crafts-pub-table';
const SECRET = 'tester-secret';

function memoryKv() {
  const store = new Map();
  return {
    store,
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async put(key, value) { store.set(key, String(value)); },
    async delete(key) { store.delete(key); },
  };
}

function previewEnv(kv, extra = {}) {
  return {
    VISUALIZER_KV: kv,
    OPENAI_API_KEY: 'test-openai',
    VISUALIZER_TESTER_SECRET: SECRET,
    PUBLIC_SITE_MODE: 'preview',
    CF_PAGES_BRANCH: 'cursor/visualizer-render-gate-2920',
    RESEND_API_KEY: 'test-key',
    LEAD_FROM_EMAIL: 'leads@foothillsamishfurniture.com',
    ...extra,
  };
}

async function postReset(env, { secret, ip = '203.0.113.44', cookie = '' } = {}) {
  const headers = {
    accept: 'application/json',
    origin: 'https://preview.example',
    'cf-connecting-ip': ip,
  };
  if (secret) headers['x-visualizer-tester-secret'] = secret;
  if (cookie) headers.cookie = cookie;
  const request = new Request('https://preview.example/api/visualize-reset', {
    method: 'POST',
    headers,
  });
  const response = await handleVisualizeReset({ request, env });
  return { status: response.status, payload: await response.json(), headers: response.headers };
}

test('visualize reset is 404 on production', async () => {
  const production = await postReset(previewEnv(memoryKv(), {
    PUBLIC_SITE_MODE: 'production',
    CF_PAGES_BRANCH: 'main',
  }), { secret: SECRET });
  assert.equal(production.status, 404);

  const main = await postReset(previewEnv(memoryKv(), {
    PUBLIC_SITE_MODE: 'staging',
    CF_PAGES_BRANCH: 'main',
  }), { secret: SECRET });
  assert.equal(main.status, 404);
});

test('visualize reset is 401 without the tester secret', async () => {
  const missing = await postReset(previewEnv(memoryKv()));
  assert.equal(missing.status, 401);
  const wrong = await postReset(previewEnv(memoryKv()), { secret: 'nope' });
  assert.equal(wrong.status, 401);
});

test('visualize reset clears the caller preview counters and unlock cookie', async () => {
  const kv = memoryKv();
  const env = previewEnv(kv);
  const ip = '203.0.113.44';
  await kv.put(`vis:ip:${ip}:${new Date().toISOString().slice(0, 10)}`, '1');
  const id = '11111111-1111-4111-8111-111111111111';
  await kv.put(`vis:unlock:${id}`, JSON.stringify({ used: 1 }));
  const signed = await signUnlockId(env, id);
  const reset = await postReset(env, { secret: SECRET, ip, cookie: `viz_unlock=${signed}` });
  assert.equal(reset.status, 200);
  assert.equal(reset.payload.ok, true);
  assert.equal([...kv.store.keys()].some((key) => key.startsWith('vis:ip:')), false);
  assert.equal(kv.store.has(`vis:unlock:${id}`), false);
  assert.match(reset.headers.get('set-cookie') || '', /viz_unlock=;/);
  assert.match(reset.headers.get('set-cookie') || '', /Max-Age=0/);
});

test('a returning visitor can unlock and then render the pending preview', async () => {
  const kv = memoryKv();
  const env = previewEnv(kv, { PUBLIC_SITE_MODE: 'preview' });
  const ip = '203.0.113.55';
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
      return new Response(JSON.stringify({ success: true }), { status: 200 });
    }
    if (href.includes('resend.com')) {
      return new Response('{"id":"email_test"}', { status: 200 });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const first = await handleVisualize({
      request: new Request('https://preview.example/api/visualize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://preview.example', 'cf-connecting-ip': ip },
        body: JSON.stringify({ handle: HANDLE, finish: 'as-shown', image: `data:image/jpeg;base64,${JPEG_B64}`, imageType: 'image/jpeg' }),
      }),
      env,
    });
    assert.equal(first.status, 200);

    const blocked = await handleVisualize({
      request: new Request('https://preview.example/api/visualize', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://preview.example', 'cf-connecting-ip': ip },
        body: JSON.stringify({ handle: HANDLE, finish: 'cherry', image: `data:image/jpeg;base64,${JPEG_B64}`, imageType: 'image/jpeg' }),
      }),
      env,
    });
    assert.equal(blocked.status, 429);

    const lead = await handleVisualizeLead({
      request: new Request('https://preview.example/api/visualize-lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://preview.example', 'cf-connecting-ip': ip },
        body: JSON.stringify({
          name: 'Pat',
          email: 'pat@example.com',
          handle: HANDLE,
          finish: 'cherry',
          roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
        }),
      }),
      env,
    });
    assert.equal(lead.status, 200);
    const cookie = (lead.headers.get('set-cookie') || '').match(/viz_unlock=([^;]+)/);
    assert.ok(cookie);

    const again = await handleVisualize({
      request: new Request('https://preview.example/api/visualize', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://preview.example',
          'cf-connecting-ip': ip,
          cookie: `viz_unlock=${cookie[1]}`,
        },
        body: JSON.stringify({ handle: HANDLE, finish: 'cherry', image: `data:image/jpeg;base64,${JPEG_B64}`, imageType: 'image/jpeg' }),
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
