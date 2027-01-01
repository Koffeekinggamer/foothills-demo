import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVisualize } from '../functions/api/visualize.js';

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

async function postVisualize(fields, env, { ip = '203.0.113.9', siteverify, openaiError } = {}) {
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
    if (href.endsWith('/catalog/arts-crafts-pub-table.webp') || href.includes('/swatches/') || href.includes('/stains/')) {
      const accept = String(init?.headers?.Accept || init?.headers?.accept || '');
      assert.match(accept, /image\/webp/);
      assert.match(accept, /image\/jpeg/);
      assert.match(accept, /image\/png/);
      return new Response(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]), {
        status: 200,
        headers: { 'content-type': 'image/webp' },
      });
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
      },
      body: JSON.stringify(fields),
    });
    const response = await handleVisualize({ request, env });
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

test('KV allows 5 renders a day and returns 429 on the 6th', async () => {
  const kv = memoryKv();
  const env = { ...ENV, VISUALIZER_KV: kv };
  for (let i = 0; i < 5; i++) {
    const { status, payload } = await postVisualize(body(), env, { ip: '198.51.100.20' });
    assert.equal(status, 200, `render ${i + 1}`);
    assert.equal(payload.ok, true);
  }
  const sixth = await postVisualize(body(), env, { ip: '198.51.100.20' });
  assert.equal(sixth.status, 429);
  assert.equal(sixth.payload.ok, false);
  const keys = [...kv.store.keys()];
  assert.equal(keys.length, 1);
  assert.match(keys[0], /^vis:ip:198\.51\.100\.20:\d{4}-\d{2}-\d{2}$/);
});

test('an unbound VISUALIZER_KV skips the daily cap', async () => {
  for (let i = 0; i < 6; i++) {
    const { status } = await postVisualize(body(), ENV, { ip: '198.51.100.21' });
    assert.equal(status, 200, `unbound render ${i + 1}`);
  }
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
  assert.match(posted.prompt, /pub height/i);
});

test('a chosen stain reaches the render payload, prompt, and stain chip', async () => {
  const { status, payload, calls } = await postVisualize(body({ finish: 'cherry', stain: 'michaels' }), ENV);
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.finish, 'Cherry');
  assert.equal(payload.stain, 'michaels');
  const posted = calls.find((call) => call && call.model);
  assert.equal(posted.imageCount, 3);
  assert.match(posted.prompt, /Michaels/);
  assert.match(posted.prompt, /STAIN PRIORITY/);
  assert.match(posted.prompt, /Cherry/);
  assert.equal(calls.some((call) => String(call).includes('/stains/michaels.webp')), true);
  assert.equal(calls.some((call) => String(call).includes('/swatches/cherry.webp')), false);
});

test('an approximate poly stain sends its builder chip', async () => {
  const { status, payload, calls } = await postVisualize(body({ finish: 'brown-maple', stain: 'weatherwood' }), ENV);
  assert.equal(status, 200);
  assert.equal(payload.stain, 'weatherwood');
  const posted = calls.find((call) => call && call.model);
  assert.match(posted.prompt, /Weatherwood/);
  assert.match(posted.prompt, /approximate/i);
  assert.match(posted.prompt, /muted gray brown/i);
  assert.match(posted.prompt, /STAIN PRIORITY/);
  assert.equal(calls.some((call) => String(call).includes('/stains/weatherwood.webp')), true);
  assert.equal(calls.some((call) => String(call).includes('/swatches/brown-maple.webp')), false);
  const mahogany = await postVisualize(body({ finish: 'cherry', stain: 'antique-mahogany' }), ENV);
  assert.equal(mahogany.status, 200);
  assert.equal(mahogany.payload.stain, 'antique-mahogany');
  const mahoganyPosted = mahogany.calls.find((call) => call && call.model);
  assert.match(mahoganyPosted.prompt, /Antique Mahogany/);
  assert.match(mahoganyPosted.prompt, /#6a4a2c/);
  assert.equal(mahogany.calls.some((call) => String(call).includes('/stains/antique-mahogany.webp')), true);
});

test('walnut rejects a tinted stain and keeps Natural', async () => {
  const blocked = await postVisualize(body({ finish: 'natural-walnut', stain: 'michaels' }), ENV);
  assert.equal(blocked.status, 400);
  assert.match(blocked.payload.error, /stain/i);
  const natural = await postVisualize(body({ finish: 'natural-walnut', stain: 'natural' }), ENV);
  assert.equal(natural.status, 200);
  assert.equal(natural.payload.stain, 'natural');
  const rusticBlocked = await postVisualize(body({ finish: 'rustic-walnut', stain: 'michaels' }), ENV);
  assert.equal(rusticBlocked.status, 400);
  const rustic = await postVisualize(body({ finish: 'rustic-walnut', stain: 'natural' }), ENV);
  assert.equal(rustic.status, 200);
  assert.equal(rustic.payload.stain, 'natural');
});

test('xAI is used only when OpenAI is not configured', async () => {
  const { status, payload, calls } = await postVisualize(body(), { XAI_API_KEY: 'test-xai' });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(calls.includes('https://api.x.ai/v1/images/edits'), true);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});
