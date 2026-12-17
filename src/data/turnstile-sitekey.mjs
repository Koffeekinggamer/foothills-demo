/** Build-time sitekey. Empty means the forms render no widget and no Turnstile script. */
export function turnstileSiteKey() {
  return String(import.meta.env.PUBLIC_TURNSTILE_SITE_KEY ?? '').trim();
}
