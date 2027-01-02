import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import test from 'node:test';
import { resetTeamJwksCache, verifyTeamAccess } from '../functions/_lib/team-access.js';

const TEAM_DOMAIN = 'https://foothills.cloudflareaccess.com';
const AUD = 'team-visualizer-aud';
const KID = 'test-kid-1';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = publicKey.export({ format: 'jwk' });
jwk.kid = KID;
jwk.alg = 'RS256';
jwk.use = 'sig';

function b64url(value) {
  const buf = Buffer.isBuffer(value) ? value : Buffer.from(typeof value === 'string' ? value : JSON.stringify(value));
  return buf.toString('base64url');
}

function signJwt(payload, { kid = KID, alg = 'RS256' } = {}) {
  const header = { alg, kid, typ: 'JWT' };
  const body = `${b64url(header)}.${b64url(payload)}`;
  const signature = sign('RSA-SHA256', Buffer.from(body), privateKey);
  return `${body}.${signature.toString('base64url')}`;
}

function claims(extra = {}) {
  const now = Math.floor(Date.now() / 1000);
  return {
    aud: [AUD],
    email: 'lexi@foothillsamishfurniture.com',
    exp: now + 3600,
    iat: now,
    iss: TEAM_DOMAIN,
    nbf: now - 10,
    sub: 'staff-1',
    ...extra,
  };
}

function env(extra = {}) {
  return {
    CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN,
    CF_ACCESS_AUD: AUD,
    ...extra,
  };
}

async function withJwks(fn) {
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === `${TEAM_DOMAIN}/cdn-cgi/access/certs`) {
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    return await fn();
  } finally {
    globalThis.fetch = original;
  }
}

function requestWith(token) {
  const headers = {};
  if (token) headers['Cf-Access-Jwt-Assertion'] = token;
  return new Request('https://foothillsamishfurniture.com/api/team/visualize', { headers });
}

test('a valid staff Access JWT is accepted', async () => {
  await withJwks(async () => {
    const result = await verifyTeamAccess(requestWith(signJwt(claims())), env());
    assert.equal(result.ok, true);
    assert.equal(result.email, 'lexi@foothillsamishfurniture.com');
  });
});

test('a MillerBilt staff email is accepted', async () => {
  await withJwks(async () => {
    const result = await verifyTeamAccess(requestWith(signJwt(claims({
      email: 'Pat.Miller@MillerBilt.com',
    }))), env());
    assert.equal(result.ok, true);
    assert.equal(result.email, 'pat.miller@millerbilt.com');
  });
});

