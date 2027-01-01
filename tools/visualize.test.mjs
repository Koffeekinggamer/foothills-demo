import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVisualize } from '../functions/api/visualize.js';
import { handleVisualizeLead } from '../functions/api/visualize-lead.js';
import { handleVisualizePhoto } from '../functions/api/visualize-photo.js';
import {
  cookieFrom,
  JPEG_B64,
  uniqueJpegB64,
  memoryKv,
  seedPreviewRecord,
  turnstileOk,
  visualizeHeaders,
  visualizerEnv,
} from './visualize-test-helpers.mjs';

const HANDLE = 'arts-crafts-pub-table';
const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';
const ROOM_REJECT = "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used.";

function body(extra = {}) {
  return {
    handle: HANDLE,
    finish: 'as-shown',
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
    note: 'Replace my current table, keep my chairs',
    'cf-turnstile-response': 'ok',
    ...extra,
  };
}

function chatCompletion(content) {
  return new Response(JSON.stringify({
    choices: [{ message: { role: 'assistant', content: typeof content === 'string' ? content : JSON.stringify(content) } }],
  }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

async function postVisualize(fields, env, {
  ip = '203.0.113.9',
  siteverify,
  openaiError,
  openaiTimeout,
  cookie,
  kv,
  classify,
  origin,
  host,
  tester,
  limits,
} = {}) {
  env = visualizerEnv({
    ...env,
    ...(kv === false ? { VISUALIZER_KV: false } : kv ? { VISUALIZER_KV: kv } : {}),
    ...(limits === false ? { VISUALIZER_LIMITS: false } : limits ? { VISUALIZER_LIMITS : limits } : {}),
  });
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    calls.push(href);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify(siteverify ?? turnstileOk('room_visualizer')), {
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
        n: form.get('n'),
      });
      assert.equal(form.get('output_format'), 'jpeg');
      assert.equal(form.get('n'), '1');
      assert.equal(form.getAll('image[]').length, keepShown ? 2 : 3);
      assert.match(prompt, /first image/i);
      assert.match(prompt, /second image/i);
      assert.match(prompt, /ONLY the dining table/i);
      assert.match(prompt, /open trestle/i);
      assert.match(prompt, /black metal\/steel panels/i);
      assert.match(prompt, /zero warping, bending, or sagging/i);
      assert.equal(/no solid infill panels/i.test(prompt), false);
      assert.equal(/Shopper note/.test(prompt), false);
      assert.equal(/keep my chairs/.test(prompt), false);
      if (openaiTimeout) {
        const err = new Error('aborted');
        err.name = 'AbortError';
        throw err;
      }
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
      assert.equal(payload.n, 1);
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
    const request = new Request(`https://${host || 'foothillsamishfurniture.com'}/api/visualize`, {
      method: 'POST',
      headers: visualizeHeaders({ ip, cookie, origin: origin || `https://${host || 'foothillsamishfurniture.com'}`, tester }),
      body: JSON.stringify(fields),
    });
    const response = await handleVisualize({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, calls, headers: response.headers, env };
  } finally {
    globalThis.fetch = original;
  }
}

async function postPhoto(fields, env, { classify, ip = '203.0.113.9', siteverify } = {}) {
  env = visualizerEnv(env);
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    calls.push(href);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify(siteverify ?? turnstileOk('room_visualizer_photo')), {
        status: 200,
        headers: { 'content-type': 'application/json' },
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
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/visualize-photo', {
      method: 'POST',
      headers: visualizeHeaders({ ip }),
      body: JSON.stringify({ 'cf-turnstile-response': 'ok', ...fields }),
    });
    const response = await handleVisualizePhoto({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, calls, env };
  } finally {
    globalThis.fetch = original;
  }
}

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
    'cf-turnstile-response': 'ok',
    ...extra,
  };
}

async function postLead(fields, env, { ip = '203.0.113.9' } = {}) {
  env = visualizerEnv({ ...LEAD_ENV, ...env });
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify(turnstileOk('room_visualizer_lead')), {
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
      headers: visualizeHeaders({ ip }),
      body: JSON.stringify(fields),
    });
    const response = await handleVisualizeLead({ request, env });
    const payload = await response.json();
    return { status: response.status, payload, headers: response.headers, env };
  } finally {
    globalThis.fetch = original;
  }
}

