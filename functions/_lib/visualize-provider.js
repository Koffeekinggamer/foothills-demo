/** Swappable image edit adapter. OpenAI is the default. xAI is the fallback. */

export const DEFAULT_OPENAI_BASE = 'https://api.openai.com';
export const DEFAULT_OPENAI_MODEL = 'gpt-image-2.6-sunburst';
export const DEFAULT_OPENAI_QUALITY = 'high';
export const KEEP_SHOWN_FINISH = "Keep table's shown wood & stain";
export const FINISH_DETAILS = {
  'Natural Walnut': {
    color: 'medium golden brown natural walnut, about #754c29, from the PCL Natural walnut chip, never pale oak, maple, or cherry red',
    grain: 'straight walnut grain with a medium texture and moderate natural luster',
    character: 'American walnut under a clear natural coat, with the even grain of select walnut',
  },
  'Rustic Walnut': {
    color: 'medium brown rustic walnut, about #4f2a13, with lighter sapwood and darker heartwood, never pale oak or cherry red',
    grain: 'walnut grain with mineral streaks, knots, and natural character',
    character: 'rustic American walnut under a clear natural coat, with knots and color variation left visible',
  },
  'Quarter-Sawn White Oak': {
    color: 'golden light tan to honey, about #c4a472 to #d2b07e, NOT orange-brown',
    grain: 'tight quartersawn grain with prominent ray fleck, also called tiger stripes, as flakes across the boards',
    character: 'natural quartersawn white oak with visible medullary ray fleck',
  },
  'Brown Maple': {
    color: 'lighter, cooler medium tan to light brown, about #9c836a to #b59e84, with visible darker gray-brown mineral streaks and no red cast',
    grain: 'fine tight grain, smooth maple figure, the opposite of strong oak cathedral grain',
    character: 'natural brown maple under a clear coat, quiet even tan surface, never cherry red',
  },
  Cherry: {
    color: 'warm reddish-brown, salmon to amber when natural, about #b87042 to #c9896a',
    grain: 'smooth fine grain with subtle figure',
    character: 'natural cherry under a clear coat; rustic cherry may show small burls or tiny knots',
  },
  Hickory: {
    color: 'pale cream to light honey, about #a48060, from the Barkman OCS-100 Natural Hickory chip. The table stays pale cream to light honey. This is not a dark brown stain.',
    grain: 'visible hickory grain on pale cream boards, with tan streaks and lighter sapwood',
    character: 'natural hickory under a clear coat, matching the OCS-100 Natural Hickory chip. The PCL Natural Hickory chip shows the same pale sapwood with tan and brown heartwood streaks. Keep the overall table light.',
  },
  Oak: {
    color: 'light tan with pinkish cast, about #c9a888 to #d4b496',
    grain: 'open cathedral grain with large arch patterns typical of red oak',
    character: 'natural red oak under a clear coat, not quartersawn ray fleck unless the finish is Quarter-Sawn White Oak',
  },
  'Spalted Maple': {
    color: 'pale cream maple, about #e8dcc8 to #c7b5a0',
    grain: 'smooth maple grain crossed by dark spalt lines',
    character: 'spalted maple with natural black zone lines, distinct from plain brown maple',
  },
  'Rustic / Reclaimed': {
    color: 'weathered barnwood brown and gray with a natural wooden patina',
    grain: 'varied reclaimed grain, often oak, with saw marks, checks, and age texture',
    character: 'real reclaimed barnwood with nail holes, knots, and rustic charm, not new distressed wood',
  },
  'Painted / Two-Tone': {
    color: 'painted color on the base or body with a contrasting stained or painted top, a clear two-tone finish',
    grain: 'paint can mute grain on painted parts while the contrasting top may still show wood grain',
    character: 'intentional painted or two-tone furniture finish, not a natural single stain',
  },
};

