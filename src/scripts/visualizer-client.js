/* See It in My Space: room photo, table picker, wood, preview, and lead gate. */
import {
  JPEG_QUALITY,
  MAX_UPLOAD_BYTES,
  fitLongEdge,
  isAllowedPhotoType,
  nextFitPass,
  orientationDrawParams,
  orientedSize,
  photoErrorMessage,
  readJpegOrientation,
  readJpegSize,
  shouldApplyExif,
  shouldLoadHeicConverter,
} from '../data/visualizer-photo.mjs';
import {
  canAdvance,
  classifyVisualizerError,
  visualizerFailureUi,
  createFlowState,
  goToStep,
  markPhotoReady,
  markRenderFailed,
  markRenderReady,
  progressCopy,
  selectFinish,
  selectStain,
  selectTable as selectTableState,
  startRender,
} from '../data/visualizer-flow.mjs';
import {
  PREPARING_COPY,
  WOOD_PICK_DEBOUNCE_MS,
  createRenderGate,
  finishRender,
  noteWoodPick,
  planRender,
  tokenIsFresh,
} from '../data/visualizer-render.mjs';
import { WOOD_FINISHES } from '../data/visualizer.mjs';
import { NATURAL_STAIN_ID, isWalnutSpecies, stainById, stainsForSpecies } from '../data/table-stains.mjs';
import {
  TWO_TONE_ID,
  baseHex,
  choiceHex,
  defaultTwoToneChoice,
  topDisplayLabel,
  isTwoToneFinish,
  topSpeciesIds,
  twoToneLine,
  baseChoiceLabel,
} from '../data/visualizer-two-tone.mjs';
import { durationBucket, entrySource, renderFailureReason, trackEvent, trackTwoToneSelected } from '../data/analytics.mjs';

const TWO_TONE_FINISH_ID = TWO_TONE_ID;

const FINISH_LABEL = Object.fromEntries(WOOD_FINISHES.map((row) => [row.id, row.label]));
const RENDER_TIMEOUT_MS = 70_000;

