/** Client-side full-resolution render download (Web Share API for iOS Safari, anchor fallback for desktop).
 *  Operates only on the signed-in staff member's in-memory render — never creates a public/guessable URL. */

export function formatRenderFilename(handle, date = new Date()) {
  const slug = String(handle || 'room-preview')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'room-preview';
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const yyyy = String(d.getFullYear());
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `foothills-${slug}-${yyyy}${mm}${dd}.jpg`;
}

export function dataUrlToBlob(dataUrl) {
  const match = String(dataUrl || '').match(/^data:([^;,]+);base64,([\s\S]+)$/i);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const raw = match[2].replace(/\s/g, '');
  const bin = atob(raw);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function isIosSafari(nav = typeof navigator !== 'undefined' ? navigator : null) {
  const ua = String(nav?.userAgent || '');
  const isIos = /iPad|iPhone|iPod/i.test(ua) || (ua.includes('Macintosh') && Number(nav?.maxTouchPoints || 0) > 1);
  return isIos;
}

export async function saveTeamRender(dataUrl, {
  handle,
  date = new Date(),
  nav = typeof navigator !== 'undefined' ? navigator : null,
  doc = typeof document !== 'undefined' ? document : null,
  win = typeof window !== 'undefined' ? window : null,
  urlApi = typeof URL !== 'undefined' ? URL : null,
} = {}) {
  const filename = formatRenderFilename(handle, date);
  const blob = dataUrlToBlob(dataUrl);
  if (!blob) return { ok: false, method: 'none', filename };

  // Prefer native Web Share API with file on iPhone/iPad Safari so "Save Image" works directly in Photos.
  if (typeof File !== 'undefined' && nav && typeof nav.share === 'function' && typeof nav.canShare === 'function') {
    const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
    let canShareFiles = false;
    try { canShareFiles = Boolean(nav.canShare({ files: [file] })); } catch { canShareFiles = false; }
    if (canShareFiles && isIosSafari(nav)) {
      try {
        await nav.share({ files: [file], title: filename });
        return { ok: true, method: 'share', filename };
      } catch (err) {
        if (err?.name === 'AbortError') return { ok: true, method: 'share-cancelled', filename };
      }
    }
  }

  const objectUrl = urlApi && typeof urlApi.createObjectURL === 'function'
    ? urlApi.createObjectURL(blob)
    : dataUrl;

  if (doc && typeof doc.createElement === 'function') {
    const a = doc.createElement('a');
    if ('download' in a && !isIosSafari(nav)) {
      a.href = objectUrl;
      a.download = filename;
      doc.body?.appendChild(a);
      a.click();
      a.remove();
      if (objectUrl !== dataUrl && urlApi?.revokeObjectURL) {
        setTimeout(() => urlApi.revokeObjectURL(objectUrl), 10_000);
      }
      return { ok: true, method: 'anchor', filename };
    }
  }

  // Fallback (e.g. older iOS without Web Share files): open the blob in a new tab for long-press Save to Photos.
  if (win && typeof win.open === 'function') {
    win.open(objectUrl, '_blank', 'noopener,noreferrer');
    if (objectUrl !== dataUrl && urlApi?.revokeObjectURL) {
      setTimeout(() => urlApi.revokeObjectURL(objectUrl), 60_000);
    }
    return { ok: true, method: 'open', filename };
  }

  return { ok: false, method: 'none', filename };
}
