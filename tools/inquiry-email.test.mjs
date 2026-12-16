import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { handleForm } from '../functions/_lib/handle.js';

// Seam: POST /api/inquiry through handleForm, then the JSON body that would be
// sent to Resend. Fetch is the email provider boundary. This catches a lead
// email that omits the piece name or the product page link. It does not render
// the Astro page, so a later test checks the hidden fields on the product form.

const ENV = {
  RESEND_API_KEY: 'test-key',
  LEAD_FROM_EMAIL: 'leads@foothillsamishfurniture.com',
};

const PIECE = 'Arlington Amish Bedroom Collection';
const PAGE = 'https://foothillsamishfurniture.com/products/arlington-amish-bedroom-collection';

async function postForm(kind, fields, { url, headers = {}, formData = false } = {}) {
  const endpoint = url || `https://foothillsamishfurniture.com/api/${kind === 'contact' ? 'contact' : 'inquiry'}`;
  const sent = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const href = String(target);
    if (href.startsWith('https://api.resend.com/emails')) {
      sent.push(JSON.parse(init.body));
      return new Response('{"id":"email_test"}', { status: 200, headers: { 'content-type': 'application/json' } });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const body = formData
      ? Object.entries(fields).reduce((fd, [key, val]) => { fd.set(key, val); return fd; }, new FormData())
      : JSON.stringify(fields);
    const request = new Request(endpoint, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        origin: new URL(endpoint).origin,
        ...(formData ? {} : { 'content-type': 'application/json' }),
        ...headers,
      },
      body,
    });
    const response = await handleForm({ request, env: ENV }, kind);
    const payload = await response.json();
    return { status: response.status, payload, sent };
  } finally {
    globalThis.fetch = original;
  }
}

test('product inquiry email leads with the piece name and a link to the product page', async () => {
  const { status, payload, sent } = await postForm('inquiry', {
    email: 'pat@example.com',
    name: 'Pat',
    phone: '(864) 555-0100',
    message: 'What woods can this be built in?',
    product_title: PIECE,
    product_handle: 'arlington-amish-bedroom-collection',
    form_id: 'contact_form',
  });
  assert.equal(status, 200);
  assert.equal(payload.ok, true);
  assert.equal(sent.length, 1);
  const email = sent[0];
  assert.deepEqual(email.to, ['travis@foothillsamish.com']);
  assert.equal(email.subject, `Product inquiry: ${PIECE}`);
  assert.equal(email.reply_to, 'pat@example.com');
  assert.equal(email.text, [
    `Piece: ${PIECE}`,
    `Page: ${PAGE}`,
    '',
    'Form: inquiry',
    'Name: Pat',
    'Email: pat@example.com',
    'Phone: (864) 555-0100',
    'Handle: arlington-amish-bedroom-collection',
    '',
    'What woods can this be built in?',
    '',
    'Sent from the Foothills website form.',
  ].join('\n'));
  assert.equal(
    email.html,
    [
      `<p><strong>${PIECE}</strong><br><a href="${PAGE}">${PAGE}</a></p>`,
      '<p>Form: inquiry<br>Name: Pat<br>Email: pat@example.com<br>Phone: (864) 555-0100<br>Handle: arlington-amish-bedroom-collection</p>',
      '<p>What woods can this be built in?</p>',
      '<p>Sent from the Foothills website form.</p>',
    ].join('\n'),
  );
  assert.equal(/[\u2013\u2014]/.test(email.text + email.html), false);
  assert.ok(email.text.indexOf(PAGE) < email.text.indexOf('What woods can this be built in?'));
  assert.ok(email.html.indexOf(`href="${PAGE}"`) < email.html.indexOf('What woods can this be built in?'));
});

test('a posted page_url cannot replace the product page built from the handle', async () => {
  const { status, sent } = await postForm('inquiry', {
    email: 'pat@example.com',
    message: 'Price?',
    product_title: PIECE,
    product_handle: 'arlington-amish-bedroom-collection',
    page_url: 'https://evil.example/phish',
  });
  assert.equal(status, 200);
  const email = sent[0];
  assert.match(email.text, new RegExp(`^Piece: ${PIECE}\\nPage: ${PAGE}\\n`));
  assert.match(email.html, new RegExp(`<a href="${PAGE}">${PAGE}</a>`));
  assert.equal(email.text.includes('evil.example'), false);
  assert.equal(email.html.includes('evil.example'), false);
});

