import { getImage } from 'astro:assets';
import { img } from './img';
import { withBase } from './url';

const pending = new Map<string, Promise<string>>();
const REFRESHED_BEDROOM = 'farmhouse-heritage-amish-reclaimed-wood-bedroom-collection';

export function isRefreshedBedroom(name: string): boolean {
  return name.replace(/\.jpg$/i, '') === REFRESHED_BEDROOM;
}

/** Built WebP URL (root-relative, includes the deploy base). Deduped per build. */
export function builtImageSrc(name: string, width = 800): Promise<string> {
  if (isRefreshedBedroom(name)) return Promise.resolve(withBase('/images/refreshed-bedroom-set.jpg'));
  const key = `${name}@${width}`;
  let job = pending.get(key);
  if (!job) {
    job = getImage({ src: img(name), width, format: 'webp' }).then((r) => r.src);
    pending.set(key, job);
  }
  return job;
}

/** Sequential on purpose: Astro's page compiler rewrites `Promise.all` into a missing helper. */
export async function builtImageSrcs(names: string[], width = 800): Promise<string[]> {
  const out: string[] = [];
  for (const name of names) out.push(await builtImageSrc(name, width));
  return out;
}

/** Absolute URL on the site this build is publishing (demo host or production). */
export function onThisSite(src: string, site: URL | undefined): string {
  if (!site) return src;
  return new URL(src, site).href;
}