test('Turnstile is enforced when the secret is set', async () => {
  const missing = await postVisualize(body({ 'cf-turnstile-response': '' }), {});
  assert.equal(missing.status, 400);
  assert.equal(missing.payload.error, VERIFY_ERROR);
  assert.equal(missing.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const rejected = await postVisualize(body({ 'cf-turnstile-response': 'bad' }), {}, {
    siteverify: { success: false },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.error, VERIFY_ERROR);
});

test('a valid request returns a rendered JPEG', async () => {
  const { status, payload, calls } = await postVisualize(body({ 'cf-turnstile-response': 'ok' }), {});
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.handle, HANDLE);
  assert.equal(payload.mime, 'image/jpeg');
  assert.equal(payload.image, JPEG_B64);
  const posted = calls.find((call) => call && call.model);
  assert.equal(posted.model, 'gpt-image-2.6-sunburst');
  assert.equal(posted.quality, 'high');
  assert.equal(posted.inputFidelity, null);
  assert.equal(posted.n, '1');
});

test('a filled honeypot is rejected before the image API', async () => {
  const trapped = await postVisualize(body({ company_website: 'https://spam.example' }), {});
  assert.equal(trapped.status, 400);
  assert.equal(trapped.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('GIF photos, oversized photos, unknown handles, and free URLs are rejected', async () => {
  const gif = await postVisualize(body({
    image: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==',
    imageType: 'image/gif',
  }), {});
  assert.equal(gif.status, 400);

  const huge = Buffer.alloc(4 * 1024 * 1024 + 32, 1);
  huge[0] = 0xff; huge[1] = 0xd8; huge[2] = 0xff;
  const oversized = await postVisualize(body({
    image: `data:image/jpeg;base64,${huge.toString('base64')}`,
  }), {});
  assert.equal(oversized.status, 400);
  assert.match(oversized.payload.error, /4 MB/);

  const unknown = await postVisualize(body({ handle: 'brooklyn-deluxe-bed' }), {});
  assert.equal(unknown.status, 400);

  const ssrf = await postVisualize(body({ handle: 'https://evil.example/table.jpg' }), {});
  assert.equal(ssrf.status, 400);

  const finish = await postVisualize(body({ finish: 'pine' }), {});
  assert.equal(finish.status, 400);

  const unoffered = await postVisualize(body({ finish: 'spalted-maple' }), {});
  assert.equal(unoffered.status, 400);
  assert.match(unoffered.payload.error, /wood|species|finish/i);
  assert.equal(unoffered.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const unofferedPaint = await postVisualize(body({ finish: 'painted-two-tone' }), {});
  assert.equal(unofferedPaint.status, 400);
  assert.match(unofferedPaint.payload.error, /offered for that table/i);
  assert.equal(unofferedPaint.calls.includes('https://api.openai.com/v1/images/edits'), false);

  const note = await postVisualize(body({ note: 'x'.repeat(241) }), {});
  assert.equal(note.status, 400);
});

test('a visitor gets one free preview', async () => {
  const kv = memoryKv();
  const first = await postVisualize(body(), {}, { ip: '198.51.100.20', kv });
  assert.equal(first.status, 200);
  assert.equal(first.payload.ok, true);
  assert.equal(first.payload.remaining, 0);
  assert.equal(first.payload.needsLead, true);
});

test('a second preview is blocked before the lead form', async () => {
  const kv = memoryKv();
  const limits = visualizerEnv().VISUALIZER_LIMITS;
  const first = await postVisualize(body(), {}, { ip: '198.51.100.22', kv, limits });
  assert.equal(first.status, 200);
  const second = await postVisualize(body(), {}, { ip: '198.51.100.22', kv, limits });
  assert.equal(second.status, 429);
  assert.equal(second.payload.ok, false);
  assert.equal(second.payload.needsLead, true);
  assert.equal(second.payload.remaining, 0);
  assert.equal(second.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('clearing cookies does not reset the free preview', async () => {
  const kv = memoryKv();
  const limits = visualizerEnv().VISUALIZER_LIMITS;
  const first = await postVisualize(body(), {}, { ip: '198.51.100.23', kv, limits });
  assert.equal(first.status, 200);
  const again = await postVisualize(body(), {}, { ip: '198.51.100.23', cookie: '', kv, limits });
  assert.equal(again.status, 429);
  assert.equal(again.payload.needsLead, true);
});

test('an unbound VISUALIZER_KV fails closed and blocks renders', async () => {
  const blocked = await postVisualize(body(), {}, { ip: '198.51.100.21', kv: false });
  assert.equal(blocked.status, 503);
  assert.equal(blocked.payload.ok, false);
  assert.match(blocked.payload.error, /temporarily unavailable|try again|call/i);
  assert.equal(blocked.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('an upstream failure stays charged against the free preview', async () => {
  const kv = memoryKv();
  const limits = visualizerEnv().VISUALIZER_LIMITS;
  const openaiError = {
    status: 500,
    body: { error: { type: 'server_error', message: 'upstream failed' } },
  };
  const failed = await postVisualize(body(), {}, { ip: '198.51.100.24', openaiError, kv, limits });
  assert.equal(failed.status, 502);
  assert.equal(failed.payload.ok, false);
  const retry = await postVisualize(body(), {}, { ip: '198.51.100.24', kv, limits });
  assert.equal(retry.status, 429);
  assert.equal(retry.payload.needsLead, true);
});

test('a missing image API key returns 503 after validation', async () => {
  const { status, payload } = await postVisualize(body(), { OPENAI_API_KEY: '' });
  assert.equal(status, 503);
  assert.equal(payload.ok, false);
});

test('preview responses include safe OpenAI debug, and production does not', async () => {
  const openaiError = {
    status: 403,
    body: { error: { type: 'invalid_request_error', code: 'model_not_found', message: 'The model gpt-image-1 does not exist' } },
  };
  const preview = await postVisualize(body({ finish: 'as-shown' }), {
    PUBLIC_SITE_MODE: 'staging',
    VISUALIZER_TESTER_SECRET: 'tester-secret',
  }, { openaiError, tester: 'tester-secret', ip: '198.51.100.80' });
  assert.equal(preview.status, 502);
  assert.equal(preview.payload.code, 'model_access');
  assert.equal(preview.payload.debug.provider, 'openai');
  assert.equal(preview.payload.debug.upstreamStatus, 403);
  assert.equal(preview.payload.debug.upstreamCode, 'model_not_found');
  assert.equal(JSON.stringify(preview.payload).includes('test-openai'), false);

  const production = await postVisualize(body({ finish: 'as-shown' }), { PUBLIC_SITE_MODE: 'production' }, { openaiError, ip: '198.51.100.81' });
  assert.equal(production.status, 502);
  assert.equal(production.payload.debug, undefined);
  assert.equal(JSON.stringify(production.payload).includes('model_not_found'), false);
});

test('previewModel and previewQuality work only for authenticated testers', async () => {
  const preview = await postVisualize(body({
    previewModel: 'gpt-image-1.5',
    previewQuality: 'medium',
  }), {
    PUBLIC_SITE_MODE: 'staging',
    VISUALIZER_TESTER_SECRET: 'tester-secret',
  }, { tester: 'tester-secret', ip: '198.51.100.82' });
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
  }), {
    PUBLIC_SITE_MODE: 'staging',
    VISUALIZER_TESTER_SECRET: 'tester-secret',
  }, { tester: 'tester-secret', ip: '198.51.100.83' });
  assert.equal(rejected.status, 200);
  const rejectedPosted = rejected.calls.find((call) => call && call.model);
  assert.equal(rejectedPosted.model, 'gpt-image-2.6-sunburst');
  assert.equal(rejectedPosted.quality, 'high');

  const production = await postVisualize(body({
    previewModel: 'gpt-image-1.5',
    previewQuality: 'medium',
  }), { PUBLIC_SITE_MODE: 'production' }, { ip: '198.51.100.84' });
  assert.equal(production.status, 200);
  const productionPosted = production.calls.find((call) => call && call.model);
  assert.equal(productionPosted.model, 'gpt-image-2.6-sunburst');
  assert.equal(productionPosted.quality, 'high');
  assert.equal(productionPosted.inputFidelity, null);
  assert.equal(production.payload.debug, undefined);
});

test('a chosen species reaches the OpenAI prompt and a third swatch image', async () => {
  const { status, payload, calls } = await postVisualize(body({ finish: 'cherry' }), {}, { ip: '198.51.100.85' });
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

test('a chosen stain reaches the render payload, prompt, and stain chip', async () => {
  const { status, payload, calls } = await postVisualize(body({ finish: 'cherry', stain: 'michaels' }), {}, { ip: '198.51.100.90' });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.finish, 'Cherry');
  assert.equal(payload.stain, 'michaels');
  const posted = calls.find((call) => call && call.model);
  assert.equal(posted.imageCount, 3);
  assert.match(posted.prompt, /Michaels/);
  assert.match(posted.prompt, /STAIN PRIORITY/);
  assert.match(posted.prompt, /Cherry/);
  assert.match(posted.prompt, /Keep the exact table geometry, silhouette, base type, leg and pedestal count, and proportions/);
  assert.equal(calls.some((call) => String(call).includes('/stains/michaels.webp')), true);
  assert.equal(calls.some((call) => String(call).includes('/swatches/cherry.webp')), false);
});

test('an approximate poly stain sends its builder chip', async () => {
  const { status, payload, calls } = await postVisualize(body({ finish: 'brown-maple', stain: 'weatherwood' }), {}, { ip: '198.51.100.91' });
  assert.equal(status, 200);
  assert.equal(payload.stain, 'weatherwood');
  const posted = calls.find((call) => call && call.model);
  assert.match(posted.prompt, /Weatherwood/);
  assert.match(posted.prompt, /approximate/i);
  assert.match(posted.prompt, /muted gray brown/i);
  assert.match(posted.prompt, /STAIN PRIORITY/);
  assert.equal(calls.some((call) => String(call).includes('/stains/weatherwood.webp')), true);
  assert.equal(calls.some((call) => String(call).includes('/swatches/brown-maple.webp')), false);
  const mahogany = await postVisualize(body({ finish: 'cherry', stain: 'antique-mahogany' }), {}, { ip: '198.51.100.92' });
  assert.equal(mahogany.status, 200);
  assert.equal(mahogany.payload.stain, 'antique-mahogany');
  const mahoganyPosted = mahogany.calls.find((call) => call && call.model);
  assert.match(mahoganyPosted.prompt, /Antique Mahogany/);
  assert.match(mahoganyPosted.prompt, /#6a4a2c/);
  assert.equal(mahogany.calls.some((call) => String(call).includes('/stains/antique-mahogany.webp')), true);
});

test('walnut rejects a tinted stain and keeps Natural', async () => {
  const blocked = await postVisualize(body({ finish: 'natural-walnut', stain: 'michaels' }), {}, { ip: '198.51.100.93' });
  assert.equal(blocked.status, 400);
  assert.match(blocked.payload.error, /stain/i);
  const natural = await postVisualize(body({ finish: 'natural-walnut', stain: 'natural' }), {}, { ip: '198.51.100.93' });
  assert.equal(natural.status, 200);
  assert.equal(natural.payload.stain, 'natural');
  const rusticBlocked = await postVisualize(body({ finish: 'rustic-walnut', stain: 'michaels' }), {}, { ip: '198.51.100.94' });
  assert.equal(rusticBlocked.status, 400);
  const rustic = await postVisualize(body({ finish: 'rustic-walnut', stain: 'natural' }), {}, { ip: '198.51.100.94' });
  assert.equal(rustic.status, 200);
  assert.equal(rustic.payload.stain, 'natural');
});

test('a selfie is rejected before counting or the image model', async () => {
  const kv = memoryKv();
  const limits = visualizerEnv().VISUALIZER_LIMITS;
  const rejected = await postVisualize(body(), {}, {
    ip: '198.51.100.40',
    kv,
    limits,
    classify: { result: { is_room: false, person_dominant: true, reason: 'selfie closeup' } },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.ok, false);
  assert.equal(rejected.payload.error, ROOM_REJECT);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/images/edits'), false);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/chat/completions'), true);
  const classified = rejected.calls.find((call) => call && call.classifyModel);
  assert.equal(classified.classifyModel, 'gpt-6-luna');
  assert.equal(classified.detail, 'low');
  const cachedReject = await postVisualize(body(), {}, { ip: '198.51.100.40', kv, limits });
  assert.equal(cachedReject.status, 400);
  assert.equal(cachedReject.calls.includes('https://api.openai.com/v1/images/edits'), false);
  const retry = await postVisualize(body({
    image: `data:image/jpeg;base64,${uniqueJpegB64(40)}`,
  }), {}, { ip: '198.51.100.40', kv, limits });
  assert.equal(retry.status, 200);
});

test('a room photo is accepted and the free preview still counts', async () => {
  const accepted = await postVisualize(body(), {}, {
    ip: '198.51.100.41',
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.payload.ok, true);
  assert.equal(accepted.payload.needsLead, true);
  assert.equal(accepted.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('a room with a small background person is accepted', async () => {
  const accepted = await postVisualize(body(), {}, {
    ip: '198.51.100.42',
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room with a small person in the background' } },
  });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.payload.ok, true);
  assert.equal(accepted.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('a classifier error lets the render proceed', async () => {
  const passed = await postVisualize(body(), {}, {
    ip: '198.51.100.43',
    classify: { error: true, status: 503 },
  });
  assert.equal(passed.status, 200);
  assert.equal(passed.payload.ok, true);
  assert.equal(passed.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('upload-time selfie is rejected before the shopper continues', async () => {
  const rejected = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, {}, {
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
  const env = visualizerEnv();
  const uploaded = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, env, {
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(uploaded.status, 200);
  assert.equal(uploaded.payload.ok, true);
  assert.equal(typeof uploaded.payload.token, 'string');
  assert.equal(uploaded.calls.filter((call) => call === 'https://api.openai.com/v1/chat/completions').length, 1);

  const rendered = await postVisualize(body({ photoToken: uploaded.payload.token }), env, {
    ip: '198.51.100.50',
    classify: { result: { is_room: false, person_dominant: true, reason: 'should not run' } },
  });
  assert.equal(rendered.status, 200);
  assert.equal(rendered.payload.ok, true);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/chat/completions'), false);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('a missing photo token makes the render classify again', async () => {
  const rendered = await postVisualize(body(), {}, {
    ip: '198.51.100.51',
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(rendered.status, 200);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/chat/completions'), true);
  assert.equal(rendered.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('the photo token is signed with a purpose-specific key from VISUALIZER_TOKEN_SECRET', async () => {
  const env = visualizerEnv();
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
});

test('a missing VISUALIZER_TOKEN_SECRET fails closed and does not fall back to OPENAI_API_KEY', async () => {
  const uploaded = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, { VISUALIZER_TOKEN_SECRET: '' });
  assert.equal(uploaded.status, 503);
  assert.equal(uploaded.calls.includes('https://api.openai.com/v1/chat/completions'), false);
});

test('a tampered photo token is rechecked and a bad photo is still rejected', async () => {
  const env = visualizerEnv();
  const uploaded = await postPhoto({
    image: `data:image/jpeg;base64,${JPEG_B64}`,
    imageType: 'image/jpeg',
  }, env, {
    classify: { result: { is_room: true, person_dominant: false, reason: 'dining room, floor visible' } },
  });
  assert.equal(uploaded.status, 200);
  const tampered = `${uploaded.payload.token.slice(0, -2)}aa`;
  const rejected = await postVisualize(body({
    photoToken: tampered,
    image: `data:image/jpeg;base64,${uniqueJpegB64(52)}`,
  }), env, {
    ip: '198.51.100.52',
    classify: { result: { is_room: false, person_dominant: true, reason: 'selfie closeup' } },
  });
  assert.equal(rejected.status, 400);
  assert.equal(rejected.payload.error, ROOM_REJECT);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/chat/completions'), true);
  assert.equal(rejected.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('unparseable classifier JSON lets the render proceed', async () => {
  const passed = await postVisualize(body(), {}, {
    ip: '198.51.100.44',
    classify: { raw: 'not-json' },
  });
  assert.equal(passed.status, 200);
  assert.equal(passed.payload.ok, true);
  assert.equal(passed.calls.includes('https://api.openai.com/v1/images/edits'), true);
});

test('xAI is used only when OpenAI is not configured', async () => {
  const { status, payload, calls } = await postVisualize(body(), { OPENAI_API_KEY: '', XAI_API_KEY: 'test-xai' }, { ip: '198.51.100.86' });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(calls.includes('https://api.x.ai/v1/images/edits'), true);
  assert.equal(calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('a successful lead unlocks more previews', async () => {
  const kv = memoryKv();
  const limits = visualizerEnv().VISUALIZER_LIMITS;
  const ip = '198.51.100.30';
  const first = await postVisualize(body(), { ...LEAD_ENV }, { ip, kv, limits });
  assert.equal(first.status, 200);
  const blocked = await postVisualize(body(), { ...LEAD_ENV }, { ip, kv, limits });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.payload.needsLead, true);

  const lead = await postLead(leadBody({ 'cf-turnstile-response': 'ok' }), { VISUALIZER_KV: kv, VISUALIZER_LIMITS: limits }, { ip });
  assert.equal(lead.status, 200);
  assert.equal(lead.payload.ok, true);
  assert.equal(lead.payload.remaining, 5);
  assert.equal(lead.payload.needsLead, false);
  const setCookie = lead.headers.get('set-cookie') || '';
  assert.match(setCookie, /viz_unlock=[0-9a-f-]{36}\.[A-Za-z0-9_-]+/i);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /SameSite=Lax/i);
  const cookie = cookieFrom(lead.headers);
  assert.ok(cookie);

  const second = await postVisualize(body(), { ...LEAD_ENV }, { ip, cookie, kv, limits });
  assert.equal(second.status, 200);
  assert.equal(second.payload.ok, true);
  assert.equal(second.payload.remaining, 4);
  assert.equal(second.payload.needsLead, false);
});

test('unlocked visitors are capped at 6 previews', async () => {
  const kv = memoryKv();
  const limits = visualizerEnv().VISUALIZER_LIMITS;
  const ip = '198.51.100.31';
  const first = await postVisualize(body(), { ...LEAD_ENV }, { ip, kv, limits });
  assert.equal(first.status, 200);
  const lead = await postLead(leadBody(), { VISUALIZER_KV: kv, VISUALIZER_LIMITS: limits }, { ip });
  assert.equal(lead.status, 200);
  const cookie = cookieFrom(lead.headers);
  for (let i = 0; i < 5; i++) {
    const next = await postVisualize(body(), { ...LEAD_ENV }, { ip, cookie, kv, limits });
    assert.equal(next.status, 200, `unlocked render ${i + 2}`);
    assert.equal(next.payload.remaining, 4 - i);
  }
  const seventh = await postVisualize(body(), { ...LEAD_ENV }, { ip, cookie, kv, limits });
  assert.equal(seventh.status, 429);
  assert.equal(seventh.payload.ok, false);
  assert.equal(seventh.payload.needsLead, false);
  assert.equal(seventh.payload.remaining, 0);
  assert.match(seventh.payload.error, /preview limit/i);
  assert.equal(seventh.calls.includes('https://api.openai.com/v1/images/edits'), false);
});

test('the unlock cookie is signed with VISUALIZER_TOKEN_SECRET and rejects a missing secret', async () => {
  const dedicatedKv = memoryKv();
  const dedicatedLimits = visualizerEnv().VISUALIZER_LIMITS;
  const dedicatedIp = '198.51.100.71';
  assert.equal((await postVisualize(body(), { ...LEAD_ENV }, { ip: dedicatedIp, kv: dedicatedKv, limits: dedicatedLimits })).status, 200);
  const dedicatedLead = await postLead(leadBody(), { VISUALIZER_KV: dedicatedKv, VISUALIZER_LIMITS: dedicatedLimits }, { ip: dedicatedIp });
  assert.equal(dedicatedLead.status, 200);
  const dedicatedCookie = cookieFrom(dedicatedLead.headers);
  assert.match(dedicatedCookie, /^viz_unlock=[0-9a-f-]{36}\.[A-Za-z0-9_-]+$/i);
  const dedicatedNext = await postVisualize(body(), { ...LEAD_ENV }, { ip: dedicatedIp, cookie: dedicatedCookie, kv: dedicatedKv, limits: dedicatedLimits });
  assert.equal(dedicatedNext.status, 200);

  const missing = await postLead(leadBody(), { VISUALIZER_TOKEN_SECRET: '', VISUALIZER_KV: memoryKv() }, { ip: '198.51.100.72' });
  assert.equal(missing.status, 503);

  const unsigned = dedicatedCookie.replace(/\.[^.]+$/, '');
  const forged = await postVisualize(body(), { ...LEAD_ENV }, { ip: dedicatedIp, cookie: unsigned, kv: dedicatedKv, limits: dedicatedLimits });
  assert.equal(forged.status, 429);
});
