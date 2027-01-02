/** Same-origin static image asset loader with strict path-prefix and MIME checks. */

const ALLOWED_ASSET_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_ASSET_BYTES = 4 * 1024 * 1024;

export async function fetchSiteImage(request, env, path, allowedPrefix, errorMessage) {
  const origin = new URL(request.url).origin;
  const raw = String(path || '');
  if (!raw || raw.includes('\\') || raw.includes('..') || /%2e|%2f|%5c/i.test(raw)) {
    return { error: errorMessage };
  }
  const clean = `/${raw.replace(/^\/+/, '')}`;
  if (!clean.startsWith(allowedPrefix)) return { error: errorMessage };
  let url;
  try {
    url = new URL(clean, origin);
  } catch {
    return { error: errorMessage };
  }
  if (url.origin !== origin || !url.pathname.startsWith(allowedPrefix)) {
    return { error: errorMessage };
  }
  try {
    const accept = { Accept: 'image/webp,image/jpeg,image/png' };
    const assetRes = env?.ASSETS && typeof env.ASSETS.fetch === 'function'
      ? await env.ASSETS.fetch(new Request(url, { headers: accept }))
      : await fetch(url, { redirect: 'manual', headers: accept });
    if (!assetRes.ok) return { error: errorMessage };
    const type = String(assetRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!ALLOWED_ASSET_TYPES.has(type)) return { error: errorMessage };
    const bytes = new Uint8Array(await assetRes.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_ASSET_BYTES) return { error: errorMessage };
    return { type, bytes };
  } catch {
    return { error: errorMessage };
  }
}
