import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVisualize } from '../functions/api/visualize.js';
import { handleVisualizeLead } from '../functions/api/visualize-lead.js';
import { handleVisualizePhoto } from '../functions/api/visualize-photo.js';

const JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const HANDLE = 'arts-crafts-pub-table';
const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';

function memoryKv() {
  const store = new Map();
  return {
    store,
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async put(key, value) { store.set(key, String(value)); },
  };
}

function body(extra = {}) {
  return {
    handle: HANDLE,
    finish: 'as-shown',
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
    note: 'Replace my current table, keep my chairs',
    ...extra,
  };
}

function withKv(env, kv) {
  if (!env || env.VISUALIZER_KV || kv === false) return env;
  return { ...env, VISUALIZER_KV: kv || memoryKv() };
}

const ROOM_REJECT = "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used.";

function chatCompletion(content) {
  return new Response(JSON.stringify({
    choices: [{ message: { role: 'assistant', content: typeof content === 'string' ? content : JSON.stringify(content) } }],
  }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

async function postVisualize(fields, env, { ip = '203.0.113.9', siteverify, openaiError, cookie, kv, classify } = {}) {
  env = withKv(env, kv);
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    calls.push(href);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify(siteverify ?? { success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href.endsWith('/catalog/arts-crafts-pub-table.webp') || href.includes('/swatches/')) {
      const accept = String(init?.headers?.Accept || init?.headers?.accept || '');
      assert.match(accept, /image\/webp/);
      assert.match(accept, /image\/jpeg/);
      assert.match(accept, /image\/png/);
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
    }
    if (href === 'https://api.openai.com/v1/chat/completions') {
      const payload = JSON.parse(init.body);
      calls.push({
        classifyModel: payload.model,
        detail: payload.messages?.[0]?.content?.find?.((part) => part.type === 'image_url')?.image_url?.detail,
      });
      if (classify?.error) {
        return new Response(JSON.stringify({ error: { message: 'classifier down' } }), {
          status: classify.status || 500,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (classify?.raw) return chatCompletion(classify.raw);
      return chatCompletion(classify?.result ?? { is_room: true, person_dominant: false, reason: 'dining room with floor visible' });
    }
    if (href === 'https://api.openai.com/v1/images/edits') {
      const form = init.body;
      const prompt = form.get('prompt');
      const keepShown = /Keep the wood species, grain, and stain finish shown/.test(prompt);
      calls.push({
        model: form.get('model'),
        quality: form.get('quality'),
        inputFidelity: form.get('input_fidelity'),
        prompt,
        imageCount: form.getAll('image[]').length,
      });
      assert.equal(form.get('output_format'), 'jpeg');
      assert.equal(form.getAll('image[]').length, keepShown ? 2 : 3);
      assert.match(prompt, /first image/i);
      assert.match(prompt, /second image/i);
      assert.match(prompt, /ONLY the dining table/i);
      assert.match(prompt, /open trestle/i);
      assert.match(prompt, /black metal\/steel panels/i);
      assert.match(prompt, /zero warping, bending, or sagging/i);
      assert.equal(/no solid infill panels/i.test(prompt), false);
      if (openaiError) {
        return new Response(JSON.stringify(openaiError.body), {
          status: openaiError.status,
          headers: { 'content-type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ data: [{ b64_json: JPEG_B64 }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href === 'https://api.x.ai/v1/images/edits') {
      const payload = JSON.parse(init.body);
      const keepShown = /Keep the wood species, grain, and stain finish shown/.test(payload.prompt);
      assert.equal(payload.images.length, keepShown ? 2 : 3);
      assert.match(payload.images[0].url, /^data:image\/jpeg;base64,/);
      assert.match(payload.images[1].url, /^data:image\/webp;base64,/);
      assert.match(payload.prompt, /<IMAGE_0>/);
      assert.match(payload.prompt, /<IMAGE_1>/);
      return new Response(JSON.stringify({ data: [{ b64_json: JPEG_B64 }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/visualize', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        origin: 'https://foothillsamishfurniture.com',
        'cf-connecting-ip': ip,
        ...(cookie ? { cookie } : {}),
      },
      body: JSON.stringify(fields),
    });
    const response = await handleVisualize({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, calls, headers: response.headers };
  } finally {
    globalThis.fetch = original;
  }
}

async function postPhoto(fields, env, { classify } = {}) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    calls.push(href);
    if (href === 'https://api.openai.com/v1/chat/completions') {
      const payload = JSON.parse(init.body);
      calls.push({
        classifyModel: payload.model,
        detail: payload.messages?.[0]?.content?.find?.((part) => part.type === 'image_url')?.image_url?.detail,
      });
      if (classify?.error) {
        return new Response(JSON.stringify({ error: { message: 'classifier down' } }), {
          status: classify.status || 500,
          headers: { 'content-type': 'application/json' },
        });
      }
      if (classify?.raw) return chatCompletion(classify.raw);
      return chatCompletion(classify?.result ?? { is_room: true, person_dominant: false, reason: 'dining room with floor visible' });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/visualize-photo', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        origin: 'https://foothillsamishfurniture.com',
      },
      body: JSON.stringify(fields),
    });
    const response = await handleVisualizePhoto({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, calls };
  } finally {
    globalThis.fetch = original;
  }
}

const ENV = { OPENAI_API_KEY: 'test-openai' };

test('Turnstile is enforced when the secret is set', async () => {
  const missing = await postVisualize(body(), { ...ENV, TURNSTILE_SECRET_KEY: 'secret' });
  assert.equal(missing.status, 400);
  assert.equal(missing.payload.error, VERIFY_ERROR);
  assert.equal(missing.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const rejected = await postVisualize(body({ 'cf-turnstile-response': 'bad' }), {
    ...ENV,
    TURNSTILE_SECRET_KEY: 'secret',
  }, { siteverify: { success: false } });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.error, VERIFY_ERROR);
});

test('a valid request returns a rendered JPEG', async () => {
  const { status, payload, calls } = await postVisualize(body({ 'cf-turnstile-response': 'ok' }), {
    ...ENV,
    TURNSTILE_SECRET_KEY: 'secret',
  });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.handle, HANDLE);
  assert.equal(payload.mime, 'image/jpeg');
  assert.equal(payload.image, JPEG_B64);
  const posted = calls.find((call) => call && call.model);
  assert.equal(posted.model, 'gpt-image-2.6-sunburst');
  assert.equal(posted.quality, 'high');
  assert.equal(posted.inputFidelity, null);
});

test('a filled honeypot is rejected before the image API', async () => {
  const trapped = await postVisualize(body({ company_website: 'https://spam.example' }), ENV);
  assert.equal(trapped.status, 400);
  assert.equal(trapped.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('GIF photos, oversized photos, unknown handles, and free URLs are rejected', async () => {
  const gif = await postVisualize(body({
    image: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    imageType: 'image/gif',
  }), ENV);
  assert.equal(gif.status, 400);

  const huge = Buffer.alloc(4 * 1024 * 1024 + 32, 1);
  huge[0] = 0xff; huge[1] = 0xd8; huge[2] = 0xff;
  const oversized = await postVisualize(body({
    image: `data:image/jpeg;base64,${huge.toString('base64')}`,
  }), ENV);
  assert.equal(oversized.status, 400);
  assert.match(oversized.payload.error, /4 MB/);

  const unknown = await postVisualize(body({ handle: 'brooklyn-deluxe-bed' }), ENV);
  assert.equal(unknown.status, 400);

  const ssrf = await postVisualize(body({ handle: 'https://evil.example/table.jpg' }), ENV);
  assert.equal(ssrf.status, 400);

  const finish = await postVisualize(body({ finish: 'pine' }), ENV);
  assert.equal(finish.status, 400);

  const unoffered = await postVisualize(body({ finish: 'spalted-maple' }), ENV);
  assert.equal(unoffered.status, 400);
  assert.match(unoffered.payload.error, /wood|species|finish/i);
  assert.equal(unoffered.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const unofferedPaint = await postVisualize(body({ finish: 'painted-two-tone' }), ENV);
  assert.equal(unofferedPaint.status, 400);
  assert.match(unofferedPaint.payload.error, /offered for that table/i);
  assert.equal(unofferedPaint.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const note = await postVisualize(body({ note: 'x'.repeat(241) }), ENV);
  assert.equal(note.status, 400);
});

test('a visitor gets one free preview', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  const first = await postVisualize(body(), env, { ip: '198.51.100.20' });
  assert.equal(first.status, 200);
  assert.equal(first.payload.ok, true);
  assert.equal(first.payload.remaining, 0);
  assert.equal(first.payload.needsLead, true);
  const keys = [...kv.store.keys()];
  assert.equal(keys.length, 1);
  assert.match(keys[0], /^vis:ip:198\.51\.100\.20:\d{4}-\d{2}-\d{2}$/);
});

test('a second preview is blocked before the lead form', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  const first = await postVisualize(body(), env, { ip: '198.51.100.22' });
  assert.equal(first.status, 200);
  const second = await postVisualize(body(), env, { ip: '198.51.100.22' });
  assert.equal(second.status, 429);
  assert.equal(second.payload.ok, false);
  assert.equal(second.payload.needsLead, true);
  assert.equal(second.payload.remaining, 0);
  assert.equal(second.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('clearing cookies does not reset the free preview', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  const first = await postVisualize(body(), env, { ip: '198.51.100.23' });
  assert.equal(first.status, 200);
  const again = await postVisualize(body(), env, { ip: '198.51.100.23', cookie: '' });
  assert.equal(again.status, 429);
  assert.equal(again.payload.needsLead, true);
});

test('an unbound VISUALIZER_KV fails closed and blocks renders', async () => {
  const blocked = await postVisualize(body(), ENV, { ip: '198.51.100.21', kv: false });
  assert.equal(blocked.status, 503);
  assert.equal(blocked.payload.ok, false);
  assert.match(blocked.payload.error, /temporarily unavailable|try again|call/i);
  assert.equal(blocked.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('an upstream failure is not charged against the free preview', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  const openaiError = {
    status: 500,
    body: { error: { type: 'server_error', message: 'upstream failed' } },
  };
  const failed = await postVisualize(body(), env, { ip: '198.51.100.24', openaiError });
  assert.equal(failed.status, 502);
  assert.equal(failed.payload.ok, false);
  assert.equal(kv.store.size, 0);
  const retry = await postVisualize(body(), env, { ip: '198.51.100.24' });
  assert.equal(retry.status, 200);
  assert.equal(retry.payload.ok, true);
  assert.equal(retry.payload.needsLead, true);
});

test('a missing image API key returns 503 after validation', async () => {
  const { status, payload } = await postVisualize(body(), {});
  assert.equal(status, 503);
  assert.equal(payload.ok, false);
  assert.match(payload.error, /not available yet/);
});

test('preview responses include safe OpenAI debug, and production does not', async () => {
  const openaiError = {
    status: 403,
    body: { error: { type: 'invalid_request_error', code: 'model_not_found', message: 'The model gpt-image-1 does not exist' } },
  };
  const preview = await postVisualize(body({ finish: 'as-shown' }), { ...ENV, PUBLIC_SITE_MODE: 'staging' }, { openaiError });
  assert.equal(preview.status, 502);
  assert.equal(preview.payload.code, 'model_access');
  assert.equal(preview.payload.debug.provider, 'openai');
  assert.equal(preview.payload.debug.upstreamStatus, 403);
  assert.equal(preview.payload.debug.upstreamCode, 'model_not_found');
  assert.equal(JSON.stringify(preview.payload).includes('test-openai'), false);

  const production = await postVisualize(body({ finish: 'as-shown' }), { ...ENV, PUBLIC_SITE_MODE: 'production' }, { openaiError });
  assert.equal(production.status, 502);
  assert.equal(production.payload.debug, undefined);
  assert.equal(JSON.stringify(production.payload).includes('model_not_found'), false);
});

test('previewModel and previewQuality work off production and are ignored in production', async () => {
  const preview = await postVisualize(body({
    previewModel: 'gpt-image-1.5',
    previewQuality: 'medium',
  }), { ...ENV, PUBLIC_SITE_MODE: 'staging' });
  assert.equal(preview.status, 200);
  assert.equal(preview.payload.ok, true);
  const previewPosted = preview.calls.find((call) => call && call.model);
  assert.equal(previewPosted.model, 'gpt-image-1.5');
  assert.equal(previewPosted.quality, 'medium');
  assert.equal(previewPosted.inputFidelity, 'high');
  assert.equal(preview.payload.debug.model, 'gpt-image-1.5');
  assert.equal(preview.payload.debug.quality, 'medium');
  assert.equal(typeof preview.payload.debug.durationMs, 'number');
  assert.equal(preview.payload.debug.durationMs >= 0, true);

  const rejected = await postVisualize(body({
    previewModel: 'dall-e-2',
    previewQuality: 'low',
  }), { ...ENV, PUBLIC_SITE_MODE: 'staging' });
  assert.equal(rejected.status, 200);
  const rejectedPosted = rejected.calls.find((call) => call && call.model);
  assert.equal(rejectedPosted.model, 'gpt-image-2.6-sunburst');
  assert.equal(rejectedPosted.quality, 'high');

  const production = await postVisualize(body({
    previewModel: 'gpt-image-1.5',
    previewQuality: 'medium',
  }), { ...ENV, PUBLIC_SITE_MODE: 'production' });
  assert.equal(production.status, 200);
  const productionPosted = production.calls.find((call) => call && call.model);
  assert.equal(productionPosted.model, 'gpt-image-2.6-sunburst');
  assert.equal(productionPosted.quality, 'high');
  assert.equal(productionPosted.inputFidelity, null);
  assert.equal(production.payload.debug, undefined);
});

test('a chosen species reaches the OpenAI prompt and a third swatch image', async () => {
  const { status, payload, calls } = await postVisualize(body({ finish: 'cherry' }), ENV);
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.finish, 'Cherry');
  const posted = calls.find((call) => call && call.model);
  assert.equal(posted.imageCount, 3);
  assert.match(posted.prompt, /FINISH PRIORITY/);
  assert.match(posted.prompt, /Cherry/);
  assert.match(posted.prompt, /grain/i);
  assert.equal(calls.some((call) => String(call).includes('/swatches/cherry.webp')), true);
  assert.equal(posted.model, 'gpt-image-2.6-sunburst');
  assert.match(posted.prompt, /REPLACES the catalog photo(?:'s|’) stain entirely/i);
  assert.match(posted.prompt, /pixel-faithful/i);
  assert.match(posted.prompt, /Do not keep, add, or alter any people/i);
  assert.match(posted.prompt, /pub height/i);
});

test('a selfie is rejected before counting or the image model', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  const rejected = await postVisualize(body(), env, {
    ip: '198.51.100.40',
    classify: { result: { is_room: false, person_dominant: true, reason: 'selfie closeup' } },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.ok, false);
  assert.equal(rejected.payload.error, ROOM_REJECT);
  assert.equal(kv.store.size, 0);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/images/edits'), false);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/chat/completions'), true);
  const classified = rejected.calls.find((call) => call && call.classifyModel);
  assert.equal(classified.classifyModel, 'gpt-6-luna');
  assert.equal(classified.detail, 'low');
});

test('a room photo is accepted and the free preview still counts', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  const accepted = await postVisualize(body(), env, {
    ip: '198.51.100.41',
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.payload.ok, true);
  assert.equal(accepted.payload.needsLead, true);
  assert.equal(kv.store.size, 1);
  assert.equal(accepted.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('a room with a small background person is accepted', async () => {
  const accepted = await postVisualize(body(), ENV, {
    ip: '198.51.100.42',
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room with a small person in the background' } },
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.payload.ok, true);
  assert.equal(accepted.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('a classifier error lets the render proceed', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  const passed = await postVisualize(body(), env, {
    ip: '198.51.100.43',
    classify: { error: true, status: 503 },
  });
  assert.equal(passed.status, 200);
  assert.equal(passed.payload.ok, true);
  assert.equal(passed.calls.includes('https://api.openai.com/v1/images/edits'), true);
  assert.equal(kv.store.size, 1);
});

test('upload-time selfie is rejected before the shopper continues', async () => {
  const rejected = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, ENV, {
    classify: { result: { is_room: false, person_dominant: true, reason: 'selfie closeup' } },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.ok, false);
  assert.equal(rejected.payload.error, ROOM_REJECT);
  assert.equal(rejected.payload.token, undefined);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/chat/completions'), true);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('render uses the upload token and does not classify again', async () => {
  const uploaded = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, ENV, {
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(uploaded.status, 200);
  assert.equal(uploaded.payload.ok, true);
  assert.equal(typeof uploaded.payload.token, 'string');
  assert.equal(uploaded.calls.filter((call) => call === 'https://api.openai.com/v1/chat/completions').length, 1);

  const rendered = await postVisualize(body({ photoToken: uploaded.payload.token }), ENV, {
    ip: '198.51.100.50',
    classify: { result: { is_room: false, person_dominant: true, reason: 'should not run' } },
  });
  assert.equal(rendered.status, 200);
  assert.equal(rendered.payload.ok, true);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/chat/completions'), false);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('a missing photo token makes the render classify again', async () => {
  const rendered = await postVisualize(body(), ENV, {
    ip: '198.51.100.51',
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(rendered.status, 200);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/chat/completions'), true);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('the photo token is signed with VISUALIZER_TOKEN_SECRET when that secret is set', async () => {
  const env = { OPENAI_API_KEY: 'test-openai', VISUALIZER_TOKEN_SECRET: 'token-secret' };
  const uploaded = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, env, {
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(uploaded.status, 200);
  const reused = await postVisualize(body({ photoToken: uploaded.payload.token }), env, {
    ip: '198.51.100.61',
    classify: { result: { is_room: false, person_dominant: true, reason: 'should not run' } },
  });
  assert.equal(reused.status, 200);
  assert.equal(reused.calls.includes('https://api.openai.com/v1/chat/completions'), false);

  const fallbackOnly = await postVisualize(body({ photoToken: uploaded.payload.token }), ENV, {
    ip: '198.51.100.62',
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(fallbackOnly.status, 200);
  assert.equal(fallbackOnly.calls.includes('https://api.openai.com/v1/chat/completions'), true);
});

test('the photo token falls back to OPENAI_API_KEY when VISUALIZER_TOKEN_SECRET is missing', async () => {
  const uploaded = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, ENV, {
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(uploaded.status, 200);
  const reused = await postVisualize(body({ photoToken: uploaded.payload.token }), ENV, {
    ip: '198.51.100.63',
    classify: { result: { is_room: false, person_dominant: true, reason: 'should not run' } },
  });
  assert.equal(reused.status, 200);
  assert.equal(reused.calls.includes('https://api.openai.com/v1/chat/completions'), false);
});

test('a tampered photo token is rechecked and a bad photo is still rejected', async () => {
  const uploaded = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, ENV, {
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(uploaded.status, 200);
  const tampered = `${uploaded.payload.token.slice(0, -2)}aa`;
  const kv = memoryKv();
  const rejected = await postVisualize(body({ photoToken: tampered }), { ...ENV, VISUALIZER_KV: kv }, {
    ip: '198.51.100.52',
    classify: { result: { is_room: false, person_dominant: true, reason: 'selfie closeup' } },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.error, ROOM_REJECT);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/chat/completions'), true);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/images/edits'), false);
  assert.equal(kv.store.size, 0);
});

test('unparseable classifier JSON lets the render proceed', async () => {
  const passed = await postVisualize(body(), ENV, {
    ip: '198.51.100.44',
    classify: { raw: 'not-json' },
  });
  assert.equal(passed.status, 200);
  assert.equal(passed.payload.ok, true);
  assert.equal(passed.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('xAI is used only when OpenAI is not configured', async () => {
  const { status, payload, calls } = await postVisualize(body(), { XAI_API_KEY: 'test-xai' });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(calls.includes('https://api.x.ai/v1/images/edits'), true);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

const LEAD_ENV = {
  RESEND_API_KEY: 'test-key',
  LEAD_FROM_EMAIL: 'leads@foothillsamishfurniture.com',
  LEAD_TO_EMAIL: 'travis@foothillsamish.com',
};

function leadBody(extra = {}) {
  return {
    name: 'Pat',
    email: 'pat@example.com',
    phone: '(864) 555-0100',
    handle: HANDLE,
    finish: 'as-shown',
    note: 'Replace my current table, keep my chairs',
    roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
    previewImage: `data:image/jpeg;base64,${JPEG_B64}`,
    ...extra,
  };
}

async function postLead(fields, env, { ip = '203.0.113.9' } = {}) {
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href === 'https://api.resend.com/emails') {
      return new Response('{"id":"email_test"}', {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/visualize-lead', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        origin: 'https://foothillsamishfurniture.com',
        'cf-connecting-ip': ip,
      },
      body: JSON.stringify(fields),
    });
    const response = await handleVisualizeLead({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, headers: response.headers };
  } finally {
    globalThis.fetch = original;
  }
}

function unlockCookie(headers) {
  const raw = headers.get('set-cookie') || '';
  const match = raw.match(/viz_unlock=([^;]+)/);
  return match ? `viz_unlock=${match[1]}` : '';
}

test('a successful lead unlocks more previews', async () => {
  const kv = memoryKv();
  const env = { ...ENV, ...LEAD_ENV, VISUALIZER_KV: kv };
  const ip = '198.51.100.30';
  const first = await postVisualize(body(), env, { ip });
  assert.equal(first.status, 200);
  const blocked = await postVisualize(body(), env, { ip });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.payload.needsLead, true);

  const lead = await postLead(leadBody({ 'cf-turnstile-response': 'ok' }), env, { ip });
  assert.equal(lead.status, 200);
  assert.equal(lead.payload.ok, true);
  assert.equal(lead.payload.remaining, 5);
  assert.equal(lead.payload.needsLead, false);
  const setCookie = lead.headers.get('set-cookie') || '';
  assert.match(setCookie, /viz_unlock=[0-9a-f-]{36}\.[A-Za-z0-9_-]+/i);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /SameSite=Lax/i);
  const cookie = unlockCookie(lead.headers);
  assert.ok(cookie);

  const second = await postVisualize(body(), env, { ip, cookie });
  assert.equal(second.status, 200);
  assert.equal(second.payload.ok, true);
  assert.equal(second.payload.remaining, 4);
  assert.equal(second.payload.needsLead, false);
});

test('unlocked visitors are capped at 6 previews', async () => {
  const kv = memoryKv();
  const env = { ...ENV, ...LEAD_ENV, VISUALIZER_KV: kv };
  const ip = '198.51.100.31';
  const first = await postVisualize(body(), env, { ip });
  assert.equal(first.status, 200);
  const lead = await postLead(leadBody(), env, { ip });
  assert.equal(lead.status, 200);
  const cookie = unlockCookie(lead.headers);
  for (let i = 0; i < 5; i++) {
    const next = await postVisualize(body(), env, { ip, cookie });
    assert.equal(next.status, 200, `unlocked render ${i + 2}`);
    assert.equal(next.payload.remaining, 4 - i);
  }
  const seventh = await postVisualize(body(), env, { ip, cookie });
  assert.equal(seventh.status, 429);
  assert.equal(seventh.payload.ok, false);
  assert.equal(seventh.payload.needsLead, false);
  assert.equal(seventh.payload.remaining, 0);
  assert.match(seventh.payload.error, /preview limit/i);
  assert.equal(seventh.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('the unlock cookie is signed with VISUALIZER_TOKEN_SECRET and falls back to OPENAI_API_KEY', async () => {
  const dedicatedKv = memoryKv();
  const dedicated = { ...ENV, ...LEAD_ENV, VISUALIZER_KV: dedicatedKv, VISUALIZER_TOKEN_SECRET: 'token-secret' };
  const dedicatedIp = '198.51.100.71';
  assert.equal((await postVisualize(body(), dedicated, { ip: dedicatedIp })).status, 200);
  const dedicatedLead = await postLead(leadBody(), dedicated, { ip: dedicatedIp });
  assert.equal(dedicatedLead.status, 200);
  const dedicatedCookie = unlockCookie(dedicatedLead.headers);
  assert.match(dedicatedCookie, /^viz_unlock=[0-9a-f-]{36}\.[A-Za-z0-9_-]+$/i);
  const dedicatedNext = await postVisualize(body(), dedicated, { ip: dedicatedIp, cookie: dedicatedCookie });
  assert.equal(dedicatedNext.status, 200);

  const fallbackKv = memoryKv();
  const fallback = { ...ENV, ...LEAD_ENV, VISUALIZER_KV: fallbackKv };
  const fallbackIp = '198.51.100.72';
  assert.equal((await postVisualize(body(), fallback, { ip: fallbackIp })).status, 200);
  const fallbackLead = await postLead(leadBody(), fallback, { ip: fallbackIp });
  const fallbackCookie = unlockCookie(fallbackLead.headers);
  const fallbackNext = await postVisualize(body(), fallback, { ip: fallbackIp, cookie: fallbackCookie });
  assert.equal(fallbackNext.status, 200);

  const crossed = await postVisualize(body(), { ...fallback, VISUALIZER_TOKEN_SECRET: 'token-secret' }, {
    ip: fallbackIp,
    cookie: fallbackCookie,
  });
  assert.equal(crossed.status, 429);

  const unsigned = dedicatedCookie.replace(/\.[^.]+$/, '');
  const forged = await postVisualize(body(), dedicated, { ip: dedicatedIp, cookie: unsigned });
  assert.equal(forged.status, 429);
});
