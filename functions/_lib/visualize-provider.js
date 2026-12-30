/** Swappable image edit adapter. OpenAI is the default. xAI is the fallback. */

export const DEFAULT_OPENAI_BASE = 'https://api.openai.com';
export const DEFAULT_OPENAI_MODEL = 'gpt-image-1';
export const DEFAULT_XAI_BASE = 'https://api.x.ai';
export const DEFAULT_XAI_MODEL = 'grok-imagine-image-2.0';
export const PROVIDER_TIMEOUT_MS = 45_000;

const MISSING_KEY = 'Room previews are not available yet. Please call (864) 457-2400.';
const UPSTREAM = 'We could not generate that preview. Please try again, or call (864) 457-2400.';
const TIMEOUT = 'The preview took too long. Please try again.';

function noteAsksForChairs(note) {
  const text = String(note || '').toLowerCase();
  if (!/\bchairs?\b/.test(text)) return false;
  if (/\b(no|not|without|don't|do not|dont|keep)\b/.test(text)) return false;
  return /\b(add|include|bring|want|need|with)\b/.test(text);
}

function chairInstruction(note) {
  if (noteAsksForChairs(note)) {
    return 'The shopper note asks for chairs. Follow that note, and keep the rest of the room as it is.';
  }
  return 'Place ONLY the dining table. Do not bring in extra chairs from the catalog photo. Keep the customer existing chairs, or leave natural space around the table if none are present.';
}

export function finishPrompt(finishLabel, note, options = {}) {
  const finish = String(finishLabel || '').trim() || 'the wood and stain shown';
  const extra = String(note || '').trim();
  const provider = options.provider === 'xai' ? 'xai' : 'openai';
  const lines = provider === 'xai'
    ? [
      'Place the solid hardwood dining table from <IMAGE_1> into the dining room shown in <IMAGE_0>.',
      'Keep the exact table shape, legs or base, and proportions from <IMAGE_1>.',
    ]
    : [
      'The first image is the customer dining room. The second image is the Foothills dining table.',
      'Place the solid hardwood dining table from the second image into the dining room shown in the first image.',
      'Keep the exact table shape, legs or base, and proportions from the second image.',
    ];
  lines.push(`Finish the table in ${finish}.`);
  lines.push('Match the room lighting, shadows, and floor perspective.');
  lines.push(chairInstruction(extra));
  lines.push('Keep the rest of the room as it is. Do not add extra tables.');
  if (extra) lines.push(`Shopper note: ${extra}`);
  return lines.join(' ');
}

export function resolveProvider(env) {
  const forced = String(env?.VISUALIZER_PROVIDER || '').trim().toLowerCase();
  const openaiKey = String(env?.OPENAI_API_KEY || '').trim();
  const xaiKey = String(env?.XAI_API_KEY || '').trim();
  if (forced === 'xai') return 'xai';
  if (forced === 'openai') return 'openai';
  if (openaiKey) return 'openai';
  if (xaiKey) return 'xai';
  return 'openai';
}

export function buildEditPayload({ model, prompt, roomDataUrl, tableDataUrl }) {
  return {
    model,
    prompt,
    images: [
      { url: roomDataUrl },
      { url: tableDataUrl },
    ],
    response_format: 'b64_json',
    resolution: '1k',
  };
}

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64');
  let bin = '';
  const chunk = 8192;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

export function toDataUrl(type, bytes) {
  const mime = String(type || 'image/jpeg').split(';')[0].trim() || 'image/jpeg';
  return `data:${mime};base64,${bytesToBase64(bytes)}`;
}

function parseDataUrl(dataUrl) {
  const match = String(dataUrl || '').match(/^data:([^;,]+);base64,([\s\S]+)$/i);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  const raw = match[2].replace(/\s/g, '');
  try {
    const bin = atob(raw);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { mime, bytes };
  } catch {
    return null;
  }
}

function extFor(mime) {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

function blobFromDataUrl(dataUrl, filename) {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return null;
  return new File([parsed.bytes], filename, { type: parsed.mime });
}

export function buildOpenAIForm({ model, prompt, roomDataUrl, tableDataUrl }) {
  const room = blobFromDataUrl(roomDataUrl, 'room.jpg');
  const tableParsed = parseDataUrl(tableDataUrl);
  const table = tableParsed
    ? new File([tableParsed.bytes], `table.${extFor(tableParsed.mime)}`, { type: tableParsed.mime })
    : null;
  if (!room || !table) return null;
  const form = new FormData();
  form.append('model', model);
  form.append('image[]', room, 'room.jpg');
  form.append('image[]', table, table.name);
  form.append('prompt', prompt);
  form.append('output_format', 'jpeg');
  if (String(model || '').startsWith('gpt-image-1')) form.append('input_fidelity', 'high');
  return form;
}

function readB64(payload) {
  const row = payload?.data?.[0] || payload?.images?.[0] || payload;
  const raw = row?.b64_json || row?.b64 || payload?.b64_json || '';
  if (typeof raw === 'string' && raw.trim()) return raw.replace(/\s/g, '');
  return '';
}

async function postEdit(fetchImpl, url, init, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { ...init, signal: controller.signal });
    if (!res.ok) return { ok: false, status: 502, code: 'upstream', error: UPSTREAM };
    let data;
    try { data = await res.json(); } catch { return { ok: false, status: 502, code: 'invalid_response', error: UPSTREAM }; }
    const b64 = readB64(data);
    if (!b64) return { ok: false, status: 502, code: 'invalid_response', error: UPSTREAM };
    return { ok: true, mime: 'image/jpeg', b64 };
  } catch (err) {
    if (err?.name === 'AbortError') return { ok: false, status: 504, code: 'timeout', error: TIMEOUT };
    return { ok: false, status: 502, code: 'upstream', error: UPSTREAM };
  } finally {
    clearTimeout(timer);
  }
}

export async function editRoomImage(env, input) {
  const provider = resolveProvider(env);
  const timeoutMs = Number(input.timeoutMs || PROVIDER_TIMEOUT_MS);
  const fetchImpl = input.fetchImpl || fetch;

  if (provider === 'openai') {
    const key = String(env?.OPENAI_API_KEY || '').trim();
    if (!key) return { ok: false, status: 503, code: 'not_configured', error: MISSING_KEY };
    const base = String(env.OPENAI_API_BASE || DEFAULT_OPENAI_BASE).replace(/\/+$/, '');
    const model = String(env.OPENAI_IMAGE_MODEL || DEFAULT_OPENAI_MODEL).trim() || DEFAULT_OPENAI_MODEL;
    const prompt = finishPrompt(input.finishLabel, input.note, { provider: 'openai' });
    const form = buildOpenAIForm({
      model,
      prompt,
      roomDataUrl: input.roomDataUrl,
      tableDataUrl: input.tableDataUrl,
    });
    if (!form) return { ok: false, status: 502, code: 'invalid_response', error: UPSTREAM };
    const result = await postEdit(fetchImpl, `${base}/v1/images/edits`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    }, timeoutMs);
    return result.ok ? { ...result, prompt } : result;
  }

  const key = String(env?.XAI_API_KEY || '').trim();
  if (!key) return { ok: false, status: 503, code: 'not_configured', error: MISSING_KEY };
  const base = String(env.XAI_API_BASE || DEFAULT_XAI_BASE).replace(/\/+$/, '');
  const model = String(env.XAI_IMAGE_MODEL || DEFAULT_XAI_MODEL).trim() || DEFAULT_XAI_MODEL;
  const prompt = finishPrompt(input.finishLabel, input.note, { provider: 'xai' });
  const payload = buildEditPayload({
    model,
    prompt,
    roomDataUrl: input.roomDataUrl,
    tableDataUrl: input.tableDataUrl,
  });
  const result = await postEdit(fetchImpl, `${base}/v1/images/edits`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  }, timeoutMs);
  return result.ok ? { ...result, prompt, payload } : result;
}