export function bootVisualizer() {
  const root = document.querySelector('[data-visualizer]');
  if (!root || root.getAttribute('data-viz-ready') === 'true') return;
  root.setAttribute('data-viz-ready', 'true');

  const track = (name, params) => trackEvent(name, params, window);
  let lastWoodKey = '';
  // One wood_selected per distinct wood + stain choice (a swatch click can also fire the input change).
  function trackWoodSelected() {
    const wood = currentFinish();
    const stain = currentStain() || NATURAL_STAIN_ID;
    const key = slug() + '|' + wood + '|' + stain;
    if (key === lastWoodKey) return;
    lastWoodKey = key;
    track('wood_selected', {
      product_slug: slug(),
      wood,
      stain,
      is_two_tone: isTwoToneFinish(wood),
    });
  }
  const slug = () => (selected && selected.handle) || '';
  let compareTrackedForRender = 0;
  let renderCount = 0;
  let catalog = [];
  try { catalog = JSON.parse((root.querySelector('[data-viz-catalog]') || {}).textContent || '[]'); } catch (e) { catalog = []; }
  const byHandle = {};
  catalog.forEach(function (row) { byHandle[row.handle] = row; });
  const handles = catalog.map(function (row) { return row.handle; });

  let base = root.getAttribute('data-base') || '/';
  if (base.slice(-1) !== '/') base += '/';
  const params = new URLSearchParams(window.location.search);
  let flow = createFlowState({ handles: handles, product: params.get('product') || '' });
  track('visualizer_open', {
    entry_source: entrySource({ search: window.location.search, referrer: document.referrer, origin: window.location.origin }),
  });
  let photo = null;
  let photoCheckSeq = 0;
  let lastRenderedFinish = '';
  let lastRenderedStain = '';
  let lastRenderedTop = '';
  let lastRenderedTopStain = '';
  let lastRenderedBase = '';
  let pendingPick = '';
  let pendingStain = '';
  let pendingTop = '';
  let pendingTopStain = '';
  let pendingBase = '';
  let twoToneTouched = false;
  let lastTwoToneEventKey = '';
  let photoMustAccept = false;
  const previewUi = { phase: 'idle', message: '', needsLead: false, retry: false, leadGate: false };
  const WAIT_HINT = 'This usually takes 35 to 40 seconds.';
  const LEAD_GATE_COPY = 'Fill out the information below to receive your hi-res image and 5 more previews.';
  const ROOM_PHOTO_ERROR = "Please upload a photo of the room where the table will go, with the floor visible. Photos of people can't be used.";
  let selected = flow.table ? (byHandle[flow.table] || null) : null;
  if (selected) track('product_selected', { product_slug: selected.handle, category: 'dining-tables', entry_source: 'product_page' });
  let previewClean = '';
  let previewMime = 'image/jpeg';
  let abort = null;
  let progressTimer = 0;
  let renderStarted = 0;
  const filters = { shape: '', base: '', style: '', query: '' };

  const fileInput = root.querySelector('#viz-photo');
  const cameraFile = root.querySelector('#viz-camera-capture');
  const takeBtn = root.querySelector('[data-viz-take]');
  const uploadBtn = root.querySelector('[data-viz-upload]');
  const cameraNote = root.querySelector('[data-viz-camera-note]');
  const cameraModal = root.querySelector('[data-viz-camera]');
  const cameraVideo = root.querySelector('[data-viz-camera-video]');
  const cameraShot = root.querySelector('[data-viz-camera-shot]');
  const cameraShutter = root.querySelector('[data-viz-camera-shutter]');
  const cameraRetake = root.querySelector('[data-viz-camera-retake]');
  const cameraUse = root.querySelector('[data-viz-camera-use]');
  const cameraClose = root.querySelector('[data-viz-camera-close]');
  let cameraStream = null;
  let cameraBlob = null;
  const drop = root.querySelector('[data-viz-drop]');
  const idle = root.querySelector('[data-viz-idle]');
  const thumb = root.querySelector('[data-viz-thumb]');
  const thumbImg = root.querySelector('[data-viz-thumb-img]');
  const photoError = root.querySelector('[data-viz-photo-error]');
  const photoReject = root.querySelector('[data-viz-photo-reject]');
  const photoRejectText = root.querySelector('[data-viz-photo-reject-text]');
  const changeBtn = root.querySelector('[data-viz-change]');
  const titleEl = root.querySelector('[data-viz-title]');
  const linkEl = root.querySelector('[data-viz-product-link]');
  const selectedImg = root.querySelector('[data-viz-selected-img]') || root.querySelector('[data-viz-selected] img');
  const woodSelectedImg = root.querySelector('[data-viz-wood-img]') || root.querySelector('[data-viz-wood-selected] img');
  const woodTitleEl = root.querySelector('[data-viz-wood-title]');
  const noteEl = root.querySelector('#viz-note');
  const generateBtn = root.querySelector('[data-viz-generate]');
  const changeWoodBtn = root.querySelector('[data-viz-change-wood]');
  const cancelBtn = root.querySelector('[data-viz-cancel]');
  const retryBtn = root.querySelector('[data-viz-retry]');
  const statusEl = root.querySelector('[data-viz-status]');
  const progressEl = root.querySelector('[data-viz-progress]');
  const elapsedEl = root.querySelector('[data-viz-elapsed]');
  const previewWrap = root.querySelector('[data-viz-preview]');
  const previewAside = root.querySelector('[data-viz-preview-aside]');
  const previewWait = root.querySelector('[data-viz-preview-wait]');
  const roomStill = root.querySelector('[data-viz-room-still]');
  const waitCopy = root.querySelector('[data-viz-wait-copy]');
  const renderEl = root.querySelector('[data-viz-render]');
  const renderPhoto = root.querySelector('[data-viz-render-photo]');
  const renderCopy = root.querySelector('[data-viz-render-copy]');
  const keepSwatch = root.querySelector('[data-viz-keep-swatch]');
  const beforeImg = root.querySelector('[data-viz-before]');
  const canvas = root.querySelector('[data-viz-canvas]');
  const toggleBtn = root.querySelector('[data-viz-toggle]');
  const slider = root.querySelector('[data-viz-slider]');
  const afterPane = root.querySelector('[data-viz-after]');
  const compareRange = root.querySelector('[data-viz-compare]');
  const leadCard = root.querySelector('[data-viz-lead]');
  const leadForm = root.querySelector('[data-viz-lead-form]');
  const leadStatus = root.querySelector('[data-viz-lead-status]');
  const unlock = root.querySelector('[data-viz-unlock]');
  const cleanImg = root.querySelector('[data-viz-clean]');
  const download = root.querySelector('[data-viz-download]');
  const searchEl = root.querySelector('[data-viz-search]');
  const countEl = root.querySelector('[data-viz-count]');
  const emptyEl = root.querySelector('[data-viz-empty]');
  const dockBtn = root.querySelector('[data-viz-dock-primary]');
  const dock = root.querySelector('[data-viz-dock]');
  const summaryTable = root.querySelector('[data-viz-summary-table]');
  const summaryWood = root.querySelector('[data-viz-summary-wood]');
  const summaryTopRow = root.querySelector('[data-viz-summary-top-row]');
  const summaryTop = root.querySelector('[data-viz-summary-top]');
  const summaryBaseRow = root.querySelector('[data-viz-summary-base-row]');
  const summaryBase = root.querySelector('[data-viz-summary-base]');
  const retryWoods = root.querySelector('[data-viz-retry-woods]');
  const remainingEl = root.querySelector('[data-viz-remaining]');
  const rerenderEl = root.querySelector('[data-viz-rerender]');
  const rerenderCopy = root.querySelector('[data-viz-rerender-copy]');
  const rerenderElapsed = root.querySelector('[data-viz-rerender-elapsed]');
  const generateHint = root.querySelector('[data-viz-generate-hint]') || root.querySelector('[data-step="generate"] > .muted');
  const gatePanel = root.querySelector('[data-viz-gate]');
  const gateMessage = root.querySelector('[data-viz-gate-message]');
  const limitNotice = root.querySelector('[data-viz-limit]');
  const limitMessage = root.querySelector('[data-viz-limit-message]');
  const leadTitle = root.querySelector('[data-viz-lead-title]');
  const leadCopy = root.querySelector('[data-viz-lead-copy]');
  const leadSubmit = root.querySelector('[data-viz-lead-submit]');
  const turnstileSlot = root.querySelector('[data-viz-render-turnstile]');
  const turnstileHint = root.querySelector('[data-viz-turnstile-hint]');
  let turnstileReady = false;
  let turnstileShown = false;
  let pendingGenerate = null;
  let tokenWatch = 0;
  let renderGate = createRenderGate();
  let woodPickTimer = 0;
  let pendingWood = '';
  let restartAfterAbort = false;

  function asset(path) {
    return base + String(path || '').replace(/^\//, '');
  }

  function generateScope() {
    return root.querySelector('[data-viz-render-turnstile]') || root.querySelector("[data-step='generate']");
  }

  function photoTurnstileScope() {
    return root.querySelector('[data-viz-photo-turnstile]') || root.querySelector("[data-step='photo']");
  }

  function photoTurnstileToken() {
    return turnstileToken(photoTurnstileScope());
  }

  async function waitForPhotoTurnstile() {
    ensureTurnstile(photoTurnstileScope());
    const widget = photoTurnstileScope() && photoTurnstileScope().querySelector('[data-turnstile][data-action="room_visualizer_photo"]');
    if (!widget) return '';
    const started = Date.now();
    while (Date.now() - started < 20000) {
      const token = photoTurnstileToken();
      if (token) return token;
      await new Promise(function (resolve) { window.setTimeout(resolve, 150); });
    }
    return photoTurnstileToken();
  }

  function generateHoneypotScope() {
    return root.querySelector("[data-step='generate']");
  }

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.hidden = !msg;
    statusEl.textContent = msg || '';
    statusEl.classList.toggle('is-error', !!isError);
  }

  function remainingCopy(remaining) {
    const count = Number(remaining);
    if (!Number.isFinite(count) || count <= 0) return '';
    return count === 1 ? '1 preview left' : count + ' previews left';
  }

  function showRemaining(remaining, unlocked) {
    if (!remainingEl) return;
    const count = Number(remaining);
    const copy = unlocked && count === 0 ? 'No previews left today' : (unlocked ? remainingCopy(remaining) : '');
    remainingEl.hidden = !copy;
    remainingEl.textContent = copy;
  }

  function showPhotoError(msg) {
    if (!photoError) return;
    photoError.hidden = !msg;
    photoError.textContent = msg || '';
    if (fileInput) fileInput.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }

  function setPhotoRejected(rejected) {
    if (thumb) thumb.classList.toggle('is-rejected', !!rejected);
    if (photoReject) photoReject.hidden = !rejected;
    if (photoRejectText && rejected) photoRejectText.textContent = ROOM_PHOTO_ERROR;
    if (changeBtn) {
      changeBtn.classList.toggle('btn--secondary', !rejected);
    }
    if (fileInput) fileInput.setAttribute('aria-invalid', rejected ? 'true' : 'false');
    if (rejected) {
      showPhotoError('');
      photoMustAccept = true;
      flow = { ...flow, photoReady: false };
      syncStepUi(false);
    }
  }

  function currentFinish() {
    const picked = root.querySelector('input[name="finish"]:checked');
    return picked ? picked.value : 'as-shown';
  }

  function currentTop() {
    const picked = root.querySelector('input[name="top"]:checked');
    return picked ? picked.value : '';
  }

  function currentTopStain() {
    const picked = root.querySelector('input[name="top-stain"]:checked');
    return picked ? picked.value : NATURAL_STAIN_ID;
  }

  function currentBase() {
    const picked = root.querySelector('input[name="base"]:checked');
    return picked ? picked.value : 'black';
  }

  function currentStain() {
    if (currentFinish() === 'as-shown') return '';
    if (isTwoToneFinish(currentFinish())) return currentTopStain() || NATURAL_STAIN_ID;
    const picked = root.querySelector('input[name="stain"]:checked');
    return picked ? picked.value : NATURAL_STAIN_ID;
  }

  function offeredTopSpecies() {
    return topSpeciesIds(selected && selected.finishes ? selected.finishes : []);
  }

  function applyTwoToneDefaults() {
    const choice = defaultTwoToneChoice(selected && selected.finishes ? selected.finishes : [], selected && selected.wood);
    const topInput = root.querySelector('input[name="top"][value="' + choice.top + '"]');
    if (topInput && !topInput.disabled) topInput.checked = true;
    const stainInput = root.querySelector('input[name="top-stain"][value="' + choice.topStain + '"]');
    if (stainInput) stainInput.checked = true;
    const baseInput = root.querySelector('input[name="base"][value="' + choice.base + '"]');
    if (baseInput) baseInput.checked = true;
    twoToneTouched = false;
  }

  function syncTwoTone() {
    const panel = root.querySelector('[data-viz-two-tone]');
    const on = isTwoToneFinish(currentFinish());
    if (panel) panel.hidden = !on;
    if (!on) return;
    const tops = offeredTopSpecies();
    root.querySelectorAll('[data-top-id]').forEach(function (label) {
      const id = label.getAttribute('data-top-id');
      const allowed = tops.indexOf(id) !== -1;
      label.hidden = !allowed;
      const input = label.querySelector('input');
      if (input) input.disabled = limitActive() || !allowed;
    });
    let top = currentTop();
    if (tops.indexOf(top) === -1) {
      applyTwoToneDefaults();
      top = currentTop();
    }
    const offeredStains = stainsForSpecies(top);
    root.querySelectorAll('[data-top-stain-id]').forEach(function (label) {
      const id = label.getAttribute('data-top-stain-id');
      const allowed = offeredStains.indexOf(id) !== -1;
      label.hidden = !allowed;
      const input = label.querySelector('input');
      if (input) input.disabled = limitActive() || !allowed;
    });
    const topStainChecked = root.querySelector('input[name="top-stain"]:checked');
    if (!topStainChecked || topStainChecked.disabled) {
      const natural = root.querySelector('input[name="top-stain"][value="natural"]');
      if (natural && !natural.disabled) natural.checked = true;
    }
    root.querySelectorAll('[data-base-id]').forEach(function (label) {
      const input = label.querySelector('input');
      if (input) input.disabled = limitActive();
    });
    const previewCombo = root.querySelector('[data-viz-two-tone-preview]');
    if (previewCombo) previewCombo.disabled = limitActive();
    const naturalChip = root.querySelector('[data-viz-top-stain-chip="natural"]');
    if (naturalChip && top) {
      naturalChip.src = asset('swatches/' + top + '.webp');
      naturalChip.alt = (FINISH_LABEL[top] || top) + ' Natural stain chip';
    }
    const line = root.querySelector('[data-viz-two-tone-line]');
    if (line) line.textContent = twoToneLine(currentTop(), currentTopStain(), currentBase());
    const chip = root.querySelector('[data-viz-two-tone-chip]');
    if (chip) {
      chip.style.setProperty('--viz-top', choiceHex(currentTop(), currentTopStain()));
      chip.style.setProperty('--viz-base', baseHex(currentBase()));
    }
  }

  function twoToneFields() {
    if (!isTwoToneFinish(currentFinish())) return {};
    return {
      top: currentTop(),
      topStain: currentTopStain() || NATURAL_STAIN_ID,
      base: currentBase() || 'black',
    };
  }

  function topFinishId(top, topStain) {
    const species = String(top || '').trim();
    const stain = String(topStain || NATURAL_STAIN_ID).trim() || NATURAL_STAIN_ID;
    if (!species) return '';
    return stain === NATURAL_STAIN_ID ? species : species + ':' + stain;
  }

  function trackCurrentTwoTone() {
    if (!isTwoToneFinish(currentFinish())) return;
    const top = currentTop();
    const topStain = currentTopStain() || NATURAL_STAIN_ID;
    const base = currentBase() || 'black';
    if (!top || !base) return;
    const key = slug() + '|' + top + '|' + topStain + '|' + base;
    if (key === lastTwoToneEventKey) return;
    lastTwoToneEventKey = key;
    trackTwoToneSelected({
      top: topFinishId(top, topStain),
      base: base,
      productSlug: slug(),
    }, window);
  }

  function syncStains(speciesId) {
    const field = root.querySelector('[data-viz-stain]');
    const offered = stainsForSpecies(speciesId);
    const twoTone = isTwoToneFinish(speciesId);
    const show = speciesId && speciesId !== 'as-shown' && !twoTone && offered.length > 1;
    if (field) field.hidden = !show;
    if (twoTone) {
      if (!twoToneTouched) applyTwoToneDefaults();
      syncTwoTone();
    } else {
      const panel = root.querySelector('[data-viz-two-tone]');
      if (panel) panel.hidden = true;
    }
    const natural = root.querySelector('input[name="stain"][value="natural"]');
    root.querySelectorAll('[data-stain-id]').forEach(function (label) {
      const id = label.getAttribute('data-stain-id');
      const on = show && offered.indexOf(id) !== -1;
      label.hidden = !on;
      const input = label.querySelector('input');
      if (input) input.disabled = limitActive() || !on;
    });
    const checked = root.querySelector('input[name="stain"]:checked');
    if (!checked || checked.disabled) {
      if (natural && !natural.disabled) natural.checked = true;
      flow = selectStain(flow, NATURAL_STAIN_ID, offered.length ? offered : [NATURAL_STAIN_ID]);
    } else {
      flow = selectStain(flow, checked.value, offered);
    }
    const naturalChip = root.querySelector('[data-viz-stain-chip="natural"]');
    if (naturalChip && show) {
      naturalChip.src = asset('swatches/' + speciesId + '.webp');
      naturalChip.alt = (FINISH_LABEL[speciesId] || speciesId) + ' Natural stain chip';
    }
  }

  function choiceKey() {
    const finish = currentFinish();
    if (isTwoToneFinish(finish)) {
      return finish + '|' + currentTop() + '|' + (currentTopStain() || NATURAL_STAIN_ID) + '|' + (currentBase() || 'black');
    }
    return finish + '|' + (finish === 'as-shown' ? '' : (currentStain() || NATURAL_STAIN_ID));
  }

  function turnstileToken(scope) {
    const field = (scope || root).querySelector("[name='cf-turnstile-response']");
    return field ? field.value : '';
  }

  function resetTurnstile(scope) {
    const el = (scope || root).querySelector('[data-turnstile]');
    const id = el && el.getAttribute('data-widget-id');
    if (id && window.turnstile) window.turnstile.reset(id);
    if (!scope || scope === generateScope() || (scope.querySelector && scope.querySelector('[data-action="room_visualizer"]'))) {
      markTurnstileReady(!generateWidget());
    }
  }

  function turnstileNodes(scope) {
    if (!scope) return [];
    if (scope.hasAttribute && scope.hasAttribute('data-turnstile')) return [scope];
    return Array.prototype.slice.call(scope.querySelectorAll('[data-turnstile]'));
  }

  function generateWidget() {
    const scope = generateScope();
    return scope ? scope.querySelector('[data-turnstile][data-action="room_visualizer"]') : null;
  }

  function currentRenderToken() {
    const token = turnstileToken(generateScope());
    if (!token) return '';
    if (renderGate.tokenIssuedAt && !tokenIsFresh(renderGate.tokenIssuedAt, Date.now())) return '';
    return token;
  }

  function markTurnstileReady(ready) {
    turnstileReady = !!ready;
    if (turnstileReady && !renderGate.tokenIssuedAt) renderGate.tokenIssuedAt = Date.now();
    if (!turnstileReady) renderGate.tokenIssuedAt = 0;
    updateDock();
    if (turnstileReady && pendingGenerate !== null) {
      const finish = pendingGenerate === true ? currentFinish() : pendingGenerate;
      pendingGenerate = null;
      requestPreview(finish);
    }
  }

  function syncTurnstileReady() {
    const widget = generateWidget();
    if (!widget) {
      markTurnstileReady(true);
      return;
    }
    markTurnstileReady(!!currentRenderToken() || !generateWidget());
  }

  function watchTurnstileToken() {
    if (tokenWatch) return;
    tokenWatch = window.setInterval(function () {
      ensureTurnstile(generateScope());
      const token = currentRenderToken();
      if (token && !turnstileReady) markTurnstileReady(true);
      if (!token && generateWidget() && renderGate.tokenIssuedAt && !tokenIsFresh(renderGate.tokenIssuedAt, Date.now())) {
        markTurnstileReady(false);
        remountTurnstile(generateWidget());
      } else if (!token && turnstileReady && generateWidget()) markTurnstileReady(false);
    }, 200);
  }

  function renderTurnstileNode(el) {
    if (!window.turnstile || !el || el.getAttribute('data-widget-id')) return;
    const sitekey = el.getAttribute('data-sitekey');
    if (!sitekey) return;
    let size = el.getAttribute('data-size') || 'flexible';
    if (size === 'flexible' && el.getBoundingClientRect().width < 300) size = 'compact';
    const opts = { sitekey: sitekey, size: size };
    const action = el.getAttribute('data-action');
    const theme = el.getAttribute('data-theme');
    const appearance = el.getAttribute('data-appearance');
    if (action) opts.action = action;
    if (theme) opts.theme = theme;
    if (appearance) opts.appearance = appearance;
    if (el.getAttribute('data-action') === 'room_visualizer') {
      opts.callback = function () {
        renderGate.tokenIssuedAt = Date.now();
        markTurnstileReady(true);
      };
      opts['expired-callback'] = function () {
        markTurnstileReady(false);
        remountTurnstile(generateWidget());
      };
      opts['error-callback'] = function () { markTurnstileReady(false); };
      opts['timeout-callback'] = function () {
        markTurnstileReady(false);
        remountTurnstile(generateWidget());
      };
    }
    const id = window.turnstile.render(el, opts);
    if (id) el.setAttribute('data-widget-id', String(id));
    if (el.getAttribute('data-action') === 'room_visualizer') syncTurnstileReady();
  }

  function ensureTurnstile(scope) {
    turnstileNodes(scope).forEach(renderTurnstileNode);
  }

  function remountTurnstile(scope) {
    if (!scope) return;
    if (scope === generateScope() || (scope.getAttribute && scope.getAttribute('data-action') === 'room_visualizer') || (scope.querySelector && scope.querySelector('[data-action="room_visualizer"]'))) {
      markTurnstileReady(!generateWidget());
    }
    if (window.turnstile) {
      turnstileNodes(scope).forEach(function (el) {
        const id = el.getAttribute('data-widget-id');
        if (!id) return;
        try { window.turnstile.remove(id); } catch (e) {}
        el.removeAttribute('data-widget-id');
        el.replaceChildren();
      });
    }
    ensureTurnstile(scope);
    watchTurnstileToken();
  }

  function honeypotValue(scope) {
    const field = (scope || root).querySelector("[name='company_website']");
    return field ? field.value : '';
  }

  function offeredFinishes() {
    return (selected && selected.finishes && selected.finishes.length) ? selected.finishes : ['as-shown'];
  }

  function syncFinishes(ids) {
    const allowed = {};
    (ids && ids.length ? ids : ['as-shown']).forEach(function (id) { allowed[id] = true; });
    const keep = root.querySelector('input[name="finish"][value="as-shown"]');
    const checked = root.querySelector('input[name="finish"]:checked');
    root.querySelectorAll('[data-finish-id]').forEach(function (label) {
      const id = label.getAttribute('data-finish-id');
      const on = !!allowed[id];
      label.hidden = !on;
      const input = label.querySelector('input');
      if (input) input.disabled = !on;
    });
    if (!checked || checked.disabled) {
      if (keep) keep.checked = true;
      flow = selectFinish(flow, 'as-shown', ids);
    }
    syncStains(currentFinish());
    renderRetryWoods(ids);
    updateSummary();
    if (limitActive()) syncLimitLock(true);
  }

  function renderRetryWoods(ids) {
    if (!retryWoods) return;
    retryWoods.innerHTML = '';
    (ids && ids.length ? ids : ['as-shown']).forEach(function (id) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'viz-swatch viz-swatch--btn';
      btn.setAttribute('data-retry-finish', id);
      btn.setAttribute('aria-pressed', id === currentFinish() ? 'true' : 'false');
      if (id !== 'as-shown') {
        const img = document.createElement('img');
        img.src = asset('swatches/' + id + '.webp');
        img.alt = (FINISH_LABEL[id] || id) + ' wood swatch';
        img.width = 256;
        img.height = 256;
        img.decoding = 'async';
        img.loading = 'eager';
        btn.appendChild(img);
      } else if (selected) {
        const img = document.createElement('img');
        const stem = String(selected.image || '').replace(/\.webp$/i, '');
        img.src = selected.card ? asset(stem + '-320.webp') : (selected.thumb ? asset(stem + '-480.webp') : asset(selected.image));
        img.alt = 'Shown wood and stain on this table';
        img.width = 256;
        img.height = 256;
        img.decoding = 'async';
        btn.appendChild(img);
      } else {
        const keep = document.createElement('span');
        keep.className = 'viz-swatch__keep';
        keep.setAttribute('aria-hidden', 'true');
        btn.appendChild(keep);
      }
      const label = document.createElement('span');
      label.textContent = id === 'as-shown' ? 'As shown' : (FINISH_LABEL[id] || id);
      btn.setAttribute('aria-label', FINISH_LABEL[id] || id);
      btn.appendChild(label);
      retryWoods.appendChild(btn);
    });
  }

  function updateSummary() {
    if (summaryTable) summaryTable.textContent = selected ? selected.title : '';
    if (summaryWood) {
      const finishId = currentFinish();
      if (finishId === 'as-shown') summaryWood.textContent = 'As shown';
      else if (isTwoToneFinish(finishId)) summaryWood.textContent = 'Two-tone';
      else {
        const stain = stainById(currentStain());
        const wood = FINISH_LABEL[finishId] || 'As shown';
        summaryWood.textContent = stain && stain.id !== NATURAL_STAIN_ID ? wood + ', ' + stain.label : wood;
      }
    }
    const twoTone = isTwoToneFinish(currentFinish());
    if (summaryTopRow) summaryTopRow.hidden = !twoTone;
    if (summaryBaseRow) summaryBaseRow.hidden = !twoTone;
    if (twoTone) {
      if (summaryTop) summaryTop.textContent = topDisplayLabel(currentTop(), currentTopStain());
      if (summaryBase) summaryBase.textContent = baseChoiceLabel(currentBase());
    }
  }

  function selectTable(handle) {
    const row = byHandle[handle];
    if (!row) return;
    const changedTable = !selected || selected.handle !== row.handle;
    selected = row;
    if (changedTable) track('product_selected', { product_slug: row.handle, category: 'dining-tables' });
    flow = selectTableState(flow, handle);
    if (titleEl) titleEl.textContent = row.title;
    if (linkEl) linkEl.href = row.href;
    const stem = String(row.image || '').replace(/\.webp$/i, '');
    const sized = row.card ? asset(stem + '-320.webp') : (row.thumb ? asset(stem + '-480.webp') : asset(row.image));
    if (selectedImg) {
      selectedImg.src = sized;
      selectedImg.alt = row.alt || row.title;
      selectedImg.hidden = false;
      selectedImg.removeAttribute('srcset');
      selectedImg.removeAttribute('sizes');
    }
    if (woodSelectedImg) {
      woodSelectedImg.src = sized;
      woodSelectedImg.alt = row.alt || row.title;
      woodSelectedImg.hidden = false;
      woodSelectedImg.removeAttribute('srcset');
      woodSelectedImg.removeAttribute('sizes');
    }
    if (woodTitleEl) woodTitleEl.textContent = row.title;
    if (keepSwatch) {
      keepSwatch.src = sized;
      keepSwatch.hidden = false;
    }
    root.querySelectorAll('.viz-pick[data-handle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-handle') === handle ? 'true' : 'false');
    });
    root.querySelectorAll('[data-viz-card-continue]').forEach(function (btn) {
      btn.hidden = btn.getAttribute('data-handle') !== handle;
    });
    twoToneTouched = false;
    lastWoodKey = '';
    lastTwoToneEventKey = '';
    syncFinishes(row.finishes || ['as-shown']);
    updateDock();
  }

  function applyFilters() {
    const query = filters.query.trim().toLowerCase();
    const tokens = query.split(/\s+/).filter(Boolean);
    let shown = 0;
    root.querySelectorAll('[data-viz-card]').forEach(function (card) {
      const hay = card.getAttribute('data-search') || '';
      const shapeOk = !filters.shape || card.getAttribute('data-shape') === filters.shape;
      const baseOk = !filters.base || card.getAttribute('data-base') === filters.base;
      const styles = (card.getAttribute('data-styles') || '').split(/\s+/);
      const styleOk = !filters.style || styles.indexOf(filters.style) !== -1;
      const queryOk = tokens.every(function (token) { return hay.indexOf(token) !== -1; });
      const on = shapeOk && baseOk && styleOk && queryOk;
      card.hidden = !on;
      if (on) shown += 1;
    });
    if (countEl) countEl.textContent = String(shown);
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }

  function syncStepUi(focusHeading) {
    const order = ['photo', 'table', 'wood', 'generate'];
    const currentIndex = order.indexOf(flow.step);
    root.querySelectorAll('[data-step]').forEach(function (el) {
      const on = el.getAttribute('data-step') === flow.step;
      el.classList.toggle('is-current', on);
      el.classList.remove('is-entering');
      el.hidden = !on;
      if (on && focusHeading) {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduce) {
          void el.offsetWidth;
          el.classList.add('is-entering');
          const clearEnter = function () {
            el.classList.remove('is-entering');
            el.style.opacity = '1';
          };
          el.addEventListener('animationend', clearEnter, { once: true });
          window.setTimeout(clearEnter, 400);
        } else {
          el.style.opacity = '1';
        }
      } else if (on) {
        el.style.opacity = '1';
      }
    });
    root.querySelectorAll('[data-viz-goto]').forEach(function (btn) {
      const id = btn.getAttribute('data-viz-goto');
      const current = id === flow.step;
      btn.classList.toggle('is-current', current);
      btn.classList.toggle('is-done', order.indexOf(id) < currentIndex);
      if (current) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
      const reached = ['photo', 'table', 'wood', 'generate'].indexOf(flow.reached || 'photo');
      const locked = id !== 'photo' && !flow.photoReady;
      btn.disabled = locked || order.indexOf(id) > reached;
      if (locked) btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
      btn.classList.toggle('is-muted', locked);
    });
    document.body.classList.toggle('is-viz-result', !!flow.hasPreview);
    updateDock();
    syncPreviewUi();
    document.body.classList.toggle('is-viz-flow', !flow.hasPreview);
    if (flow.step === 'photo') {
      ensureTurnstile(photoTurnstileScope());
    }
    if (flow.step === 'generate') {
      if (!turnstileShown && generateWidget() && !currentRenderToken()) remountTurnstile(generateWidget());
      turnstileShown = true;
    } else {
      turnstileShown = false;
    }
    syncDockMetrics();
    if (!focusHeading) return;
    const heading = root.querySelector('[data-step="' + flow.step + '"] h2');
    if (heading && typeof heading.focus === 'function') {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: false });
    }
  }

  function setStep(step) {
    flow = goToStep(flow, step);
    syncStepUi(true);
  }

  function waitingForToken() {
    return !!pendingGenerate && !!generateWidget() && !currentRenderToken();
  }

  function unlockGateActive() {
    return !!(previewUi.leadGate || (previewUi.phase === 'gated' && previewUi.needsLead));
  }

  function renderInFlight() {
    return !!(flow.rendering || previewUi.phase === 'rendering' || waitingForToken());
  }

  function twoTonePreviewReady() {
    return flow.step === 'wood' && isTwoToneFinish(currentFinish()) && !renderInFlight() && !limitActive();
  }

  function dockLabel() {
    if (flow.rendering) return 'Cancel';
    if (flow.step === 'photo') return 'Continue to table';
    if (flow.step === 'table') return 'Continue to wood';
    if (twoTonePreviewReady()) return 'Preview this combo';
    if (flow.step === 'wood') return 'Pick a wood';
    if (unlockGateActive()) return 'Unlock my previews';
    if (renderInFlight()) return PREPARING_COPY;
    if (flow.error && flow.error.retry) return 'Try again';
    if (flow.hasPreview) return 'Get the full photo';
    return 'Try again';
  }

  function limitActive() {
    return previewUi.phase === 'limited';
  }

  function syncLimitLock(limited) {
    root.classList.toggle('is-limit', !!limited);
    root.querySelectorAll('.viz-swatch[data-finish-id]').forEach(function (label) {
      const input = label.querySelector('input');
      const offered = !label.hidden;
      if (input) input.disabled = !!limited || !offered;
      if (limited) label.setAttribute('aria-disabled', 'true');
      else label.removeAttribute('aria-disabled');
    });
    root.querySelectorAll('.viz-swatch[data-stain-id]').forEach(function (label) {
      const input = label.querySelector('input');
      if (limited) {
        if (input) input.disabled = true;
        label.setAttribute('aria-disabled', 'true');
      } else {
        label.removeAttribute('aria-disabled');
      }
    });
    if (!limited) syncStains(currentFinish());
    else syncTwoTone();
    root.querySelectorAll('[data-retry-finish]').forEach(function (btn) {
      btn.disabled = !!limited;
      if (limited) btn.setAttribute('aria-disabled', 'true');
      else btn.removeAttribute('aria-disabled');
    });
    root.querySelectorAll('.viz-pick[data-handle], [data-viz-card-continue], [data-viz-table-continue], [data-viz-next="table"], [data-viz-next="wood"], [data-viz-change], [data-viz-take], [data-viz-upload]').forEach(function (btn) {
      if (limited) {
        btn.setAttribute('aria-disabled', 'true');
        if ('disabled' in btn) btn.disabled = true;
      }
    });
    if (!limited) {
      root.querySelectorAll('.viz-pick[data-handle], [data-viz-card-continue], [data-viz-table-continue], [data-viz-change], [data-viz-take], [data-viz-upload], [data-viz-next="table"], [data-viz-next="wood"]').forEach(function (btn) {
        btn.removeAttribute('aria-disabled');
      });
    }
  }

  function syncLeadCopy() {
    const unlock = !!previewUi.leadGate || !previewClean;
    if (leadTitle) leadTitle.textContent = unlock ? 'Unlock 5 more previews' : 'Get the full resolution photo';
    if (leadCopy) {
      leadCopy.textContent = 'Fill out the information below to receive your hi-res image and 5 more previews.';
    }
    if (leadSubmit) leadSubmit.textContent = unlock ? 'Unlock my previews' : 'Send my photo and quote';
  }

  function placeLeadCard() {
    if (!leadCard) return;
    const steps = root.querySelector('.viz-steps');
    if (!steps || !steps.parentNode) return;
    const afterResult = !!(previewWrap && !previewWrap.hidden && previewUi.needsLead && !previewUi.leadGate);
    if (afterResult) {
      if (leadCard.previousElementSibling !== steps) steps.parentNode.insertBefore(leadCard, steps.nextSibling);
      return;
    }
    if (leadCard.nextElementSibling !== steps) steps.parentNode.insertBefore(leadCard, steps);
  }

  function scrollNoticeIntoView(target) {
    if (!target || target.hidden || typeof target.scrollIntoView !== 'function') return;
    syncDockMetrics();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }

  function cancelScheduledChoiceRender() {
    if (woodPickTimer) {
      window.clearTimeout(woodPickTimer);
      woodPickTimer = 0;
    }
    pendingWood = '';
  }

  function scrollTwoToneIntoView() {
    const panel = root.querySelector('[data-viz-two-tone]');
    const line = root.querySelector('.viz-two-tone__line');
    if (!panel || panel.hidden || !line) return;
    syncDockMetrics();
    const header = document.querySelector('.header');
    const headerH = header ? Math.ceil(header.getBoundingClientRect().height) : 0;
    const lineTop = line.getBoundingClientRect().top + window.scrollY;
    const top = Math.max(0, Math.round(lineTop - headerH - 8));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
  }

  function revealTwoTonePicker() {
    cancelScheduledChoiceRender();
    applyTwoToneDefaults();
    syncTwoTone();
    updateSummary();
    trackWoodSelected();
    trackCurrentTwoTone();
    updateDock();
    scrollTwoToneIntoView();
  }

  function syncPreviewUi() {
    const rendering = previewUi.phase === 'rendering' || flow.rendering;
    const gated = !rendering && previewUi.phase === 'gated';
    const limited = !rendering && previewUi.phase === 'limited';
    const blocked = !rendering && (gated || previewUi.phase === 'error' || limited);
    if (generateHint) {
      const gateCardShowing = gated && previewUi.needsLead;
      generateHint.hidden = gateCardShowing;
      generateHint.textContent = !gateCardShowing && blocked && previewUi.message ? previewUi.message : WAIT_HINT;
    }
    if (gatePanel) gatePanel.hidden = true;
    if (gateMessage) gateMessage.textContent = '';
    if (limitNotice) limitNotice.hidden = !limited;
    if (limitMessage && limited && previewUi.message) limitMessage.textContent = previewUi.message;
    if (blocked && previewWait && !(previewWrap && !previewWrap.hidden)) {
      previewWait.hidden = false;
      if (waitCopy) {
        const gateCardShowing = gated && previewUi.needsLead;
        waitCopy.hidden = gateCardShowing;
        waitCopy.textContent = gateCardShowing ? '' : previewUi.message;
      }
    }
    syncLimitLock(limited);
    if (leadCard && !rendering) leadCard.hidden = !previewUi.needsLead || limited;
    if (gated && previewUi.needsLead) setStatus('');
    syncLeadCopy();
    placeLeadCard();
    if (retryBtn && !rendering) {
      retryBtn.hidden = limited || !previewUi.retry;
      retryBtn.disabled = waitingForToken();
      retryBtn.textContent = waitingForToken() ? PREPARING_COPY : 'Try again';
    }
  }

  function setPreviewUi(next) {
    previewUi.phase = next.phase || previewUi.phase;
    previewUi.message = next.message == null ? previewUi.message : next.message;
    previewUi.needsLead = next.needsLead == null ? previewUi.needsLead : !!next.needsLead;
    previewUi.retry = next.retry == null ? previewUi.retry : !!next.retry;
    if (previewUi.phase === 'gated' && previewUi.needsLead) previewUi.leadGate = true;
    if (!previewUi.needsLead || previewUi.phase === 'ready' || previewUi.phase === 'idle' || previewUi.phase === 'limited') {
      previewUi.leadGate = false;
    }
    syncPreviewUi();
  }

  function syncGenerateControls() {
    const waiting = waitingForToken();
    if (generateBtn) {
      generateBtn.hidden = true;
    }
    if (changeWoodBtn) changeWoodBtn.hidden = !flow.hasPreview || flow.rendering;
    if (retryBtn) {
      retryBtn.hidden = previewUi.phase === 'limited' || !(previewUi.retry && !flow.rendering);
      retryBtn.disabled = waiting;
      retryBtn.textContent = waiting ? PREPARING_COPY : 'Try again';
    }
  }

  let lastDockH = 0;

  function measuredDockHeight() {
    if (!dock) return lastDockH;
    if (!dock.hidden) {
      const height = Math.ceil(dock.getBoundingClientRect().height);
      if (height > 0) lastDockH = height;
    }
    return lastDockH;
  }

  function leadFormSubstantiallyInView() {
    if (!leadCard || leadCard.hidden) return false;
    const box = leadCard.getBoundingClientRect();
    if (!(box.height > 0 && box.width > 0)) return false;
    const header = document.querySelector('.header');
    const topBound = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    const bottomBound = window.innerHeight;
    const visible = Math.max(0, Math.min(box.bottom, bottomBound) - Math.max(box.top, topBound));
    const needed = Math.min(box.height, Math.max(0, bottomBound - topBound)) * 0.4;
    return visible >= Math.max(96, needed);
  }

  function syncDockMetrics() {
    const header = document.querySelector('.header');
    if (header) {
      const headerH = Math.ceil(header.getBoundingClientRect().height) + 'px';
      document.body.style.setProperty('--viz-header-h', headerH);
      document.documentElement.style.setProperty('--viz-header-h', headerH);
    }
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    const dockH = measuredDockHeight();
    const clearance = mobile && dockH > 0 ? dockH + 'px' : '0px';
    document.body.style.setProperty('--viz-dock-clearance', clearance);
    document.documentElement.style.setProperty('--viz-dock-clearance', clearance);
    if (!mobile || !dock || dock.hidden) {
      document.body.style.setProperty('--viz-dock-h', '0px');
      document.documentElement.style.setProperty('--viz-dock-h', '0px');
      return;
    }
    document.body.style.setProperty('--viz-dock-h', dockH + 'px');
    document.documentElement.style.setProperty('--viz-dock-h', dockH + 'px');
  }

  function updateDock() {
    if (!dockBtn) return;
    dockBtn.textContent = dockLabel();
    syncGenerateControls();
    if (flow.rendering) {
      dockBtn.disabled = false;
    } else if (twoTonePreviewReady()) {
      dockBtn.disabled = false;
    } else if (flow.step === 'generate') {
      dockBtn.disabled = waitingForToken() || !(flow.photoReady && flow.table);
    } else {
      dockBtn.disabled = !canAdvance(flow);
    }
    const next = root.querySelector('[data-viz-next="table"]');
    if (next) next.disabled = !flow.photoReady;
    root.querySelectorAll('[data-viz-next="wood"]').forEach(function (woodNext) {
      woodNext.disabled = !flow.table;
    });
    if (dock) {
      const mobilePhoto = flow.step === 'photo' && window.matchMedia('(max-width: 767px)').matches;
      const mobileTwoTone = twoTonePreviewReady() && window.matchMedia('(max-width: 767px)').matches;
      const hideForLead = leadFormSubstantiallyInView() && !flow.rendering;
      dock.hidden = (!mobilePhoto && !mobileTwoTone && (flow.step === 'photo' || flow.step === 'table' || flow.step === 'wood')) || hideForLead;
    }
    syncDockMetrics();
    syncPhotoFrameCap();
    if (limitActive()) syncLimitLock(true);
  }

  function syncPhotoFrameCap() {
    const frame = thumb && !thumb.hidden ? thumb.querySelector('.viz-thumb__frame') : null;
    if (!frame) {
      root.style.removeProperty('--viz-photo-max-h');
      return;
    }
    const mobile = window.matchMedia('(max-width: 767px)').matches;
    if (mobile) {
      const top = frame.getBoundingClientRect().top + window.scrollY;
      const dockH = dock && !dock.hidden ? Math.ceil(dock.getBoundingClientRect().height) : 0;
      const changeH = changeBtn && !changeBtn.hidden ? Math.ceil(changeBtn.getBoundingClientRect().height) : 48;
      const vhCap = window.innerHeight * 0.55;
      const fitCap = window.innerHeight - top - changeH - 24 - dockH - 8;
      const cap = Math.max(160, Math.min(vhCap, fitCap));
      root.style.setProperty('--viz-photo-max-h', Math.round(cap) + 'px');
      return;
    }
    const top = frame.getBoundingClientRect().top + window.scrollY;
    const actions = root.querySelector('.viz-photo-panel__actions');
    const actionH = Math.ceil((actions ? actions.getBoundingClientRect().height : 48) + 24);
    const vhCap = window.innerHeight * 0.6;
    const fitCap = window.innerHeight - top - actionH - 16;
    const cap = Math.max(120, Math.min(vhCap, fitCap));
    root.style.setProperty('--viz-photo-max-h', Math.round(cap) + 'px');
  }

  function fitThumbToPhoto() {
    if (!thumbImg || !thumbImg.naturalWidth || !thumbImg.naturalHeight) return;
    thumbImg.width = thumbImg.naturalWidth;
    thumbImg.height = thumbImg.naturalHeight;
    thumbImg.style.aspectRatio = thumbImg.naturalWidth + ' / ' + thumbImg.naturalHeight;
    syncPhotoFrameCap();
  }

  function canvasToBlob(canvasEl, type, quality) {
    return new Promise(function (resolve, reject) {
      canvasEl.toBlob(function (blob) {
        if (!blob) reject(new Error('blob'));
        else resolve(blob);
      }, type, quality);
    });
  }

  function loadHtmlImage(file) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('read'));
      };
      img.src = url;
    });
  }

  function sampleCanvas(source, width, height) {
    const canvasEl = document.createElement('canvas');
    canvasEl.width = width;
    canvasEl.height = height;
    canvasEl.getContext('2d').drawImage(source, 0, 0, width, height);
    return canvasEl.getContext('2d').getImageData(0, 0, width, height).data;
  }

  async function bitmapMatchesOrientedImage(bitmap, file) {
    try {
      const img = await loadHtmlImage(file);
      const a = sampleCanvas(bitmap, 16, 16);
      const b = sampleCanvas(img, 16, 16);
      let diff = 0;
      for (let i = 0; i < a.length; i += 16) diff += Math.abs(a[i] - b[i]);
      return diff < 800;
    } catch (e) {
      return false;
    }
  }

  async function convertHeicFile(file) {
    const mod = await import('heic2any');
    const convert = mod.default || mod;
    const result = await convert({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    const blob = Array.isArray(result) ? result[0] : result;
    if (!blob) throw { kind: 'read' };
    return blob;
  }

  async function decodeOrientedBitmap(file) {
    if (!window.createImageBitmap) return null;
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { source: bitmap, oriented: true, raw: false };
    } catch (e) {
      return null;
    }
  }

  async function decodeRawBitmap(file) {
    if (window.createImageBitmap) {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'none' });
        return { source: bitmap, oriented: false, raw: true };
      } catch (e) {}
      try {
        const bitmap = await createImageBitmap(file);
        return { source: bitmap, oriented: false, raw: false };
      } catch (e) {}
    }
    const img = await loadHtmlImage(file);
    return { source: img, oriented: false, raw: false };
  }

  async function loadPhotoSource(file) {
    const oriented = await decodeOrientedBitmap(file);
    if (oriented) {
      const turn = readJpegOrientation(new Uint8Array(await file.arrayBuffer()));
      const stored = readJpegSize(new Uint8Array(await file.arrayBuffer()));
      const bitW = oriented.source.width || 0;
      const bitH = oriented.source.height || 0;
      const ignored = stored && turn >= 5 && bitW === stored.width && bitH === stored.height && stored.width !== stored.height;
      if (!ignored) return oriented;
      if (oriented.source.close) oriented.source.close();
    }
    if (shouldLoadHeicConverter({ type: file.type, name: file.name, nativeDecoded: false })) {
      const converted = await convertHeicFile(file);
      const decoded = await decodeOrientedBitmap(converted) || await decodeRawBitmap(converted);
      return decoded;
    }
    return decodeRawBitmap(file);
  }

  async function preparePhoto(file) {
    if (!file) throw { kind: 'type' };
    if (!isAllowedPhotoType(file.type, file.name)) throw { kind: 'type' };
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const orientation = readJpegOrientation(bytes);
    const jpegSize = readJpegSize(bytes);
    const source = new Blob([bytes], { type: file.type || 'application/octet-stream' });
    const named = new File([source], file.name || 'room.jpg', { type: file.type || source.type });
    const loaded = await loadPhotoSource(named);
    const bitmap = loaded.source;
    const rawW = bitmap.width || bitmap.naturalWidth;
    const rawH = bitmap.height || bitmap.naturalHeight;
    let applyExif = !loaded.oriented && loaded.raw && shouldApplyExif({
      orientation: orientation,
      bitmapWidth: rawW,
      bitmapHeight: rawH,
      jpegWidth: jpegSize && jpegSize.width,
      jpegHeight: jpegSize && jpegSize.height,
    });
    if (applyExif && orientation >= 2 && orientation <= 4) {
      const alreadyOriented = await bitmapMatchesOrientedImage(bitmap, source);
      if (alreadyOriented) applyExif = false;
    }
    const orient = applyExif ? orientation : 1;
    const sized = orientedSize(rawW, rawH, orient);
    const fitted = fitLongEdge(sized.width, sized.height);
    let width = fitted.width;
    let height = fitted.height;
    let quality = JPEG_QUALITY;
    const canvasEl = document.createElement('canvas');
    const draw = function (w, h) {
      canvasEl.width = w;
      canvasEl.height = h;
      const ctx = canvasEl.getContext('2d');
      ctx.save();
      const scaleX = w / sized.width;
      const scaleY = h / sized.height;
      ctx.scale(scaleX, scaleY);
      const params = orientationDrawParams(orient, rawW, rawH);
      ctx.translate(params.translateX, params.translateY);
      if (params.rotate) ctx.rotate(params.rotate);
      ctx.scale(params.scaleX, params.scaleY);
      ctx.drawImage(bitmap, 0, 0, rawW, rawH);
      ctx.restore();
    };
    draw(width, height);
    let blob = null;
    for (let i = 0; i < 6; i++) {
      blob = await canvasToBlob(canvasEl, 'image/jpeg', quality);
      const next = nextFitPass({ quality: quality, bytes: blob.size, width: width, height: height, limit: MAX_UPLOAD_BYTES });
      if (next.done) {
        if (next.failed) throw { kind: 'size' };
        break;
      }
      quality = next.quality;
      width = next.width;
      height = next.height;
      draw(width, height);
    }
    if (bitmap.close) bitmap.close();
    if (!blob) throw { kind: 'read' };
    if (blob.size > MAX_UPLOAD_BYTES) throw { kind: 'size' };
    return blob;
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(String(reader.result || '')); };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = src;
    });
  }

  function drawWatermark(img) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 7);
    ctx.fillStyle = 'rgba(250, 248, 244, 0.34)';
    ctx.font = '600 ' + Math.max(22, Math.round(w / 18)) + 'px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Foothills Amish Furniture', 0, 0);
    ctx.restore();
    ctx.fillStyle = 'rgba(31, 29, 26, 0.55)';
    ctx.font = '500 ' + Math.max(12, Math.round(w / 48)) + 'px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Foothills Amish Furniture', w - 16, h - 16);
  }

  function setCompare(value) {
    const n = Math.max(0, Math.min(100, Number(value) || 0));
    if (afterPane) afterPane.style.clipPath = 'inset(0 0 0 ' + n + '%)';
    if (slider) slider.style.setProperty('--viz-split', n + '%');
    if (compareRange && String(compareRange.value) !== String(n)) compareRange.value = String(n);
  }

  async function checkUploadedPhoto(seq, current) {
    const endpoint = root.getAttribute('data-photo-check');
    if (!endpoint || !current) return;
    try {
      const photoToken = await waitForPhotoTurnstile();
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        body: JSON.stringify({
          image: current.dataUrl,
          imageType: current.type,
          'cf-turnstile-response': photoToken,
        }),
      });
      const payload = await res.json().catch(function () { return {}; });
      if (seq !== photoCheckSeq || photo !== current) return;
      if (!res.ok && payload.error === ROOM_PHOTO_ERROR) {
        current.token = '';
        flow = { ...flow, photoReady: false };
        setPhotoRejected(true);
        setStep('photo');
        syncStepUi(false);
        return;
      }
      if (payload.ok && payload.token) {
        current.token = payload.token;
        photoMustAccept = false;
        flow = markPhotoReady(flow);
        syncStepUi(false);
        remountTurnstile(photoTurnstileScope());
        return;
      }
      if (!res.ok) {
        showPhotoError(payload.error || 'We could not check that photo. Please try again, or call (864) 457-2400.');
        remountTurnstile(photoTurnstileScope());
        return;
      }
      photoMustAccept = false;
      flow = markPhotoReady(flow);
      syncStepUi(false);
    } catch (err) {
      if (seq !== photoCheckSeq) return;
      showPhotoError('We could not check that photo. Please try again, or call (864) 457-2400.');
    }
  }

  async function takeFile(file, method) {
    const photoMethod = method === 'camera' ? 'camera' : 'upload';
    showPhotoError('');
    setPhotoRejected(false);
    try {
      const blob = await preparePhoto(file);
      const dataUrl = await blobToDataUrl(blob);
      photoCheckSeq += 1;
      const seq = photoCheckSeq;
      photo = { blob: blob, dataUrl: dataUrl, type: blob.type || 'image/jpeg', token: '', check: null };
      thumbImg.style.aspectRatio = '';
      thumbImg.removeAttribute('width');
      thumbImg.removeAttribute('height');
      thumbImg.src = dataUrl;
      if (thumbImg.complete) fitThumbToPhoto();
      showRoomStill(dataUrl);
      thumb.hidden = false;
      idle.hidden = true;
      drop.classList.add('has-file');
      if (changeBtn) changeBtn.hidden = false;
      thumb.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setCameraNote('');
      showPhotoError('');
      if (photoMustAccept) {
        flow = { ...flow, photoReady: false };
      } else {
        flow = markPhotoReady(flow);
      }
      syncStepUi(false);
      photo.check = checkUploadedPhoto(seq, photo);
      track('room_photo_added', { method: photoMethod, product_slug: slug() });
    } catch (err) {
      const kind = err && err.kind ? err.kind : 'read';
      showPhotoError(photoErrorMessage(kind === 'blob' ? 'read' : kind));
      if (!photo) {
        flow = { ...flow, photoReady: false };
        syncStepUi(false);
      }
    }
  }

  function setCameraNote(msg) {
    if (!cameraNote) return;
    cameraNote.hidden = !msg;
    cameraNote.textContent = msg || '';
  }

  function prefersNativeCapture() {
    try {
      if (window.matchMedia('(pointer: coarse)').matches) return true;
    } catch (e) {}
    const ua = navigator.userAgent || '';
    return (navigator.maxTouchPoints || 0) > 0 && /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  }

  function stopCameraStream() {
    if (cameraStream) {
      cameraStream.getTracks().forEach(function (track) { track.stop(); });
      cameraStream = null;
    }
    if (cameraVideo) cameraVideo.srcObject = null;
  }

  function closeCameraModal() {
    stopCameraStream();
    cameraBlob = null;
    if (cameraShot) {
      cameraShot.hidden = true;
      cameraShot.removeAttribute('src');
    }
    if (cameraVideo) cameraVideo.hidden = false;
    if (cameraShutter) cameraShutter.hidden = false;
    if (cameraRetake) cameraRetake.hidden = true;
    if (cameraUse) cameraUse.hidden = true;
    if (cameraModal) cameraModal.hidden = true;
    if (takeBtn) takeBtn.focus();
  }

  function showCapturedShot(dataUrl) {
    if (cameraVideo) cameraVideo.hidden = true;
    if (cameraShot) {
      cameraShot.src = dataUrl;
      cameraShot.hidden = false;
    }
    if (cameraShutter) cameraShutter.hidden = true;
    if (cameraRetake) cameraRetake.hidden = false;
    if (cameraUse) cameraUse.hidden = false;
  }

  async function openDesktopCamera() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraNote('The camera is not available in this browser. Choose a photo from your files instead.');
      if (fileInput) fileInput.click();
      return;
    }
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (cameraVideo) {
        cameraVideo.srcObject = cameraStream;
        cameraVideo.hidden = false;
      }
      if (cameraShot) cameraShot.hidden = true;
      if (cameraShutter) cameraShutter.hidden = false;
      if (cameraRetake) cameraRetake.hidden = true;
      if (cameraUse) cameraUse.hidden = true;
      if (cameraModal) cameraModal.hidden = false;
      if (cameraShutter) cameraShutter.focus();
    } catch (err) {
      stopCameraStream();
      setCameraNote('The camera could not start. Choose a photo from your files instead.');
      if (fileInput) fileInput.click();
    }
  }

  function showRoomStill(dataUrl) {
    if (!roomStill || !dataUrl) return;
    roomStill.src = dataUrl;
    roomStill.hidden = false;
    if (waitCopy) waitCopy.hidden = true;
  }

  function setPreviewShown(shown) {
    if (previewWrap) previewWrap.hidden = !shown;
    if (previewAside) previewAside.hidden = !shown;
  }

  function scrollPreviewIntoView() {
    const title = document.querySelector('.page-visualizer .page-hero h1');
    const image = (slider && previewWrap && !previewWrap.hidden) ? slider : ((previewWrap && !previewWrap.hidden) ? previewWrap : renderEl);
    const target = title || image;
    if (!target || typeof target.scrollIntoView !== 'function') return;
    syncDockMetrics();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  }

  function setBusy(busy) {
    const rerender = !!(busy && flow.hasPreview && previewWrap && !previewWrap.hidden);
    if (cancelBtn) cancelBtn.hidden = !busy;
    if (progressEl) progressEl.hidden = !busy;
    if (elapsedEl) elapsedEl.hidden = !busy;
    if (renderEl) renderEl.hidden = !busy || rerender;
    if (rerenderEl) rerenderEl.hidden = !rerender;
    if (busy && renderPhoto && photo && photo.dataUrl && !rerender) {
      renderPhoto.src = photo.dataUrl;
    }
    if (previewWait) previewWait.hidden = busy || !!(previewWrap && !previewWrap.hidden);
    if (!busy) syncPreviewUi();
    root.classList.toggle('is-busy', busy);
    root.classList.toggle('is-rerendering', rerender);
    updateDock();
  }

  function stopProgressClock() {
    if (progressTimer) {
      window.clearInterval(progressTimer);
      progressTimer = 0;
    }
  }

  function startProgressClock() {
    stopProgressClock();
    renderStarted = Date.now();
    let lastStage = '';
    let lastAnnounced = -1;
    const tick = function () {
      const elapsed = Date.now() - renderStarted;
      const seconds = Math.floor(elapsed / 1000);
      const copy = progressCopy(elapsed);
      const stage = copy.split('. This preview')[0];
      const stageChanged = stage !== lastStage;
      if (stageChanged) {
        lastStage = stage;
        if (renderCopy) renderCopy.textContent = stage;
        if (rerenderCopy) rerenderCopy.textContent = stage;
      }
      if (seconds === 0 || stageChanged || seconds - lastAnnounced >= 10) {
        lastAnnounced = seconds;
        setStatus(copy);
      }
      const elapsedCopy = seconds + ' seconds elapsed';
      if (elapsedEl) elapsedEl.textContent = elapsedCopy;
      if (rerenderElapsed) rerenderElapsed.textContent = elapsedCopy;
    };
    tick();
    progressTimer = window.setInterval(tick, 1000);
  }

  function applyFinish(finishId) {
    const id = finishId || currentFinish();
    const input = root.querySelector('input[name="finish"][value="' + id + '"]');
    if (input && !input.disabled) input.checked = true;
    flow = selectFinish(flow, id, offeredFinishes());
    syncStains(currentFinish());
    renderRetryWoods(offeredFinishes());
    updateSummary();
    return flow.finish;
  }

  function showPreparing() {
    flow = startRender(flow);
    setStep('generate');
    setBusy(true);
    if (renderCopy) renderCopy.textContent = PREPARING_COPY;
    if (waitCopy) waitCopy.textContent = PREPARING_COPY;
    setStatus(PREPARING_COPY);
  }

  function requestPreview(finishId) {
    if (limitActive()) return;
    const finish = applyFinish(String(finishId || '').split('|')[0]);
    pendingPick = finish;
    pendingStain = currentStain() || NATURAL_STAIN_ID;
    pendingTop = currentTop();
    pendingTopStain = currentTopStain() || NATURAL_STAIN_ID;
    pendingBase = currentBase() || 'black';
    const widgetPresent = !!generateWidget();
    const tokenReady = !widgetPresent || !!currentRenderToken();
    const plan = planRender(renderGate, choiceKey(), { tokenReady: tokenReady, widgetPresent: widgetPresent });
    renderGate = plan.gate;
    if (plan.action === 'ignore') return;
    if (plan.action === 'queue' || plan.action === 'restart') {
      pendingWood = plan.finish;
      return;
    }
    if (plan.action === 'wait-token') {
      pendingGenerate = finish;
      showPreparing();
      if (generateWidget() && renderGate.tokenIssuedAt && !tokenIsFresh(renderGate.tokenIssuedAt, Date.now())) {
        remountTurnstile(generateWidget());
      } else {
        ensureTurnstile(generateScope());
      }
      updateDock();
      return;
    }
    runGenerate(finish);
  }

  function cancelPendingPreview() {
    if (woodPickTimer) {
      window.clearTimeout(woodPickTimer);
      woodPickTimer = 0;
    }
    pendingWood = '';
    pendingGenerate = null;
    restartAfterAbort = false;
    renderGate = { ...renderGate, queuedFinish: null, inFlight: false };
    if (abort) abort.abort();
    else if (flow.rendering) {
      flow = markRenderFailed(flow, classifyVisualizerError({ aborted: true }));
      setBusy(false);
      stopProgressClock();
      setStatus(flow.error.message);
    }
  }

  function pickWood(finishId) {
    if (limitActive()) return;
    applyFinish(finishId);
    if (isTwoToneFinish(finishId)) {
      revealTwoTonePicker();
      return;
    }
    if (finishId !== 'as-shown') {
      const natural = root.querySelector('input[name="stain"][value="natural"]');
      if (natural) natural.checked = true;
      syncStains(finishId);
    }
    updateDock();
    trackWoodSelected();
    const offered = stainsForSpecies(finishId);
    const waitForStain = finishId !== 'as-shown' && !isWalnutSpecies(finishId) && offered.length > 1;
    if (waitForStain) {
      cancelPendingPreview();
      const stainRow = root.querySelector('[data-viz-stain]');
      if (stainRow && typeof stainRow.scrollIntoView === 'function') {
        stainRow.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      return;
    }
    scheduleChoiceRender();
  }

  function scheduleChoiceRender() {
    if (limitActive()) return;
    const noted = noteWoodPick(renderGate, choiceKey(), Date.now(), WOOD_PICK_DEBOUNCE_MS);
    if (!noted.accepted) return;
    renderGate = noted.gate;
    pendingWood = currentFinish();
    if (currentFinish() === 'as-shown') showPreparing();
    if (woodPickTimer) window.clearTimeout(woodPickTimer);
    woodPickTimer = window.setTimeout(function () {
      woodPickTimer = 0;
      const next = pendingWood || currentFinish();
      pendingWood = '';
      requestPreview(next);
    }, WOOD_PICK_DEBOUNCE_MS);
  }

  async function runGenerate(finishOverride) {
    if (limitActive()) return;
    if (!photo) {
      showPhotoError(photoErrorMessage('type'));
      setStep('photo');
      fileInput && fileInput.focus();
      return;
    }
    if (photo.check) await photo.check;
    if (!flow.photoReady) return;
    if (!selected) {
      setStatus('Choose a dining table from the Foothills collection.', true);
      setStep('table');
      return;
    }
    if (finishOverride) applyFinish(finishOverride);
    else {
      flow = selectFinish(flow, currentFinish(), offeredFinishes());
      flow = selectStain(flow, currentStain() || NATURAL_STAIN_ID, stainsForSpecies(currentFinish()).length ? stainsForSpecies(currentFinish()) : [NATURAL_STAIN_ID]);
    }
    if (generateWidget() && !currentRenderToken()) {
      renderGate = { ...renderGate, inFlight: false };
      pendingGenerate = finishOverride || currentFinish();
      showPreparing();
      remountTurnstile(generateWidget());
      return;
    }
    pendingPick = currentFinish();
    setPreviewUi({ phase: 'rendering', message: '', needsLead: previewUi.needsLead, retry: false });
    renderGate = { ...renderGate, inFlight: true, queuedFinish: renderGate.queuedFinish };
    flow = startRender(flow);
    setStep('generate');
    abort = new AbortController();
    const renderChoice = {
      product_slug: slug(),
      wood: currentFinish(),
      stain: currentStain() || NATURAL_STAIN_ID,
      is_two_tone: currentFinish() === TWO_TONE_FINISH_ID,
      ...(isTwoToneFinish(currentFinish()) ? {
        top_finish: topFinishId(currentTop(), currentTopStain()),
        base_finish: currentBase() || 'black',
      } : {}),
    };
    track('render_started', renderChoice);
    const timer = window.setTimeout(function () { if (abort) abort.abort(); }, RENDER_TIMEOUT_MS);
    setBusy(true);
    startProgressClock();
    if (flow.hasPreview) scrollPreviewIntoView();
    if (retryBtn) retryBtn.hidden = true;
    if (generateBtn) generateBtn.hidden = true;
    try {
      const res = await fetch(root.getAttribute('data-visualize'), {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
        body: JSON.stringify({
          handle: selected.handle,
          finish: currentFinish(),
          stain: currentStain() || NATURAL_STAIN_ID,
          ...twoToneFields(),
          note: noteEl ? noteEl.value : '',
          image: photo.dataUrl,
          imageType: photo.type,
          photoToken: photo.token || '',
          company_website: honeypotValue(generateHoneypotScope()),
          'cf-turnstile-response': currentRenderToken() || turnstileToken(generateScope()),
        }),
        signal: abort.signal,
      });
      const payload = await res.json().catch(function () { return {}; });
      if (!res.ok || !payload.ok) {
        const failureReason = renderFailureReason({ status: res.status, code: payload.code, needsLead: payload.needsLead });
        track('render_failed', { ...renderChoice, reason: failureReason });
        if (failureReason === 'needs_lead' || res.status === 429) {
          track('preview_limit_reached', { product_slug: slug(), reason: failureReason });
        }
        const mapped = classifyVisualizerError({ status: res.status, error: payload.error, code: payload.code });
        flow = markRenderFailed(flow, mapped);
        if (!(res.status === 429 && payload.needsLead)) setStatus(mapped.message, true);
        else setStatus('');
        if (mapped.message === ROOM_PHOTO_ERROR) {
          setPhotoRejected(true);
          setStep('photo');
        }
        const failureUi = visualizerFailureUi({
          status: res.status,
          needsLead: payload.needsLead,
          code: payload.code,
        });
        const gated = failureUi.phase === 'gated';
        const limited = failureUi.phase === 'limited';
        setPreviewUi({
          phase: failureUi.phase,
          message: mapped.message || (limited ? previewUi.message : LEAD_GATE_COPY),
          needsLead: !!payload.needsLead,
          retry: limited ? false : !!mapped.retry,
        });
        if (payload.needsLead && leadCard) {
          leadCard.hidden = false;
          remountTurnstile(leadForm);
        }
        if ((res.status === 429 || limited) && lastRenderedFinish) {
          applyFinish(lastRenderedFinish);
          const restored = root.querySelector('input[name="stain"][value="' + (lastRenderedStain || NATURAL_STAIN_ID) + '"]');
          if (restored && !restored.disabled) restored.checked = true;
          syncStains(currentFinish());
          if (isTwoToneFinish(lastRenderedFinish)) {
            const topRestored = root.querySelector('input[name="top"][value="' + lastRenderedTop + '"]');
            if (topRestored && !topRestored.disabled) topRestored.checked = true;
            const topStainRestored = root.querySelector('input[name="top-stain"][value="' + (lastRenderedTopStain || NATURAL_STAIN_ID) + '"]');
            if (topStainRestored && !topStainRestored.disabled) topStainRestored.checked = true;
            const baseRestored = root.querySelector('input[name="base"][value="' + (lastRenderedBase || 'black') + '"]');
            if (baseRestored && !baseRestored.disabled) baseRestored.checked = true;
            twoToneTouched = true;
            syncTwoTone();
          }
          updateSummary();
        }
        remountTurnstile(generateWidget());
        syncPreviewUi();
        updateDock();
        if (gated) scrollPreviewIntoView();
        if (limited) scrollNoticeIntoView(limitNotice);
        return;
      }
      previewMime = payload.mime || 'image/jpeg';
      previewClean = 'data:' + previewMime + ';base64,' + payload.image;
      const rendered = await loadImage(previewClean);
      drawWatermark(rendered);
      if (beforeImg) {
        beforeImg.src = photo.dataUrl;
        beforeImg.width = rendered.naturalWidth;
        beforeImg.height = rendered.naturalHeight;
      }
      setPreviewShown(true);
      if (previewWait) previewWait.hidden = true;
      if (payload.needsLead) {
        leadCard.hidden = false;
        if (unlock) unlock.hidden = true;
        showRemaining(payload.remaining, false);
        setStatus('Fill out the information below to receive your hi-res image and 5 more previews.');
        setPreviewUi({ phase: 'ready', message: '', needsLead: true, retry: false });
        remountTurnstile(leadForm);
      } else if (Number(payload.remaining) === 0) {
        if (leadCard) leadCard.hidden = true;
        showRemaining(0, true);
        setStatus('Your preview is ready.');
        setPreviewUi({ phase: 'ready', message: '', needsLead: false, retry: false });
      } else {
        if (leadCard) leadCard.hidden = true;
        showRemaining(payload.remaining, true);
        setStatus(remainingCopy(payload.remaining) || 'Your preview is ready.');
        setPreviewUi({ phase: 'ready', message: '', needsLead: false, retry: false });
      }
      setCompare(50);
      renderCount += 1;
      track('render_succeeded', { ...renderChoice, duration_bucket: durationBucket(Date.now() - renderStarted) });
      lastRenderedFinish = currentFinish();
      lastRenderedStain = currentStain() || NATURAL_STAIN_ID;
      lastRenderedTop = currentTop();
      lastRenderedTopStain = currentTopStain() || NATURAL_STAIN_ID;
      lastRenderedBase = currentBase() || 'black';
      pendingPick = lastRenderedFinish;
      pendingStain = lastRenderedStain;
      pendingTop = lastRenderedTop;
      pendingTopStain = lastRenderedTopStain;
      pendingBase = lastRenderedBase;
      flow = markRenderReady(flow);
      renderRetryWoods(offeredFinishes());
      placeLeadCard();
    } catch (err) {
      const timedOut = err && err.name === 'AbortError' && Date.now() - renderStarted >= RENDER_TIMEOUT_MS - 250;
      const aborted = err && err.name === 'AbortError' && !timedOut;
      if (!(aborted && restartAfterAbort)) {
        track('render_failed', {
          ...renderChoice,
          reason: renderFailureReason({ timedOut, aborted, network: !timedOut && !aborted }),
        });
      }
      const mapped = classifyVisualizerError({ aborted: aborted, timedOut: timedOut || (err && err.name === 'AbortError' && timedOut), status: 502 });
      if (aborted && restartAfterAbort) {
        restartAfterAbort = false;
      } else if (aborted) {
        flow = markRenderFailed(flow, classifyVisualizerError({ aborted: true }));
        setStatus(flow.error.message);
        setPreviewUi({ phase: 'error', message: flow.error.message, needsLead: previewUi.needsLead, retry: true });
      } else {
        flow = markRenderFailed(flow, mapped);
        setStatus(mapped.message, true);
        setPreviewUi({ phase: 'error', message: mapped.message, needsLead: previewUi.needsLead, retry: !!mapped.retry });
      }
      updateDock();
    } finally {
      window.clearTimeout(timer);
      stopProgressClock();
      const done = finishRender(renderGate);
      renderGate = done.gate;
      const queued = done.queuedFinish || (restartAfterAbort ? pendingWood : '');
      restartAfterAbort = false;
      remountTurnstile(generateWidget());
      abort = null;
      if (queued) {
        setBusy(true);
        requestPreview(String(queued).split('|')[0] || currentFinish());
      } else {
        setBusy(false);
        if (previewWrap && !previewWrap.hidden && previewUi.phase === 'ready') scrollPreviewIntoView();
      }
    }
  }

  function mockRoomPhoto() {
    const sample = document.createElement('canvas');
    sample.width = 1280;
    sample.height = 960;
    const ctx = sample.getContext('2d');
    ctx.fillStyle = '#F2EEE7';
    ctx.fillRect(0, 0, 1280, 960);
    ctx.fillStyle = '#1F1D1A';
    ctx.font = '600 42px Inter, sans-serif';
    ctx.fillText('Mock room photo for local preview', 64, 120);
    ctx.fillStyle = '#5E5850';
    ctx.font = '400 28px Inter, sans-serif';
    ctx.fillText('This is not a live render.', 64, 172);
    return sample.toDataURL('image/jpeg', 0.85);
  }

  function showMockLoading() {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') return;
    if ((params.get('mockLoading') !== '1' && params.get('mockPreparing') !== '1') || params.get('mockResult') === '1') return;
    photo = { blob: null, dataUrl: mockRoomPhoto(), type: 'image/jpeg' };
    if (thumbImg) thumbImg.src = photo.dataUrl;
    showRoomStill(photo.dataUrl);
    flow = markPhotoReady(flow);
    flow = goToStep(flow, 'table');
    flow = goToStep(flow, 'wood');
    flow = startRender(flow);
    setPreviewUi({ phase: 'rendering', message: '', needsLead: false, retry: false });
    setStep('generate');
    setBusy(true);
    if (params.get('mockPreparing') === '1') {
      pendingGenerate = 'as-shown';
      if (renderCopy) renderCopy.textContent = PREPARING_COPY;
      if (waitCopy) waitCopy.textContent = PREPARING_COPY;
      setStatus(PREPARING_COPY);
      return;
    }
    startProgressClock();
    setStatus('Mock loading state for local screenshots. This is not a live render.');
  }

  function showMockResult() {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') return;
    if (params.get('mockResult') !== '1') return;
    photo = { blob: null, dataUrl: mockRoomPhoto(), type: 'image/jpeg' };
    showRoomStill(photo.dataUrl);
    flow = markPhotoReady(flow);
    flow = goToStep(flow, 'table');
    flow = goToStep(flow, 'wood');
    flow = goToStep(flow, 'generate');
    const after = document.createElement('canvas');
    after.width = 1280;
    after.height = 960;
    const actx = after.getContext('2d');
    actx.fillStyle = '#E6EBE4';
    actx.fillRect(0, 0, 1280, 960);
    actx.fillStyle = '#3F5641';
    actx.fillRect(340, 420, 600, 180);
    actx.fillStyle = '#1F1D1A';
    actx.font = '600 42px Inter, sans-serif';
    actx.fillText('Mock preview with watermark', 64, 120);
    const img = new Image();
    img.onload = function () {
      previewClean = img.src;
      drawWatermark(img);
      if (beforeImg) beforeImg.src = photo.dataUrl;
      setPreviewShown(true);
      if (previewWait) previewWait.hidden = true;
      leadCard.hidden = false;
      flow = markRenderReady(flow);
      setPreviewUi({ phase: 'ready', message: '', needsLead: true, retry: false });
      remountTurnstile(leadForm);
      setStep('generate');
      setCompare(50);
      renderRetryWoods(offeredFinishes());
      placeLeadCard();
      scrollPreviewIntoView();
      setStatus('Mock result for local screenshots. This is not a live render.');
    };
    img.src = after.toDataURL('image/jpeg', 0.9);
  }

  if (fileInput) {
    fileInput.addEventListener('change', function () {
      if (fileInput.files && fileInput.files[0]) takeFile(fileInput.files[0], 'upload');
    });
  }
  if (cameraFile) {
    cameraFile.addEventListener('change', function () {
      if (cameraFile.files && cameraFile.files[0]) takeFile(cameraFile.files[0], 'camera');
    });
  }
  if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', function () { fileInput.click(); });
  }
  if (takeBtn) {
    takeBtn.addEventListener('click', function () {
      setCameraNote('');
      if (prefersNativeCapture() && cameraFile) cameraFile.click();
      else openDesktopCamera();
    });
  }
  if (cameraShutter) {
    cameraShutter.addEventListener('click', function () {
      if (!cameraVideo || !cameraVideo.videoWidth) return;
      const shot = document.createElement('canvas');
      shot.width = cameraVideo.videoWidth;
      shot.height = cameraVideo.videoHeight;
      shot.getContext('2d').drawImage(cameraVideo, 0, 0);
      shot.toBlob(function (blob) {
        if (!blob) return;
        cameraBlob = blob;
        showCapturedShot(URL.createObjectURL(blob));
      }, 'image/jpeg', 0.92);
    });
  }
  if (cameraRetake) {
    cameraRetake.addEventListener('click', function () {
      cameraBlob = null;
      if (cameraShot) {
        cameraShot.hidden = true;
        cameraShot.removeAttribute('src');
      }
      if (cameraVideo) cameraVideo.hidden = false;
      if (cameraShutter) cameraShutter.hidden = false;
      cameraRetake.hidden = true;
      if (cameraUse) cameraUse.hidden = true;
      if (cameraShutter) cameraShutter.focus();
    });
  }
  if (cameraUse) {
    cameraUse.addEventListener('click', function () {
      const blob = cameraBlob;
      closeCameraModal();
      if (blob) takeFile(blob, 'camera');
    });
  }
  if (cameraClose) cameraClose.addEventListener('click', closeCameraModal);
  if (cameraModal) {
    cameraModal.addEventListener('click', function (e) {
      if (e.target === cameraModal) closeCameraModal();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (!cameraModal || cameraModal.hidden) return;
    if (e.key === 'Escape') {
      closeCameraModal();
      return;
    }
    if (e.key !== 'Tab') return;
    const focusable = Array.prototype.slice.call(cameraModal.querySelectorAll('button')).filter(function (btn) {
      return !btn.hidden;
    });
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });
  if (drop) {
    ['dragenter', 'dragover'].forEach(function (name) {
      drop.addEventListener(name, function (e) { e.preventDefault(); drop.classList.add('is-drag'); });
    });
    ['dragleave', 'drop'].forEach(function (name) {
      drop.addEventListener(name, function (e) { e.preventDefault(); drop.classList.remove('is-drag'); });
    });
    drop.addEventListener('drop', function (e) {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) takeFile(file, 'upload');
    });
  }
  if (changeBtn) {
    changeBtn.addEventListener('click', function () {
      photo = null;
      photoCheckSeq += 1;
      lastRenderedFinish = '';
      lastRenderedStain = '';
      lastRenderedTop = '';
      lastRenderedTopStain = '';
      lastRenderedBase = '';
      pendingPick = '';
      pendingStain = '';
      pendingTop = '';
      pendingTopStain = '';
      pendingBase = '';
      twoToneTouched = false;
      previewClean = '';
      if (!limitActive()) setPreviewUi({ phase: 'idle', message: '', needsLead: false, retry: false });
      flow = createFlowState({ handles: handles, product: flow.table });
      showPhotoError('');
      setPhotoRejected(false);
      thumb.hidden = true;
      idle.hidden = false;
      drop.classList.remove('has-file');
      if (changeBtn) changeBtn.hidden = true;
      if (fileInput) fileInput.value = '';
      setPreviewShown(false);
      if (previewWait) previewWait.hidden = false;
      if (roomStill) roomStill.hidden = true;
      if (waitCopy) waitCopy.hidden = false;
      leadCard.hidden = true;
      setStep('photo');
    });
  }

  root.querySelectorAll('.viz-pick[data-handle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const handle = btn.getAttribute('data-handle');
      if (flow.step === 'table' && flow.table === handle) {
        setStep('wood');
        return;
      }
      selectTable(handle);
    });
  });
  root.querySelectorAll('[data-viz-card-continue]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const handle = btn.getAttribute('data-handle');
      if (handle && flow.table !== handle) selectTable(handle);
      setStep('wood');
    });
  });
  root.querySelectorAll('[data-viz-next]').forEach(function (btn) {
    btn.addEventListener('click', function () { setStep(btn.getAttribute('data-viz-next')); });
  });
  root.querySelectorAll('[data-viz-back]').forEach(function (btn) {
    btn.addEventListener('click', function () { setStep(btn.getAttribute('data-viz-back')); });
  });
  root.querySelectorAll('[data-viz-goto]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.disabled || btn.getAttribute('aria-disabled') === 'true') return;
      const step = btn.getAttribute('data-viz-goto');
      setStep(step);
    });
  });
  if (searchEl) {
    searchEl.addEventListener('input', function () {
      filters.query = searchEl.value || '';
      applyFilters();
    });
  }
  const moreFiltersBtn = root.querySelector('[data-viz-more-filters]');
  const moreFiltersPanel = root.querySelector('#viz-more-filters');
  if (moreFiltersBtn && moreFiltersPanel) {
    moreFiltersBtn.addEventListener('click', function () {
      const open = moreFiltersPanel.hidden;
      moreFiltersPanel.hidden = !open;
      moreFiltersBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  root.querySelectorAll('[data-viz-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const key = btn.getAttribute('data-viz-filter');
      const value = btn.getAttribute('data-value') || '';
      filters[key] = value;
      root.querySelectorAll('[data-viz-filter="' + key + '"]').forEach(function (other) {
        other.setAttribute('aria-pressed', other === btn ? 'true' : 'false');
      });
      applyFilters();
    });
  });
  root.querySelectorAll('input[name="finish"]').forEach(function (input) {
    input.addEventListener('change', function () {
      flow = selectFinish(flow, input.value, offeredFinishes());
      const natural = root.querySelector('input[name="stain"][value="natural"]');
      if (natural) natural.checked = true;
      if (isTwoToneFinish(input.value)) {
        revealTwoTonePicker();
        return;
      }
      syncStains(currentFinish());
      updateSummary();
      trackWoodSelected();
      updateDock();
    });
  });
  root.querySelectorAll('input[name="stain"]').forEach(function (input) {
    input.addEventListener('change', function () {
      if (input.disabled || limitActive()) return;
      flow = selectStain(flow, input.value, stainsForSpecies(currentFinish()));
      trackWoodSelected();
      updateSummary();
      if (flow.step === 'wood' || flow.hasPreview) scheduleChoiceRender();
    });
  });
  root.querySelectorAll('.viz-swatch[data-stain-id]').forEach(function (label) {
    label.addEventListener('click', function () {
      const id = label.getAttribute('data-stain-id');
      const input = label.querySelector('input');
      if (!id || (input && input.disabled) || currentFinish() === 'as-shown' || limitActive()) return;
      if (input) input.checked = true;
      flow = selectStain(flow, id, stainsForSpecies(currentFinish()));
      trackWoodSelected();
      updateSummary();
      scheduleChoiceRender();
    });
  });
  root.querySelectorAll('.viz-swatch[data-finish-id]').forEach(function (label) {
    label.addEventListener('click', function () {
      const id = label.getAttribute('data-finish-id');
      const input = label.querySelector('input');
      if (!id || (input && input.disabled) || flow.step !== 'wood' || limitActive()) return;
      pickWood(id);
    });
  });
  function pickTwoTonePart() {
    if (!isTwoToneFinish(currentFinish()) || limitActive()) return;
    twoToneTouched = true;
    syncTwoTone();
    updateSummary();
    trackWoodSelected();
    trackCurrentTwoTone();
  }
  root.querySelectorAll('.viz-swatch[data-top-id]').forEach(function (label) {
    label.addEventListener('click', function () {
      const id = label.getAttribute('data-top-id');
      const input = label.querySelector('input');
      if (!id || (input && input.disabled) || !isTwoToneFinish(currentFinish()) || limitActive()) return;
      if (input) input.checked = true;
      pickTwoTonePart();
    });
  });
  root.querySelectorAll('.viz-swatch[data-top-stain-id]').forEach(function (label) {
    label.addEventListener('click', function () {
      const id = label.getAttribute('data-top-stain-id');
      const input = label.querySelector('input');
      if (!id || (input && input.disabled) || !isTwoToneFinish(currentFinish()) || limitActive()) return;
      if (input) input.checked = true;
      pickTwoTonePart();
    });
  });
  root.querySelectorAll('.viz-swatch[data-base-id]').forEach(function (label) {
    label.addEventListener('click', function () {
      const id = label.getAttribute('data-base-id');
      const input = label.querySelector('input');
      if (!id || (input && input.disabled) || !isTwoToneFinish(currentFinish()) || limitActive()) return;
      if (input) input.checked = true;
      pickTwoTonePart();
    });
  });
  if (changeWoodBtn) {
    changeWoodBtn.addEventListener('click', function () {
      pendingGenerate = null;
      setStep('wood');
    });
  }
  if (retryWoods) {
    retryWoods.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-retry-finish]');
      if (!btn || btn.disabled || limitActive()) return;
      const id = btn.getAttribute('data-retry-finish');
      const input = root.querySelector('input[name="finish"][value="' + id + '"]');
      if (input && !input.disabled) input.checked = true;
      flow = selectFinish(flow, id, offeredFinishes());
      const naturalRetry = root.querySelector('input[name="stain"][value="natural"]');
      if (naturalRetry) naturalRetry.checked = true;
      if (isTwoToneFinish(id)) {
        setStep('wood');
        revealTwoTonePicker();
        renderRetryWoods(offeredFinishes());
        return;
      }
      syncStains(currentFinish());
      renderRetryWoods(offeredFinishes());
      updateSummary();
      trackWoodSelected();
      scrollPreviewIntoView();
      requestPreview(id);
    });
  }
  const previewComboBtn = root.querySelector('[data-viz-two-tone-preview]');
  if (previewComboBtn) {
    previewComboBtn.addEventListener('click', function () {
      if (!isTwoToneFinish(currentFinish()) || limitActive() || previewComboBtn.disabled) return;
      requestPreview(currentFinish());
    });
  }
  if (dockBtn) {
    dockBtn.addEventListener('click', function () {
      if (flow.rendering) {
        cancelPendingPreview();
        return;
      }
      if (flow.step === 'photo') setStep('table');
      else if (flow.step === 'table') setStep('wood');
      else if (flow.step === 'wood') {
        if (twoTonePreviewReady()) requestPreview(currentFinish());
        return;
      }
      else if (leadCard && !leadCard.hidden && (unlockGateActive() || flow.hasPreview)) scrollNoticeIntoView(leadCard);
      else if (waitingForToken()) {
        updateDock();
      } else if (flow.error && flow.error.retry) requestPreview(currentFinish());
    });
  }

  syncDockMetrics();
  if (selected) selectTable(selected.handle);
  else {
    root.querySelectorAll('.viz-pick[data-handle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', 'false');
    });
  }
  applyFilters();
  syncStepUi(false);
  remountTurnstile(generateWidget());
  ensureTurnstile(photoTurnstileScope());
  watchTurnstileToken();
  window.addEventListener('scroll', updateDock, { passive: true });
  if (thumbImg) thumbImg.addEventListener('load', fitThumbToPhoto);
  window.addEventListener('resize', function () {
    updateDock();
    syncDockMetrics();
    syncPhotoFrameCap();
  });

  if (cancelBtn) {
    cancelBtn.addEventListener('click', function () {
      cancelPendingPreview();
    });
  }
  if (retryBtn) retryBtn.addEventListener('click', function () {
    requestPreview(currentFinish());
  });

  if (compareRange) {
    compareRange.addEventListener('input', function () {
      setCompare(compareRange.value);
      if (renderCount && compareTrackedForRender !== renderCount) {
        compareTrackedForRender = renderCount;
        track('compare_slider_used', { product_slug: slug() });
      }
    });
  }
  if (toggleBtn && slider) {
    toggleBtn.addEventListener('click', function () {
      const mode = slider.getAttribute('data-mode') || 'split';
      const next = mode === 'split' ? 'before' : mode === 'before' ? 'after' : 'split';
      slider.setAttribute('data-mode', next);
      track('show_original_toggled', { product_slug: slug(), mode: next });
      toggleBtn.setAttribute('aria-pressed', next === 'split' ? 'false' : 'true');
      toggleBtn.textContent = next === 'split' ? 'Show original only' : next === 'before' ? 'Show preview only' : 'Show comparison slider';
      if (next === 'before') setCompare(100);
      else if (next === 'after') setCompare(0);
      else setCompare(50);
    });
  }

  if (download) {
    download.addEventListener('click', function () {
      if (!previewClean) return;
      const a = document.createElement('a');
      a.href = previewClean;
      a.download = 'foothills-room-preview.jpg';
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  if (leadForm) {
    leadForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const leadWasUnlock = !!previewUi.leadGate || !previewClean;
      if (!photo || !selected) {
        if (leadStatus) {
          leadStatus.hidden = false;
          leadStatus.textContent = !photo
            ? 'Add a room photo before unlocking more previews.'
            : 'Choose a dining table before unlocking more previews.';
          leadStatus.classList.add('is-error');
        }
        return;
      }
      const name = leadForm.querySelector('#viz-name');
      const email = leadForm.querySelector('#viz-email');
      let bad = null;
      [name, email].forEach(function (inp) {
        const ok = inp.value.trim() !== '' && (inp.type !== 'email' || /.+@.+\..+/.test(inp.value));
        inp.setAttribute('aria-invalid', ok ? 'false' : 'true');
        const err = document.getElementById(inp.getAttribute('aria-describedby') || '_');
        if (err) err.hidden = ok;
        if (!ok && !bad) bad = inp;
      });
      if (bad) { bad.focus(); return; }
      const btn = leadForm.querySelector('[type=submit]');
      if (btn) btn.disabled = true;
      if (leadStatus) { leadStatus.hidden = true; }
      try {
        const phone = leadForm.querySelector('#viz-phone');
        const opt = leadForm.querySelector('[name=omnisend]');
        const hp = leadForm.querySelector('[name=company_website]');
        const body = {
          name: name.value,
          email: email.value,
          phone: phone ? phone.value : '',
          omnisend: !!(opt && opt.checked),
          company_website: hp ? hp.value : '',
          'cf-turnstile-response': turnstileToken(leadForm),
          handle: selected.handle,
          finish: pendingPick || currentFinish(),
          stain: pendingStain || currentStain() || NATURAL_STAIN_ID,
          note: noteEl ? noteEl.value : '',
        };
        if (isTwoToneFinish(body.finish)) {
          body.top = pendingTop || currentTop();
          body.topStain = pendingTopStain || currentTopStain() || NATURAL_STAIN_ID;
          body.base = pendingBase || currentBase() || 'black';
        }
        if (photo.dataUrl) body.roomImage = photo.dataUrl;
        if (previewClean) {
          const previewBlob = await (await fetch(previewClean)).blob();
          body.previewImage = await blobToDataUrl(previewBlob);
        }
        const res = await fetch(root.getAttribute('data-lead'), {
          method: 'POST',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'fetch' },
          body: JSON.stringify(body),
        });
        const payload = await res.json().catch(function () { return {}; });
        if (!res.ok || !payload.ok) {
          if (leadStatus) {
            leadStatus.hidden = false;
            leadStatus.textContent = payload.error || 'We could not send that. Please call (864) 457-2400.';
            leadStatus.classList.add('is-error');
          }
          return;
        }
        const hadPreview = !!previewClean;
        track(leadWasUnlock ? 'unlock_form_submitted' : 'hires_requested', {
          product_slug: slug(),
          wood: pendingPick || currentFinish(),
          stain: pendingStain || currentStain() || NATURAL_STAIN_ID,
        });
        if (hadPreview && cleanImg) cleanImg.src = previewClean;
        if (unlock) unlock.hidden = !hadPreview;
        leadCard.hidden = true;
        if (leadStatus) leadStatus.hidden = true;
        showRemaining(payload.remaining, true);
        if (payload.remaining != null) setStatus(remainingCopy(payload.remaining));
        setPreviewUi({ phase: hadPreview ? 'ready' : 'idle', message: '', needsLead: false, retry: false });
        const finish = pendingPick || currentFinish();
        const stain = pendingStain || currentStain() || NATURAL_STAIN_ID;
        const stainInput = root.querySelector('input[name="stain"][value="' + stain + '"]');
        if (stainInput && !stainInput.disabled) stainInput.checked = true;
        const twoToneChanged = isTwoToneFinish(finish) && (
          (pendingTop || currentTop()) !== lastRenderedTop
          || (pendingTopStain || currentTopStain() || NATURAL_STAIN_ID) !== (lastRenderedTopStain || NATURAL_STAIN_ID)
          || (pendingBase || currentBase() || 'black') !== (lastRenderedBase || 'black')
        );
        if (!hadPreview || (finish && (finish !== lastRenderedFinish || stain !== (lastRenderedStain || NATURAL_STAIN_ID) || twoToneChanged))) requestPreview(finish);
      } catch (err) {
        if (leadStatus) {
          leadStatus.hidden = false;
          leadStatus.textContent = 'We could not send that. Please call (864) 457-2400.';
          leadStatus.classList.add('is-error');
        }
      } finally {
        if (btn) btn.disabled = false;
        resetTurnstile(leadForm);
      }
    });
  }

  const ctaEvents = { book_appointment_click: 'visualizer_book_visit', click_to_call: 'visualizer_call', text_us_click: 'visualizer_text' };
  document.addEventListener('click', function (e) {
    const link = e.target && e.target.closest ? e.target.closest('[data-track]') : null;
    if (!link || link.getAttribute('data-cta-location') !== 'visualizer') return;
    const name = ctaEvents[link.getAttribute('data-track')];
    if (name) track(name, { product_slug: slug(), cta_location: 'visualizer' });
  });

  showMockLoading();
  showMockResult();
}