test('an expired Access JWT is rejected', async () => {
  await withJwks(async () => {
    const now = Math.floor(Date.now() / 1000);
    const result = await verifyTeamAccess(requestWith(signJwt(claims({ exp: now - 30 }))), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('an Access JWT with the wrong AUD is rejected', async () => {
  await withJwks(async () => {
    const result = await verifyTeamAccess(requestWith(signJwt(claims({ aud: ['other-app'] }))), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('an Access JWT for a non-staff email domain is rejected', async () => {
  await withJwks(async () => {
    const result = await verifyTeamAccess(requestWith(signJwt(claims({
      email: 'shopper@example.com',
    }))), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('missing Access env vars fail closed', async () => {
  await withJwks(async () => {
    const missingDomain = await verifyTeamAccess(requestWith(signJwt(claims())), { CF_ACCESS_AUD: AUD });
    assert.equal(missingDomain.ok, false);
    assert.equal(missingDomain.status, 401);

    const missingAud = await verifyTeamAccess(requestWith(signJwt(claims())), { CF_ACCESS_TEAM_DOMAIN: TEAM_DOMAIN });
    assert.equal(missingAud.ok, false);
    assert.equal(missingAud.status, 401);

    const missingBoth = await verifyTeamAccess(requestWith(signJwt(claims())), {});
    assert.equal(missingBoth.ok, false);
    assert.equal(missingBoth.status, 401);
  });
});

test('a token with no iat is rejected', async () => {
  await withJwks(async () => {
    const payload = claims();
    delete payload.iat;
    const result = await verifyTeamAccess(requestWith(signJwt(payload)), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('a token with iat more than 60 seconds in the future is rejected', async () => {
  await withJwks(async () => {
    const now = Math.floor(Date.now() / 1000);
    const result = await verifyTeamAccess(requestWith(signJwt(claims({ iat: now + 120 }))), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('JWKS is reused from cache on a second valid token', async () => {
  resetTeamJwksCache();
  let fetches = 0;
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === `${TEAM_DOMAIN}/cdn-cgi/access/certs`) {
      fetches += 1;
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'max-age=600' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const first = await verifyTeamAccess(requestWith(signJwt(claims())), env());
    const second = await verifyTeamAccess(requestWith(signJwt(claims({ sub: 'staff-2' }))), env());
    assert.equal(first.ok, true);
    assert.equal(second.ok, true);
    assert.equal(fetches, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test('an unknown kid refetches JWKS once', async () => {
  resetTeamJwksCache();
  let fetches = 0;
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === `${TEAM_DOMAIN}/cdn-cgi/access/certs`) {
      fetches += 1;
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'max-age=600' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const first = await verifyTeamAccess(requestWith(signJwt(claims())), env());
    const unknown = await verifyTeamAccess(requestWith(signJwt(claims(), { kid: 'rotated-kid' })), env());
    assert.equal(first.ok, true);
    assert.equal(unknown.ok, false);
    assert.equal(fetches, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test('a JWKS fetch error fails closed', async () => {
  resetTeamJwksCache();
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    throw new Error('jwks down');
  };
  try {
    const result = await verifyTeamAccess(requestWith(signJwt(claims())), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  } finally {
    globalThis.fetch = original;
  }
});

test('a missing Access JWT is rejected', async () => {
  await withJwks(async () => {
    const result = await verifyTeamAccess(requestWith(''), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('unknown kids force at most one JWKS refetch per minute', async () => {
  resetTeamJwksCache();
  let fetches = 0;
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === `${TEAM_DOMAIN}/cdn-cgi/access/certs`) {
      fetches += 1;
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'max-age=600' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const first = await verifyTeamAccess(requestWith(signJwt(claims())), env());
    const unknownA = await verifyTeamAccess(requestWith(signJwt(claims(), { kid: 'rotated-a' })), env());
    const unknownB = await verifyTeamAccess(requestWith(signJwt(claims(), { kid: 'rotated-b' })), env());
    assert.equal(first.ok, true);
    assert.equal(unknownA.ok, false);
    assert.equal(unknownB.ok, false);
    assert.equal(unknownA.status, 401);
    assert.equal(unknownB.status, 401);
    assert.equal(fetches, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test('concurrent empty-cache JWKS loads share one fetch', async () => {
  resetTeamJwksCache();
  let fetches = 0;
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === `${TEAM_DOMAIN}/cdn-cgi/access/certs`) {
      fetches += 1;
      await gate;
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'max-age=600' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const pending = Promise.all([
      verifyTeamAccess(requestWith(signJwt(claims())), env()),
      verifyTeamAccess(requestWith(signJwt(claims({ sub: 'staff-2' }))), env()),
    ]);
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.equal(fetches, 1);
    release();
    const [first, second] = await pending;
    assert.equal(first.ok, true);
    assert.equal(second.ok, true);
    assert.equal(fetches, 1);
  } finally {
    globalThis.fetch = original;
  }
});

test('max-age=0 disables JWKS caching', async () => {
  resetTeamJwksCache();
  let fetches = 0;
  const original = globalThis.fetch;
  globalThis.fetch = async (target) => {
    const href = String(target);
    if (href === `${TEAM_DOMAIN}/cdn-cgi/access/certs`) {
      fetches += 1;
      return new Response(JSON.stringify({ keys: [jwk] }), {
        status: 200,
        headers: { 'content-type': 'application/json', 'cache-control': 'max-age=0' },
      });
    }
    throw new Error(`unexpected fetch ${href}`);
  };
  try {
    const first = await verifyTeamAccess(requestWith(signJwt(claims())), env());
    const second = await verifyTeamAccess(requestWith(signJwt(claims({ sub: 'staff-2' }))), env());
    assert.equal(first.ok, true);
    assert.equal(second.ok, true);
    assert.equal(fetches, 2);
  } finally {
    globalThis.fetch = original;
  }
});

test('a malformed JWT signature fails closed with 401', async () => {
  await withJwks(async () => {
    const token = `${signJwt(claims()).split('.').slice(0, 2).join('.')}.%%%`;
    const result = await verifyTeamAccess(requestWith(token), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('a non-numeric nbf claim fails closed with 401', async () => {
  await withJwks(async () => {
    const result = await verifyTeamAccess(requestWith(signJwt(claims({ nbf: 'not-a-timestamp' }))), env());
    assert.equal(result.ok, false);
    assert.equal(result.status, 401);
  });
});

test('multi-@ or whitespace staff emails are rejected with 401', async () => {
  await withJwks(async () => {
    for (const badEmail of [
      'attacker@evil.com@foothillsamishfurniture.com',
      'lexi @foothillsamishfurniture.com',
      'lexi@foothillsamishfurniture.com\r\n',
    ]) {
      const result = await verifyTeamAccess(requestWith(signJwt(claims({ email: badEmail }))), env());
      assert.equal(result.ok, false, badEmail);
      assert.equal(result.status, 401, badEmail);
    }
  });
});

test('non-HTTPS or path-bearing CF_ACCESS_TEAM_DOMAIN fails closed with 401', async () => {
  await withJwks(async () => {
    for (const badDomain of [
      'http://foothills.cloudflareaccess.com',
      'https://foothills.cloudflareaccess.com/extra/path',
    ]) {
      const result = await verifyTeamAccess(requestWith(signJwt(claims())), env({ CF_ACCESS_TEAM_DOMAIN: badDomain }));
      assert.equal(result.ok, false, badDomain);
      assert.equal(result.status, 401, badDomain);
    }
  });
});

test('non-RSA or non-sig JWKs are ignored even if kid matches', async () => {
  resetTeamJwksCache();
  const badJwk = { ...jwk, use: 'enc' };
  const result = await verifyTeamAccess(requestWith(signJwt(claims())), env(), {
    fetchImpl: async () => new Response(JSON.stringify({ keys: [badJwk] }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 401);
});

test('a hung JWKS fetch aborts on timeout and fails closed with 401', async () => {
  resetTeamJwksCache();
  const result = await verifyTeamAccess(requestWith(signJwt(claims())), env(), {
    jwksTimeoutMs: 30,
    fetchImpl: (_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => {
        const err = new Error('aborted');
        err.name = 'AbortError';
        reject(err);
      });
    }),
  });
  assert.equal(result.ok, false);
  assert.equal(result.status, 401);
});
