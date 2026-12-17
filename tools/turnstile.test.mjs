import assert from 'node:assert/strict';
import test from 'node:test';
import { handleForm } from '../functions/_lib/handle.js';

// Seam: POST /api/inquiry through handleForm. Fetch is the siteverify and
// Resend boundary. A lead email goes out only after Cloudflare accepts the
// Turnstile token. With no secret, the check is skipped and the email still
// sends. This does not render the widget.

const RESEND = {
  RESEND_API_KEY: 'test-key',
  LEAD_FROM_EMAIL: 'leads@foothillsamishfurniture.com',
};

const PIECE = 'Arlington Amish Bedroom Collection';
const PAGE = 'https://foothillsamishfurniture.com/products/arlington-amish-bedroom-collection';
const VERIFY_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';

const LEAD = {
  email: 'pat@example.com',
  name: 'Pat',
  phone: '(864) 555-0100',
  message: 'What woods can this be built in?',
  product_title: PIECE,
  product_handle: 'arlington-amish-bedroom-collection',
  form_id: 'contact_form',
};

async function postInquiry(fields, env, { siteverify, siteverifyError } = {}) {
  const sent = [];
  const calls = [];
  let verified = null;
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    if (href === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      calls.push('siteverify');
      const params = init?.body instanceof URLSearchParams ? init.body : new URLSearchParams(String(init?.body ?? ''));
      verified = { secret: params.get('secret'), response: params.get('response') };
      if (siteverifyError) throw siteverifyError;
      const body = siteverify ?? { success: false };
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    if (href === 'https://api.resend.com/emails') {
      calls.push('resend');
      sent.push(JSON.parse(init.body));
      return new Response('{"id":"email_test"}', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const request = new Request('https://foothillsamishfurniture.com/api/inquiry', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        origin: 'https://foothillsamishfurniture.com',
      },
      body: JSON.stringify(fields),
    });
    const response = await handleForm({ request, env }, 'inquiry');
    const payload = await response.json();
    return { status: response.status, payload, sent, calls, verified };
  } finally {
    globalThis.fetch = original;
  }
}

test('a missing Turnstile token is rejected and no email is sent when the secret is set', async () => {
  const { status, payload, sent, calls } = await postInquiry(LEAD, {
    ...RESEND,
    TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
  });
  assert.equal(status, 400);
  assert.equal(payload.ok, false);
  assert.equal(payload.error, VERIFY_ERROR);
  assert.equal(/[\u2013\u2014]/.test(payload.error), false);
  assert.equal(sent.length, 0);
  assert.deepEqual(calls, []);
});

test('an invalid Turnstile token is rejected and no email is sent when the secret is set', async () => {
  const { status, payload, sent, calls, verified } = await postInquiry({
    ...LEAD,
    'cf-turnstile-response': 'invalid-token',
  }, {
    ...RESEND,
    TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
  }, { siteverify: { success: false, 'error-codes': ['invalid-input-response'] } });
  assert.equal(status, 400);
  assert.equal(payload.ok, false);
  assert.equal(payload.error, VERIFY_ERROR);
  assert.equal(sent.length, 0);
  assert.deepEqual(calls, ['siteverify']);
  assert.deepEqual(verified, { secret: 'test-turnstile-secret', response: 'invalid-token' });
});

test('a valid Turnstile token sends the inquiry email with the piece name and page link', async () => {
  const { status, payload, sent, calls, verified } = await postInquiry({
    ...LEAD,
    'cf-turnstile-response': 'valid-token',
  }, {
    ...RESEND,
    TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
  }, { siteverify: { success: true } });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.deepEqual(calls, ['siteverify', 'resend']);
  assert.deepEqual(verified, { secret: 'test-turnstile-secret', response: 'valid-token' });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].subject, `Product inquiry: ${PIECE}`);
  assert.equal(sent[0].text.startsWith(`Piece: ${PIECE}\nPage: ${PAGE}\n`), true);
  assert.match(sent[0].html, new RegExp(`<a href="${PAGE}">${PAGE}</a>`));
  assert.deepEqual(sent[0].to, ['travis@foothillsamish.com']);
});

test('with no Turnstile secret the check is skipped and the inquiry email still sends', async () => {
  const { status, payload, sent, calls } = await postInquiry(LEAD, RESEND);
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.deepEqual(calls, ['resend']);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].subject, `Product inquiry: ${PIECE}`);
  assert.equal(sent[0].text.startsWith(`Piece: ${PIECE}\nPage: ${PAGE}\n`), true);

  const blank = await postInquiry(LEAD, { ...RESEND, TURNSTILE_SECRET_KEY: '   ' });
  assert.equal(blank.status, 200);
  assert.equal(blank.payload.ok, true);
  assert.deepEqual(blank.calls, ['resend']);
  assert.equal(blank.sent.length, 1);
});

test('a siteverify failure rejects the lead with the same message and sends no email', async () => {
  const { status, payload, sent, calls } = await postInquiry({
    ...LEAD,
    'cf-turnstile-response': 'valid-token',
  }, {
    ...RESEND,
    TURNSTILE_SECRET_KEY: 'test-turnstile-secret',
  }, { siteverifyError: new Error('network down') });
  assert.equal(status, 400);
  assert.equal(payload.ok, false);
  assert.equal(payload.error, VERIFY_ERROR);
  assert.equal(sent.length, 0);
  assert.deepEqual(calls, ['siteverify']);
});
