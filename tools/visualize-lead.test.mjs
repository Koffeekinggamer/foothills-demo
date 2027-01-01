import assert from 'node:assert/strict';
import test from 'node:test';
import { handleVisualizeLead } from '../functions/api/visualize-lead.js';
import { subscribeOmnisend } from '../functions/_lib/deliver.js';

const JPEG_B64 = '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
const HANDLE = 'arts-crafts-pub-table';

const ENV = {
  RESEND_API_KEY: 'test-key',
  LEAD_FROM_EMAIL: 'leads@foothillsamishfurniture.com',
  LEAD_TO_EMAIL: 'travis@foothillsamish.com',
  OMNISEND_API_KEY: 'omni-key',
  OPENAI_API_KEY: 'test-openai',
};

function leadBody(extra = {}) {
  return {
    name: 'Pat',
    email: 'pat@example.com',
    phone: '(864) 555-0100',
    handle: HANDLE,
    finish: 'cherry',
    note: 'Replace my current table, keep my chairs',
    roomImage: `data:image/jpeg;base64,${JPEG_B64}`,
    previewImage: `data:image/jpeg;base64,${JPEG_B64}`,
    ...extra,
  };
}

function memoryKv() {
  const store = new Map();
  return {
    store,
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async put(key, value) { store.set(key, String(value)); },
  };
}

function cookieFrom(headers) {
  const raw = headers.get('set-cookie') || '';
  const match = raw.match(/viz_unlock=([^;]+)/);
  return match ? `viz_unlock=${match[1]}` : '';
}

async function postLead(fields, env, { shopperStatus = 200, ip = '203.0.113.9' } = {}) {
  const emails = [];
  const omnisend = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href === 'https://api.resend.com/emails') {
      const payload = JSON.parse(init.body);
      emails.push(payload);
      const toShopper = Array.isArray(payload.to) && payload.to[0] === 'pat@example.com';
      const status = toShopper ? shopperStatus : 200;
      return new Response(status === 200 ? '{"id":"email_test"}' : '{"message":"blocked"}', {
        status,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href === 'https://api.omnisend.com/v3/contacts') {
      omnisend.push(JSON.parse(init.body));
      return new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } });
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
    return { status: response.status, payload, emails, omnisend, headers: response.headers };
  } finally {
    globalThis.fetch = original;
  }
}

test('the store email includes contact details and both photo attachments', async () => {
  const { status, payload, emails, omnisend } = await postLead(leadBody(), ENV);
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.emailedShopper, true);
  const store = emails.find((row) => row.to[0] === 'travis@foothillsamish.com');
  assert.ok(store);
  assert.match(store.subject, /Room preview/);
  assert.match(store.text, /Pat/);
  assert.match(store.text, /pat@example.com/);
  assert.match(store.text, /Amish Arts and Crafts Pub Table/);
  assert.match(store.text, /https:\/\/foothillsamishfurniture.com\/products\/arts-crafts-pub-table/);
  assert.match(store.text, /Cherry/);
  assert.match(store.text, /keep my chairs/);
  assert.equal(store.attachments.length, 2);
  assert.equal(store.attachments[0].filename, 'room-photo.jpg');
  assert.equal(store.attachments[1].filename, 'foothills-room-preview.jpg');
  assert.equal(store.attachments[0].content, JPEG_B64);
  assert.equal(omnisend.length, 0);
  const shopper = emails.find((row) => row.to[0] === 'pat@example.com');
  assert.ok(shopper);
  assert.equal(shopper.attachments[0].filename, 'foothills-room-preview.jpg');
});

test('Omnisend opt in adds the room-visualizer tag and opt out skips signup', async () => {
  const opted = await postLead(leadBody({ omnisend: true }), ENV);
  assert.equal(opted.status, 200);
  assert.equal(opted.omnisend.length, 1);
  assert.deepEqual(opted.omnisend[0].tags, ['website-signup', 'room-visualizer']);

  const skipped = await postLead(leadBody({ omnisend: false }), ENV);
  assert.equal(skipped.omnisend.length, 0);
});

test('a blocked shopper copy still returns ok with emailedShopper false', async () => {
  const { status, payload, emails } = await postLead(leadBody(), ENV, { shopperStatus: 403 });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.emailedShopper, false);
  assert.equal(emails.some((row) => row.to[0] === 'travis@foothillsamish.com'), true);
});

test('the lead form rejects a species that table is not offered in', async () => {
  const { status, payload, emails } = await postLead(leadBody({ finish: 'spalted-maple' }), ENV);
  assert.equal(status, 400);
  assert.match(payload.error, /offered for that table/i);
  assert.equal(emails.length, 0);
});

test('Turnstile is enforced on the lead form when the secret is set', async () => {
  const missing = await postLead(leadBody(), { ...ENV, TURNSTILE_SECRET_KEY: 'secret' });
  assert.equal(missing.status, 400);
  assert.equal(missing.emails.length, 0);

  const ok = await postLead(leadBody({ 'cf-turnstile-response': 'ok' }), { ...ENV, TURNSTILE_SECRET_KEY: 'secret' });
  assert.equal(ok.status, 200);
  assert.equal(ok.payload.ok, true);
});

