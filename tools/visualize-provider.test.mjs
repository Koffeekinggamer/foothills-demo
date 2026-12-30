import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_XAI_MODEL,
  buildEditPayload,
  editRoomImage,
  finishPrompt,
} from '../functions/_lib/visualize-provider.js';

const ROOM = 'data:image/jpeg;base64,room';
const TABLE = 'data:image/webp;base64,table';

test('the xAI payload puts the room in IMAGE_0 and the table in IMAGE_1', () => {
  const prompt = finishPrompt('Natural Walnut', 'Replace my current table, keep my chairs');
  assert.match(prompt, /<IMAGE_0>/);
  assert.match(prompt, /<IMAGE_1>/);
  assert.match(prompt, /Natural Walnut/);
  assert.match(prompt, /keep my chairs/);
  assert.equal(/[\u2013\u2014]/.test(prompt), false);
  const payload = buildEditPayload({
    model: DEFAULT_XAI_MODEL,
    prompt,
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
  });
  assert.equal(payload.model, 'grok-imagine-image-2.0');
  assert.equal(payload.response_format, 'b64_json');
  assert.equal(payload.resolution, '1k');
  assert.equal(payload.images.length, 2);
  assert.equal(payload.images[0].url, ROOM);
  assert.equal(payload.images[1].url, TABLE);
  assert.match(payload.prompt, /dining room shown in <IMAGE_0>/);
  assert.match(payload.prompt, /dining table from <IMAGE_1>/);
});

test('a missing XAI_API_KEY returns 503 and never calls the image API', async () => {
  let called = 0;
  const result = await editRoomImage({}, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async () => {
      called += 1;
      return new Response('{}', { status: 200 });
    },
  });
  assert.equal(called, 0);
  assert.equal(result.ok, false);
  assert.equal(result.status, 503);
  assert.equal(result.code, 'not_configured');
  assert.match(result.error, /not available yet/);
  assert.equal(/[\u2013\u2014]/.test(result.error), false);
});

test('editRoomImage posts the official multi image body and reads b64_json', async () => {
  let posted = null;
  const result = await editRoomImage({ XAI_API_KEY: 'test-xai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Brown Maple',
    fetchImpl: async (url, init) => {
      posted = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
      return new Response(JSON.stringify({ data: [{ b64_json: 'abc123' }] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.b64, 'abc123');
  assert.equal(posted.url, 'https://api.x.ai/v1/images/edits');
  assert.equal(posted.headers.Authorization, 'Bearer test-xai');
  assert.equal(posted.body.images[0].url, ROOM);
  assert.equal(posted.body.images[1].url, TABLE);
  assert.equal(posted.body.model, 'grok-imagine-image-2.0');
});

test('a provider timeout maps to a friendly 504', async () => {
  const result = await editRoomImage({ XAI_API_KEY: 'test-xai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    timeoutMs: 20,
    fetchImpl: (_url, init) => new Promise((_, reject) => {
      init.signal.addEventListener('abort', () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        reject(err);
      });
    }),
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 504);
  assert.equal(result.code, 'timeout');
});

test('upstream failure and an empty image payload map to a friendly 502', async () => {
  const fail = await editRoomImage({ XAI_API_KEY: 'test-xai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async () => new Response('nope', { status: 500 }),
  });
  assert.equal(fail.ok, false);
  assert.equal(fail.status, 502);

  const empty = await editRoomImage({ XAI_API_KEY: 'test-xai' }, {
    roomDataUrl: ROOM,
    tableDataUrl: TABLE,
    finishLabel: 'Cherry',
    fetchImpl: async () => new Response(JSON.stringify({ data: [{}] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  });
  assert.equal(empty.ok, false);
  assert.equal(empty.status, 502);
  assert.equal(empty.code, 'invalid_response');
});
