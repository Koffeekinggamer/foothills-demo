/** See It in My Space step state: Photo, Table, Wood, Generate. */

export const STEPS = ['photo', 'table', 'wood', 'generate'];

const TYPE_ERROR = 'Please choose a JPEG, PNG, WebP, or HEIC photo of your room.';
const SIZE_ERROR = 'That photo is too large. Please choose a smaller photo.';
const TIMEOUT_ERROR = 'The preview took too long. Please try again.';
const UPSTREAM_ERROR = 'We could not generate that preview. Please try again, or call (864) 457-2400.';
const TURNSTILE_ERROR = 'We could not verify that submission. Please try again, or call the store at (864) 457-2400.';
const ROOM_PHOTO_ERROR = "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used.";

export function createFlowState({ handles = [], product = '' } = {}) {
  const allowed = handles.filter(Boolean);
  const wanted = String(product || '').toLowerCase();
  const table = allowed.includes(wanted) ? wanted : '';
  return {
    step: 'photo',
    reached: 'photo',
    photoReady: false,
    table,
    finish: 'as-shown',
    stain: 'natural',
    rendering: false,
    hasPreview: false,
    error: null,
  };
}

export function canAdvance(state) {
  if (!state) return false;
  if (state.step === 'photo') return !!state.photoReady;
  if (state.step === 'table') return !!state.table;
  if (state.step === 'wood') return !!state.finish;
  return !!state.photoReady && !!state.table && !!state.finish;
}

export function markPhotoReady(state) {
  return { ...state, photoReady: true, error: null };
}

export function selectTable(state, handle) {
  const table = String(handle || '');
  if (!table) return state;
  return { ...state, table, finish: 'as-shown', stain: 'natural', error: null };
}

export function selectFinish(state, finishId, offered = ['as-shown']) {
  const id = String(finishId || 'as-shown');
  const allowed = offered.includes(id) ? id : 'as-shown';
  const stain = allowed === state.finish ? (state.stain || 'natural') : 'natural';
  return { ...state, finish: allowed, stain, error: null };
}

export function selectStain(state, stainId, offered = ['natural']) {
  const id = String(stainId || 'natural');
  const allowed = offered.includes(id) ? id : 'natural';
  return { ...state, stain: allowed, error: null };
}

export function goToStep(state, step) {
  if (!STEPS.includes(step)) return state;
  const order = STEPS.indexOf(step);
  const reached = STEPS.indexOf(state.reached || 'photo');
  if (order > 0 && !state.photoReady) return state;
  if (order > 1 && !state.table) return state;
  if (order > reached + 1) return state;
  const nextReached = order > reached ? step : (state.reached || 'photo');
  return { ...state, step, reached: nextReached, error: null };
}

export function startRender(state) {
  return { ...state, step: 'generate', reached: 'generate', rendering: true, error: null };
}

export function markRenderReady(state) {
  return { ...state, rendering: false, hasPreview: true, error: null };
}

export function markRenderFailed(state, error) {
  return { ...state, rendering: false, error: error || classifyVisualizerError({ status: 502 }) };
}

export function tryAnotherWood(state, finishId, offered = ['as-shown']) {
  const next = selectFinish(state, finishId, offered);
  return startRender({ ...next, hasPreview: state.hasPreview });
}

export function progressCopy(elapsedMs) {
  const seconds = Math.max(0, Math.floor(Number(elapsedMs) / 1000) || 0);
  let stage = 'Preparing your photo and table.';
  if (seconds >= 8 && seconds < 20) stage = 'Placing the table in your room.';
  else if (seconds >= 20 && seconds < 35) stage = 'Matching wood, light, and shadows.';
  else if (seconds >= 35) stage = 'Still working on your preview.';
  const elapsed = seconds === 1 ? '1 second elapsed.' : `${seconds} seconds elapsed.`;
  return `${stage} This preview usually takes 35 to 40 seconds. ${elapsed}`;
}

const LIMIT_NOTICE_CODES = new Set([
  'daily_cap',
  'quota_paused',
  'visitor_cap',
  'budget',
  'prefix_cap',
  'daily_limit',
]);

export function visualizerFailureUi({ status, needsLead, code } = {}) {
  if (needsLead || code === 'needs_lead') return { phase: 'gated', retry: false };
  if (LIMIT_NOTICE_CODES.has(code)) return { phase: 'limited', retry: false };
  if (status === 429 && !code) return { phase: 'limited', retry: false };
  return { phase: 'error', retry: true };
}

export function classifyVisualizerError({ status, error, code, aborted, timedOut, kind } = {}) {
  if (kind === 'type') return { retry: false, message: TYPE_ERROR };
  if (kind === 'size') return { retry: false, message: SIZE_ERROR };
  if (aborted) return { retry: true, message: 'Preview cancelled. You can generate it again when you are ready.' };
  if (timedOut || code === 'timeout' || status === 504) return { retry: true, message: TIMEOUT_ERROR };
  if (LIMIT_NOTICE_CODES.has(code)) {
    return { retry: false, message: String(error || '') || UPSTREAM_ERROR };
  }
  const text = String(error || '');
  if (/verify that submission/i.test(text) || /turnstile/i.test(text)) {
    return { retry: true, message: text || TURNSTILE_ERROR };
  }
  if (/too large/i.test(text)) return { retry: false, message: text || SIZE_ERROR };
  if (/JPEG, PNG, WebP, or HEIC/i.test(text) || /JPEG, PNG, or WebP/i.test(text)) return { retry: false, message: text || TYPE_ERROR };
  if (text === ROOM_PHOTO_ERROR) return { retry: false, message: ROOM_PHOTO_ERROR };
  if (status === 400 && text) return { retry: true, message: text };
  if (status === 400) return { retry: true, message: TURNSTILE_ERROR };
  if (text && /[.!]/.test(text) && text.length > 24) return { retry: true, message: text };
  return { retry: true, message: UPSTREAM_ERROR };
}