test('honeypot submissions look successful and send nothing', async () => {
  const { status, payload, emails } = await postLead(leadBody({ company_website: 'https://spam.example' }), ENV);
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(emails.length, 0);
});

test('a lead without a preview image still unlocks more previews', async () => {
  const kv = memoryKv();
  const fields = leadBody();
  delete fields.previewImage;
  const { status, payload, headers, emails } = await postLead(fields, { ...ENV, VISUALIZER_KV: kv });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.needsLead, false);
  assert.match(headers.get('set-cookie') || '', /viz_unlock=/);
  assert.equal(emails.length, 1);
  assert.match(emails[0].text, /Photos attached: room-photo\.jpg/);
  assert.equal((emails[0].attachments || []).some((file) => file.filename === 'foothills-room-preview.jpg'), false);

  const bare = leadBody();
  delete bare.previewImage;
  delete bare.roomImage;
  const none = await postLead(bare, { ...ENV, VISUALIZER_KV: memoryKv() });
  assert.equal(none.status, 200);
  assert.equal(none.payload.ok, true);
  assert.match(none.emails[0].text, /Photos attached: none/);
});

test('a successful lead sets an unlock cookie when KV is bound', async () => {
  const kv = memoryKv();
  const { status, payload, headers } = await postLead(leadBody(), { ...ENV, VISUALIZER_KV: kv });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(payload.needsLead, false);
  assert.equal(typeof payload.remaining, 'number');
  const setCookie = headers.get('set-cookie') || '';
  assert.match(setCookie, /viz_unlock=[0-9a-f-]{36}\.[A-Za-z0-9_-]+/i);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /Secure/i);
  assert.match(setCookie, /SameSite=Lax/i);
  assert.equal([...kv.store.keys()].some((key) => key.startsWith('vis:unlock:')), true);
});

test('a preview lead skips email and still unlocks when mail is not configured', async () => {
  const kv = memoryKv();
  const previewEnv = {
    VISUALIZER_KV: kv,
    OPENAI_API_KEY: 'test-openai',
    PUBLIC_SITE_MODE: 'preview',
    CF_PAGES_BRANCH: 'cursor/visualizer-render-gate-2920',
  };
  const preview = await postLead(leadBody(), previewEnv);
  assert.equal(preview.status, 200);
  assert.equal(preview.payload.ok, true);
  assert.equal(preview.payload.emailSkipped, true);
  assert.equal(preview.emails.length, 0);
  assert.match(preview.headers.get('set-cookie') || '', /viz_unlock=/);

  const branchPreview = await postLead(leadBody(), {
    VISUALIZER_KV: memoryKv(),
    OPENAI_API_KEY: 'test-openai',
    CF_PAGES_BRANCH: 'cursor/visualizer-render-gate-2920',
  });
  assert.equal(branchPreview.status, 200);
  assert.equal(branchPreview.payload.emailSkipped, true);
  assert.equal(branchPreview.emails.length, 0);
  assert.match(branchPreview.headers.get('set-cookie') || '', /viz_unlock=/);

  const bad = await postLead(leadBody({ email: 'not-an-email' }), previewEnv);
  assert.equal(bad.status, 400);
  assert.equal(bad.headers.get('set-cookie'), null);

  const turnstile = await postLead(leadBody(), { ...previewEnv, TURNSTILE_SECRET_KEY: 'secret' });
  assert.equal(turnstile.status, 400);
  assert.equal(turnstile.headers.get('set-cookie'), null);
});

test('production still returns 503 and does not unlock when email is not configured', async () => {
  const kv = memoryKv();
  const production = await postLead(leadBody(), {
    VISUALIZER_KV: kv,
    OPENAI_API_KEY: 'test-openai',
    PUBLIC_SITE_MODE: 'production',
    CF_PAGES_BRANCH: 'main',
  });
  assert.equal(production.status, 503);
  assert.equal(production.payload.ok, false);
  assert.equal(production.payload.code, 'not_configured');
  assert.equal(production.headers.get('set-cookie'), null);
  assert.equal(kv.store.size, 0);

  const mainBranch = await postLead(leadBody(), {
    VISUALIZER_KV: memoryKv(),
    OPENAI_API_KEY: 'test-openai',
    CF_PAGES_BRANCH: 'main',
  });
  assert.equal(mainBranch.status, 503);
  assert.equal(mainBranch.payload.code, 'not_configured');
  assert.equal(mainBranch.headers.get('set-cookie'), null);
});

test('subscribeOmnisend still defaults to the website-signup tag', async () => {
  const posted = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    posted.push(JSON.parse(init.body));
    return new Response('{}', { status: 200 });
  };
  try {
    const result = await subscribeOmnisend({ OMNISEND_API_KEY: 'omni-key' }, 'pat@example.com');
    assert.equal(result.ok, true);
    assert.deepEqual(posted[0].tags, ['website-signup']);
  } finally {
    globalThis.fetch = original;
  }
});