export function isKeepShownFinish(finishLabel) {
  const finish = String(finishLabel || '').trim();
  return !finish || finish === KEEP_SHOWN_FINISH || finish === 'the wood and stain shown';
}
export const DEFAULT_XAI_BASE = 'https://api.x.ai';
export const DEFAULT_XAI_MODEL = 'grok-imagine-image-2.0';
export const PROVIDER_TIMEOUT_MS = 55_000;

const MISSING_KEY = 'Room previews are not available yet. Please call (864) 457-2400.';
const UPSTREAM = 'We could not generate that preview. Please try again, or call (864) 457-2400.';
const TIMEOUT = 'The preview took too long. Please try again.';

function chairInstruction() {
  return 'Place ONLY the dining table. Do not bring in extra chairs from the catalog photo. Keep the customer existing chairs, or leave natural space around the table if none are present.';
}

function isRaisedTable(options = {}) {
  const text = `${options.tableTitle || ''} ${options.tableHandle || ''}`.toLowerCase();
  return /\b(pub|bar|counter)\b/.test(text);
}

function roomPhotoLabel(provider) {
  return provider === 'xai' ? '<IMAGE_0>' : 'the first image';
}

export function finishPrompt(finishLabel, note, options = {}) {
  const finish = String(finishLabel || '').trim() || 'the wood and stain shown';
  const extra = '';
  const provider = options.provider === 'xai' ? 'xai' : 'openai';
  const catalogPhoto = provider === 'xai' ? '<IMAGE_1>' : 'the second image';
  const roomPhoto = roomPhotoLabel(provider);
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
  lines.push(`Keep the true catalog proportions and height from ${catalogPhoto}.`);
  if (isRaisedTable(options)) {
    lines.push('This catalog table is a pub, bar, or counter table. Keep it at pub height relative to the room, taller than a dining table.');
  }
  const swatchPhoto = provider === 'xai' ? '<IMAGE_2>' : 'the third image';
  const stainPrompt = String(options.stainPrompt || '').trim();
  const stainLabel = String(options.stainLabel || '').trim();
  const stainType = String(options.stainType || '').trim();
  const stainHasChip = options.stainHasChip !== false;
  const twoTone = options.twoTone && typeof options.twoTone === 'object' ? options.twoTone : null;
  if (!isKeepShownFinish(finish)) {
    const detailFinish = twoTone && twoTone.topFinishLabel ? twoTone.topFinishLabel : finish;
    const detail = FINISH_DETAILS[detailFinish] || {
      color: `${detailFinish} color`,
      grain: `${detailFinish} grain`,
      character: `${detailFinish} character`,
    };
    const matchSwatch = stainPrompt
      ? `Keep the ${detailFinish} species grain and character.`
      : `Match ${swatchPhoto}, the finish reference swatch, for color, grain, and character.`;
    lines.push(`FINISH PRIORITY: Change the table wood and stain to ${detailFinish}. Color: ${detail.color}. Grain: ${detail.grain}. Character: ${detail.character}. ${matchSwatch} The chosen ${detailFinish} finish REPLACES the catalog photo's stain entirely. The catalog photo's color is not a reference for color when a new finish is picked. Recolor and regrain the wood. Do not keep the catalog photo wood color, grain, or stain when they differ from ${detailFinish}. Keep the exact table geometry, silhouette, base type, leg and pedestal count, and proportions from the table reference image. Change only the wood color and finish. Do not add, remove, or reshape legs, pedestals, aprons, or tops.`);
    if (twoTone) {
      const topName = String(twoTone.topLabel || twoTone.topFinishLabel || 'the chosen top finish').trim();
      const baseName = String(twoTone.baseLabel || 'the chosen base finish').trim();
      const topStainBit = twoTone.topStainPrompt ? ` ${twoTone.topStainPrompt}` : '';
      const baseBit = twoTone.basePrompt ? ` ${twoTone.basePrompt}` : '';
      lines.push(`TWO-TONE: Color the tabletop surface and edges with the chosen top finish, ${topName}.${topStainBit} Color the base with the chosen base finish, ${baseName}, including the legs, aprons, pedestal, trestle, and stretchers.${baseBit} Keep the exact table geometry, base type, and leg and pedestal count. Leave chairs, other furniture, and the room untouched.`);
    } else if (finish !== 'Painted / Two-Tone') {
      lines.push(`WHOLE PIECE: Apply the chosen ${finish} species and stain to every wood surface of the product, including the top, base, legs, aprons, trestle, pedestal, and stretchers. Remove the original two-tone or painted contrast from the catalog photo so the entire piece is one species and finish. Keep the exact table geometry, base type, and leg and pedestal count. Leave chairs, other furniture, and the room untouched.`);
    }
    if (twoTone) {
      if (twoTone.topStainPrompt) {
        const chipKind = twoTone.topStainType === 'paint' ? 'paint chip' : 'stain chip';
        lines.push(`STAIN PRIORITY: Apply ${twoTone.topStainLabel || 'the chosen top stain'} to the tabletop surface and edges only. ${twoTone.topStainPrompt} Match ${swatchPhoto}, the ${chipKind}, for tone, undertone, and depth. Keep the ${twoTone.topFinishLabel || 'top'} species grain unless the top finish is opaque paint.`);
      }
    } else if (stainPrompt) {
      if (!stainHasChip) {
        lines.push(`STAIN PRIORITY: Apply ${stainLabel || 'the chosen stain'} to the ${finish} table. ${stainPrompt} ${swatchPhoto} is the ${finish} species swatch, not a stain chip. Do not invent a color from the stain name. Keep the ${finish} species grain.`);
      } else {
        const chipKind = stainType === 'paint' ? 'paint chip' : 'stain chip';
        lines.push(`STAIN PRIORITY: Apply ${stainLabel || 'the chosen stain'} to the ${finish} table. ${stainPrompt} Match ${swatchPhoto}, the ${chipKind}, for tone, undertone, and depth. Keep the ${finish} species grain unless the finish is opaque paint.`);
      }
      lines.push(`Apply ${stainLabel || 'the chosen stain'} to every wood surface of the entire piece, including the top, base, legs, aprons, trestle, pedestal, and stretchers.`);
      if (stainType === 'paint') {
        lines.push(`This paint selection covers the whole piece in that paint. Make the top, base, legs, aprons, trestle, pedestal, and stretchers that same paint. Do not leave a stained top or a contrasting painted base.`);
      }
    }
  }
  lines.push(`Preserve every real structural feature of the catalog table's base from the catalog photo in ${catalogPhoto}, including solid wood or black metal/steel panels when present in the catalog photo.`);
  lines.push('Keep exact 3D front-to-back depth and authentic through-beam / mortise-and-tenon joinery: when a stretcher beam passes through a leg frame or panel and protrudes on the outer face, keep that exact outer-face protrusion and never flip, double, or float the end block on the inner face.');
  lines.push(`Keep straight, rigid, true-perspective stretcher/beam, apron, and leg geometry matching the catalog photo in ${catalogPhoto}, with aligned axes and zero warping, bending, or sagging.`);
  lines.push(`Strip only the catalog photo's white or studio backdrop from genuinely open negative space in ${catalogPhoto}, especially inside every open space, cutout, open trestle frame, between table legs, and around pedestals and stretchers, so the customer's actual floor, rug, baseboard, and room show through naturally.`);
  if (isKeepShownFinish(finish)) {
    lines.push(provider === 'xai'
      ? 'Keep the wood species, grain, and stain finish shown on the table in <IMAGE_1>.'
      : 'Keep the wood species, grain, and stain finish shown on the table in the second image.');
  } else {
    if (twoTone) {
      lines.push(`Apply the two-tone finish described above. Color the tabletop surface and edges with ${twoTone.topLabel || twoTone.topFinishLabel || 'the chosen top finish'}. Color the base, including the legs, aprons, pedestal, trestle, and stretchers, with ${twoTone.baseLabel || 'the chosen base finish'}. The wood species applies ONLY to the table.`);
    } else {
      lines.push(`Apply the ${finish} finish described above to every wood surface of the table, including the top, base, legs, aprons, trestle, pedestal, and stretchers. The wood species applies ONLY to the table.`);
    }
  }
  lines.push('Match the room lighting, shadows, and floor perspective.');
  lines.push(chairInstruction());
  lines.push(`The room photo in ${roomPhoto} must stay pixel-faithful everywhere outside the table and its contact shadow. Never recolor, retexture, or replace floors, walls, baseboards, rugs, or decor.`);
  lines.push('Keep the rest of the room as it is. Do not add extra tables.');
  lines.push('Do not keep, add, or alter any people. If people appear, remove them and show only the room.');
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

export function buildEditPayload({ model, prompt, roomDataUrl, tableDataUrl, swatchDataUrl }) {
  const images = [
    { url: roomDataUrl },
    { url: tableDataUrl },
  ];
  if (swatchDataUrl) images.push({ url: swatchDataUrl });
  return {
    model,
    prompt,
    images,
    n: 1,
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

function blobFromDataUrl(dataUrl) {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return null;
  return { blob: new Blob([parsed.bytes], { type: parsed.mime }), mime: parsed.mime };
}

function wantsInputFidelity(model) {
  return model === 'gpt-image-1' || model === 'gpt-image-1.5';
}

function resolveOpenAIQuality(quality, env) {
  const requested = String(quality || '').trim();
  if (requested) return requested;
  const fromEnv = String(env?.OPENAI_IMAGE_QUALITY || '').trim();
  return fromEnv || DEFAULT_OPENAI_QUALITY;
}

function resolveInputFidelity(model, env, finishLabel) {
  const override = String(env?.OPENAI_INPUT_FIDELITY || '').trim();
  const keepShown = isKeepShownFinish(finishLabel);
  if (!keepShown) {
    if (override) return 'low';
    if (wantsInputFidelity(String(model || ''))) return 'low';
    return '';
  }
  if (override) return override;
  if (wantsInputFidelity(String(model || ''))) return 'high';
  return '';
}

export function buildOpenAIForm({ model, prompt, roomDataUrl, tableDataUrl, swatchDataUrl, quality, env, finishLabel } = {}) {
  const room = blobFromDataUrl(roomDataUrl);
  const table = blobFromDataUrl(tableDataUrl);
  if (!room || !table) return null;
  const form = new FormData();
  form.append('model', model);
  form.append('image[]', room.blob, 'room.jpg');
  form.append('image[]', table.blob, `table.${extFor(table.mime)}`);
  if (swatchDataUrl) {
    const swatch = blobFromDataUrl(swatchDataUrl);
    if (!swatch) return null;
    form.append('image[]', swatch.blob, `swatch.${extFor(swatch.mime)}`);
  }
  form.append('prompt', prompt);
  form.append('n', '1');
  form.append('output_format', 'jpeg');
  form.append('quality', resolveOpenAIQuality(quality, env));
  const fidelity = resolveInputFidelity(model, env, finishLabel);
  if (fidelity) form.append('input_fidelity', fidelity);
  return form;
}

function readB64(payload) {
  const row = payload?.data?.[0] || payload?.images?.[0] || payload;
  const raw = row?.b64_json || row?.b64 || payload?.b64_json || '';
  if (typeof raw === 'string' && raw.trim()) return raw.replace(/\s/g, '');
  return '';
}

function clipDebug(value, max = 240) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

function mapUpstreamCode(status, upstreamCode, upstreamType) {
  const blob = `${upstreamCode} ${upstreamType}`.toLowerCase();
  if (status === 403 || /verif|access|permission|organization/.test(blob)) return 'model_access';
  if (status === 400 || /invalid/.test(blob)) return 'invalid_param';
  if (status === 429 || status === 402 || /quota|rate_limit|billing|insufficient_quota|payment/.test(blob)) return 'quota';
  return 'upstream';
}

async function readUpstreamError(res) {
  let payload = null;
  try { payload = await res.json(); } catch { payload = null; }
  const err = payload?.error && typeof payload.error === 'object' ? payload.error : {};
  return {
    upstreamStatus: res.status,
    upstreamType: clipDebug(err.type),
    upstreamCode: clipDebug(err.code),
    upstreamMessage: clipDebug(err.message || payload?.message || ''),
  };
}

async function postEdit(fetchImpl, url, init, timeoutMs, meta) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      const upstream = await readUpstreamError(res);
      const debug = {
        provider: meta.provider,
        model: meta.model,
        ...upstream,
      };
      console.error('[visualize]', debug);
      return {
        ok: false,
        status: 502,
        code: mapUpstreamCode(upstream.upstreamStatus, upstream.upstreamCode, upstream.upstreamType),
        error: UPSTREAM,
        debug,
      };
    }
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
    const model = String(input.model || env.OPENAI_IMAGE_MODEL || DEFAULT_OPENAI_MODEL).trim() || DEFAULT_OPENAI_MODEL;
    const quality = resolveOpenAIQuality(input.quality, env);
    const prompt = finishPrompt(input.finishLabel, input.note, {
      provider: 'openai',
      tableTitle: input.tableTitle,
      tableHandle: input.tableHandle,
      stainLabel: input.stainLabel,
      stainPrompt: input.stainPrompt,
      stainType: input.stainType,
      stainHasChip: input.stainHasChip,
      twoTone: input.twoTone,
    });
    const form = buildOpenAIForm({
      model,
      prompt,
      roomDataUrl: input.roomDataUrl,
      tableDataUrl: input.tableDataUrl,
      swatchDataUrl: isKeepShownFinish(input.finishLabel) ? '' : input.swatchDataUrl,
      quality,
      env,
      finishLabel: input.finishLabel,
    });
    if (!form) return { ok: false, status: 502, code: 'invalid_response', error: UPSTREAM };
    const result = await postEdit(fetchImpl, `${base}/v1/images/edits`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}` },
      body: form,
    }, timeoutMs, { provider: 'openai', model });
    return result.ok ? { ...result, prompt, model, quality } : result;
  }

  const key = String(env?.XAI_API_KEY || '').trim();
  if (!key) return { ok: false, status: 503, code: 'not_configured', error: MISSING_KEY };
  const base = String(env.XAI_API_BASE || DEFAULT_XAI_BASE).replace(/\/+$/, '');
  const model = String(env.XAI_IMAGE_MODEL || DEFAULT_XAI_MODEL).trim() || DEFAULT_XAI_MODEL;
  const quality = resolveOpenAIQuality(input.quality, env);
  const prompt = finishPrompt(input.finishLabel, input.note, {
    provider: 'xai',
    tableTitle: input.tableTitle,
    tableHandle: input.tableHandle,
    stainLabel: input.stainLabel,
    stainPrompt: input.stainPrompt,
    stainType: input.stainType,
    stainHasChip: input.stainHasChip,
    twoTone: input.twoTone,
  });
  const payload = buildEditPayload({
    model,
    prompt,
    roomDataUrl: input.roomDataUrl,
    tableDataUrl: input.tableDataUrl,
    swatchDataUrl: isKeepShownFinish(input.finishLabel) ? '' : input.swatchDataUrl,
  });
  const result = await postEdit(fetchImpl, `${base}/v1/images/edits`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  }, timeoutMs, { provider: 'xai', model });
  return result.ok ? { ...result, prompt, payload, model, quality } : result;
}