test('inquiry without a product still includes a same-site page and drops any other link', async () => {
  const page = 'https://foothillsamishfurniture.com/pages/contact-us';
  const ok = await postForm('inquiry', {
    email: 'pat@example.com',
    name: 'Pat',
    message: 'Do you deliver to Greenville?',
    page_url: 'https://www.foothillsamishfurniture.com/pages/contact-us',
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.sent[0].text, [
    `Page: ${page}`,
    '',
    'Form: inquiry',
    'Name: Pat',
    'Email: pat@example.com',
    'Phone: (not given)',
    '',
    'Do you deliver to Greenville?',
    '',
    'Sent from the Foothills website form.',
  ].join('\n'));
  assert.equal(ok.sent[0].html.split('\n')[0], `<p><a href="${page}">${page}</a></p>`);

  const blocked = await postForm('inquiry', {
    email: 'pat@example.com',
    message: 'Hello',
    page_url: 'https://evil.example/phish',
  });
  assert.equal(blocked.status, 200);
  assert.equal(blocked.sent[0].text.startsWith('Form: inquiry\n'), true);
  assert.equal(blocked.sent[0].text.includes('evil.example'), false);
  assert.equal(blocked.sent[0].html, undefined);
});

test('inquiry with no page field uses the referring showroom page', async () => {
  const page = 'https://foothillsamishfurniture.com/collections/amish-bedroom-furniture';
  const { status, sent } = await postForm('inquiry', {
    email: 'pat@example.com',
    message: 'Which beds are in stock?',
  }, {
    headers: { referer: page },
  });
  assert.equal(status, 200);
  assert.equal(sent[0].text.startsWith(`Page: ${page}\n`), true);
  assert.match(sent[0].html, new RegExp(`<a href="${page}">`));

  const offsite = await postForm('inquiry', {
    email: 'pat@example.com',
    message: 'Hello',
  }, {
    headers: { referer: 'https://evil.example/products/arlington-amish-bedroom-collection' },
  });
  assert.equal(offsite.sent[0].text.includes('evil.example'), false);
  assert.equal(offsite.sent[0].html, undefined);
});

test('contact and review emails still send without a product link', async () => {
  const contact = await postForm('contact', {
    email: 'pat@example.com',
    name: 'Pat',
    phone: '(864) 555-0100',
    message: 'Need a table',
    product_title: PIECE,
    page_url: 'https://evil.example/phish',
  });
  assert.equal(contact.status, 200);
  assert.equal(contact.sent[0].subject, 'Website contact');
  assert.equal(contact.sent[0].text, [
    'Form: contact',
    'Name: Pat',
    'Email: pat@example.com',
    'Phone: (864) 555-0100',
    '',
    'Need a table',
    '',
    'Sent from the Foothills website form.',
  ].join('\n'));
  assert.equal(contact.sent[0].html, undefined);
  assert.equal(contact.sent[0].text.includes(PIECE), false);
  assert.equal(contact.sent[0].text.includes('evil.example'), false);

  const review = await postForm('testimonial', {
    email: 'pat@example.com',
    name: 'Pat',
    message: 'Loved the table',
    photo: 'https://example.com/a.jpg',
  }, { url: 'https://foothillsamishfurniture.com/api/testimonial' });
  assert.equal(review.status, 200);
  assert.equal(review.sent[0].subject, 'Customer review');
  assert.equal(review.sent[0].html, undefined);
  assert.match(review.sent[0].text, /Photo: https:\/\/example\.com\/a\.jpg/);
  assert.equal(review.sent[0].text.includes('/products/'), false);
});

test('product name and shopper message are escaped in the html part', async () => {
  const { sent } = await postForm('inquiry', {
    email: 'pat@example.com',
    message: 'Price < $500 & finish?',
    product_title: 'Bed & "Bench"',
    product_handle: 'Bed-Bench',
  });
  const email = sent[0];
  assert.match(email.text, /^Piece: Bed & "Bench"\nPage: https:\/\/foothillsamishfurniture\.com\/products\/bed-bench\n/);
  assert.match(email.html, /<strong>Bed &amp; &quot;Bench&quot;<\/strong>/);
  assert.match(email.html, /<p>Price &lt; \$500 &amp; finish\?<\/p>/);
  assert.equal(email.html.includes('<Bench'), false);
});

test('a browser form post without javascript still emails the product link', async () => {
  const { status, sent } = await postForm('inquiry', {
    email: 'pat@example.com',
    name: 'Pat',
    message: 'What woods can this be built in?',
    product_title: PIECE,
    product_handle: 'arlington-amish-bedroom-collection',
    page_url: 'https://evil.example/phish',
  }, { formData: true });
  assert.equal(status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].text.startsWith(`Piece: ${PIECE}\nPage: ${PAGE}\n`), true);
  assert.match(sent[0].html, new RegExp(`<a href="${PAGE}">${PAGE}</a>`));
  assert.equal(sent[0].text.includes('evil.example'), false);
});

test('the product page form submits the piece name, handle, and canonical URL', () => {
  const page = readFileSync(new URL('../src/pages/products/[handle].astro', import.meta.url), 'utf8');
  assert.match(page, /name="product_title" value=\{p\.title\}/);
  assert.match(page, /name="product_handle" value=\{p\.handle\}/);
  assert.match(page, /name="page_url" value=\{`\$\{SITE\.origin\}\/products\/\$\{p\.handle\}`\}/);
  assert.match(page, /data-form="product_inquiry"/);
  assert.match(page, /data-track="request_info_click"/);
  assert.match(page, /action=\{withBase\('\/api\/inquiry'\)\}/);
});
