import {
  TEAM_JPEG_QUALITY,
  TEAM_MAX_BYTES,
  TEAM_MAX_LONG_EDGE,
  TEAM_MAX_SOURCE_BYTES,
  fitLongEdge,
  isAllowedTeamPhotoType,
  nextTeamFitPass,
  orientationDrawParams,
  orientedSize,
  readJpegOrientation,
  readJpegSize,
  shouldApplyExif,
  shouldLoadHeicConverter,
  teamPhotoErrorMessage,
} from '../data/team-visualizer-photo.mjs';
import {
  TEAM_PAGE_SIZE,
  filterTeamCatalog,
  paginateCatalog,
} from '../data/team-visualizer-catalog.mjs';
import { formatTeamError } from '../data/team-visualizer-errors.mjs';
import { applyCompareValue, cycleCompareMode, resetCompareMode } from '../data/visualizer-compare.mjs';
import { saveTeamRender } from '../data/team-visualizer-download.mjs';
import { WOOD_FINISHES } from '../data/visualizer.mjs';
import { TABLE_STAINS, stainsForSpecies } from '../data/table-stains.mjs';

const FINISH_LABEL = Object.fromEntries(WOOD_FINISHES.map((row) => [row.id, row.label]));
const STAIN_LABEL = Object.fromEntries(TABLE_STAINS.map((row) => [row.id, row.label]));
const MAX_HISTORY = 12;

export function bootTeamVisualizer() {
  const root = document.querySelector('[data-team-visualizer]');
  if (!root || root.getAttribute('data-ready') === 'true') return;
  root.setAttribute('data-ready', 'true');

  let catalog = [];
  try { catalog = JSON.parse((root.querySelector('[data-team-catalog]') || {}).textContent || '[]'); } catch { catalog = []; }
  const byHandle = Object.fromEntries(catalog.map((row) => [row.handle, row]));
  let base = root.getAttribute('data-base') || '/';
  if (base.slice(-1) !== '/') base += '/';

  const fileInput = document.querySelector('#team-photo');
  const cameraFile = document.querySelector('#team-camera-capture');
  const stageBox = root.querySelector('[data-team-stage-box]');
  const roomImg = root.querySelector('[data-team-room]');
  const empty = root.querySelector('[data-team-empty]');
  const compareWrap = root.querySelector('[data-team-compare-wrap]');
  const slider = root.querySelector('[data-team-slider]');
  const beforeImg = root.querySelector('[data-team-before]');
  const afterImg = root.querySelector('[data-team-after-img]');
  const afterPane = root.querySelector('[data-team-after]');
  const compare = root.querySelector('[data-team-compare]');
  const toggleBtn = root.querySelector('[data-team-toggle]');
  const loadingEl = root.querySelector('[data-team-loading]');
  const loadingTitle = root.querySelector('[data-team-loading-title]');
  const loadingSub = root.querySelector('[data-team-loading-sub]');
  const statusWrap = root.querySelector('[data-team-status-wrap]');
  const statusEl = root.querySelector('[data-team-status]');
  const reloadBtn = root.querySelector('[data-team-reload]');
  const photoError = root.querySelector('[data-team-photo-error]');
  const renderBtn = root.querySelector('[data-team-render]');
  const resultActions = root.querySelector('[data-team-result-actions]');
  const downloadBtn = root.querySelector('[data-team-download]');
  const actionHint = root.querySelector('[data-team-action-hint]');
  const historyEl = root.querySelector('[data-team-history]');
  const historyEmpty = root.querySelector('[data-team-history-empty]');
  const stainField = root.querySelector('[data-team-stain-field]');
  const searchEl = root.querySelector('[data-team-search]');
  const clearSearchBtn = root.querySelector('[data-team-clear-search]');
  const countEl = root.querySelector('[data-team-count]');
  const noResultsEl = root.querySelector('[data-team-no-results]');
  const showMoreBtn = root.querySelector('[data-team-show-more]');
  const cameraModal = root.querySelector('[data-team-camera]');
  const cameraVideo = root.querySelector('[data-team-camera-video]');
  const cameraShot = root.querySelector('[data-team-camera-shot]');
  const takeBtn = document.querySelector('[data-team-take]');

  const cardByHandle = new Map();
  root.querySelectorAll('[data-team-card]').forEach((card) => {
    const h = card.getAttribute('data-handle') || card.querySelector('.team-pick')?.getAttribute('data-handle');
    if (h) cardByHandle.set(h, card);
  });

  let photo = null;
  let selected = null;
  let previewClean = '';
  let previewHandle = '';
  let cameraStream = null;
  let cameraBlob = null;
  let cameraShotUrl = '';
  let activeFacet = 'all';
  let visibleLimit = TEAM_PAGE_SIZE;
  let isRendering = false;
  let elapsedTimer = null;
  const history = [];

  function setLoading(active, title = 'Rendering room preview…', sub = 'Usually 35 to 40 seconds.') {
    if (stageBox) stageBox.setAttribute('aria-busy', active ? 'true' : 'false');
    if (loadingEl) loadingEl.hidden = !active;
    if (loadingTitle && title) loadingTitle.textContent = title;
    if (loadingSub && sub) loadingSub.textContent = sub;
  }

  function stopElapsedTimer() {
    if (elapsedTimer) {
      clearInterval(elapsedTimer);
      elapsedTimer = null;
    }
  }

  function startElapsedTimer() {
    stopElapsedTimer();
    const started = Date.now();
    setLoading(true, 'Rendering room preview… 0s', 'Usually 35 to 40 seconds.');
    elapsedTimer = setInterval(() => {
      const sec = Math.max(1, Math.floor((Date.now() - started) / 1000));
      setLoading(true, `Rendering room preview… ${sec}s`, 'Usually 35 to 40 seconds.');
    }, 1000);
  }

  function setStatus(msg, { isError = false, reload = false } = {}) {
    if (!statusEl) return;
    const hasMsg = Boolean(msg);
    if (statusWrap) {
      statusWrap.hidden = !hasMsg;
      statusWrap.classList.toggle('is-error', isError);
    }
    statusEl.hidden = !hasMsg;
    statusEl.textContent = msg || '';
    statusEl.classList.toggle('is-error', isError);
    if (reloadBtn) reloadBtn.hidden = !reload;
  }

  function showPhotoError(msg) {
    if (!photoError) return;
    photoError.hidden = !msg;
    photoError.textContent = msg || '';
  }

  function currentFinish() {
    return root.querySelector('input[name="team-finish"]:checked')?.value || 'as-shown';
  }

  function currentStain() {
    return root.querySelector('input[name="team-stain"]:checked')?.value || 'natural';
  }

  function syncSteps() {
    const steps = root.querySelectorAll('[data-team-step]');
    const hasPhoto = Boolean(photo);
    const hasTable = Boolean(selected);
    const hasPreview = Boolean(previewClean);
    steps.forEach((el) => {
      const n = Number(el.getAttribute('data-team-step'));
      const done = (n === 1 && hasPhoto) || (n === 2 && hasTable) || (n === 3 && hasPhoto && hasTable) || (n === 4 && hasPreview);
      const active =
        (n === 1 && !hasPhoto) ||
        (n === 2 && hasPhoto && !hasTable) ||
        (n === 3 && hasPhoto && hasTable && !hasPreview) ||
        (n === 4 && hasPhoto && hasTable);
      el.classList.toggle('is-done', done);
      el.classList.toggle('is-active', !done && active);
    });
    if (actionHint) {
      if (!hasPhoto && !hasTable) actionHint.textContent = 'Add a room photo and pick a product to enable Render.';
      else if (!hasPhoto) actionHint.textContent = 'Add a room photo in Step 1 to enable Render.';
      else if (!hasTable) actionHint.textContent = 'Pick a product in Step 2 to enable Render.';
      else if (isRendering) actionHint.textContent = 'Rendering your preview…';
      else actionHint.textContent = 'Ready to render full-resolution preview.';
    }
  }

  function updateRenderEnabled() {
    if (renderBtn) renderBtn.disabled = isRendering || !(photo && selected);
    syncSteps();
  }

  function setCompare(value) {
    applyCompareValue(slider, afterPane, compare, value);
  }

  function applyCatalogFilter() {
    const query = (searchEl?.value || '').trim();
    if (clearSearchBtn) clearSearchBtn.hidden = !query;
    const matched = filterTeamCatalog(catalog, { query, facet: activeFacet });
    const page = paginateCatalog(matched, visibleLimit);
    const visibleHandles = new Set(page.visible.map((row) => row.handle));
    cardByHandle.forEach((card, handle) => {
      card.hidden = !visibleHandles.has(handle);
    });
    if (countEl) {
      countEl.textContent = page.total === 0
        ? '0 matches'
        : `Showing ${page.visible.length} of ${page.total}`;
    }
    if (noResultsEl) noResultsEl.hidden = page.total > 0;
    if (showMoreBtn) {
      showMoreBtn.hidden = !page.hasMore;
      showMoreBtn.textContent = `Show more (${page.remaining} remaining)`;
    }
  }

  function syncFinishes() {
    const allowed = new Set(selected?.finishes || ['as-shown']);
    root.querySelectorAll('[data-finish-id]').forEach((label) => {
      const id = label.getAttribute('data-finish-id');
      const on = allowed.has(id);
      label.hidden = !on;
      const input = label.querySelector('input');
      if (input) input.disabled = !on;
    });
    const checked = root.querySelector('input[name="team-finish"]:checked');
    if (!checked || checked.disabled) {
      const keep = root.querySelector('input[name="team-finish"][value="as-shown"]');
      if (keep) keep.checked = true;
    }
    syncStains();
  }

  function syncStains() {
    const finish = currentFinish();
    const stains = finish === 'as-shown' ? [] : (selected?.stains?.[finish] || stainsForSpecies(finish));
    if (stainField) stainField.hidden = !stains.length;
    root.querySelectorAll('[data-stain-id]').forEach((label) => {
      const id = label.getAttribute('data-stain-id');
      const on = stains.includes(id);
      label.hidden = !on;
      const input = label.querySelector('input');
      if (input) input.disabled = !on;
    });
    const checked = root.querySelector('input[name="team-stain"]:checked');
    if (!checked || checked.disabled) {
      const natural = root.querySelector('input[name="team-stain"][value="natural"]');
      if (natural) natural.checked = true;
    }
  }

  function selectTable(handle) {
    const row = byHandle[handle];
    if (!row) return;
    selected = row;
    root.querySelectorAll('.team-pick').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-handle') === handle ? 'true' : 'false');
    });
    syncFinishes();
    updateRenderEnabled();
  }

  function canvasToBlob(canvasEl, type, quality) {
    return new Promise((resolve, reject) => {
      canvasEl.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob'))), type, quality);
    });
  }

  function loadHtmlImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('read')); };
      img.src = url;
    });
  }

  async function decodeFile(file, meta = {}) {
    try {
      if (window.createImageBitmap) {
        const bitmap = await createImageBitmap(file, { imageOrientation: 'none' }).catch(() => createImageBitmap(file));
        return { source: bitmap, raw: true, nativeDecoded: true };
      }
    } catch { /* try HEIC converter next */ }
    if (shouldLoadHeicConverter({ type: meta.type || file.type, name: meta.name || file.name, nativeDecoded: false })) {
      // heic2any@0.0.4 is unmaintained; load it only after a HEIC file fails native decode.
      const mod = await import('heic2any');
      const convert = mod.default || mod;
      const converted = await convert({ blob: file, toType: 'image/jpeg', quality: TEAM_JPEG_QUALITY });
      const blob = Array.isArray(converted) ? converted[0] : converted;
      const bitmap = window.createImageBitmap ? await createImageBitmap(blob) : await loadHtmlImage(blob);
      return { source: bitmap, raw: false, nativeDecoded: false };
    }
    const img = await loadHtmlImage(file);
    return { source: img, raw: false, nativeDecoded: true };
  }

  async function preparePhoto(file) {
    if (!file) throw { kind: 'type' };
    if (!isAllowedTeamPhotoType(file.type, file.name)) throw { kind: 'type' };
    if (file.size > TEAM_MAX_SOURCE_BYTES) throw { kind: 'size' };
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const orientation = readJpegOrientation(bytes);
    const jpegSize = readJpegSize(bytes);
    const sourceBlob = new Blob([bytes], { type: file.type || '' });
    const loaded = await decodeFile(sourceBlob, { type: file.type, name: file.name });
    const bitmap = loaded.source;
    const rawW = bitmap.width || bitmap.naturalWidth;
    const rawH = bitmap.height || bitmap.naturalHeight;
    const applyExif = loaded.raw && shouldApplyExif({
      orientation,
      bitmapWidth: rawW,
      bitmapHeight: rawH,
      jpegWidth: jpegSize && jpegSize.width,
      jpegHeight: jpegSize && jpegSize.height,
    });
    const orient = applyExif ? orientation : 1;
    const sized = orientedSize(rawW, rawH, orient);
    const fitted = fitLongEdge(sized.width, sized.height, TEAM_MAX_LONG_EDGE);
    let width = fitted.width;
    let height = fitted.height;
    let quality = TEAM_JPEG_QUALITY;
    const canvasEl = document.createElement('canvas');
    const draw = (w, h) => {
      canvasEl.width = w;
      canvasEl.height = h;
      const ctx = canvasEl.getContext('2d');
      ctx.save();
      ctx.scale(w / sized.width, h / sized.height);
      const params = orientationDrawParams(orient, rawW, rawH);
      ctx.translate(params.translateX, params.translateY);
      if (params.rotate) ctx.rotate(params.rotate);
      ctx.scale(params.scaleX, params.scaleY);
      ctx.drawImage(bitmap, 0, 0, rawW, rawH);
      ctx.restore();
    };
    draw(width, height);
    let blob = await canvasToBlob(canvasEl, 'image/jpeg', quality);
    for (let i = 0; i < 8; i++) {
      const next = nextTeamFitPass({ quality, bytes: blob.size, width, height, target: TEAM_MAX_BYTES });
      if (next.done) break;
      quality = next.quality;
      width = next.width;
      height = next.height;
      draw(width, height);
      blob = await canvasToBlob(canvasEl, 'image/jpeg', quality);
    }
    if (bitmap.close) bitmap.close();
    if (!blob || blob.size > TEAM_MAX_BYTES) throw { kind: 'size' };
    return blob;
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  async function takeFile(file) {
    showPhotoError('');
    setLoading(true, 'Preparing room photo…', 'Resizing and checking orientation.');
    try {
      const blob = await preparePhoto(file);
      const dataUrl = await blobToDataUrl(blob);
      photo = { blob, dataUrl, type: 'image/jpeg' };
      if (roomImg) {
        roomImg.src = dataUrl;
        roomImg.hidden = false;
      }
      if (empty) empty.hidden = true;
      if (compareWrap) compareWrap.hidden = true;
      if (resultActions) resultActions.hidden = true;
      previewClean = '';
      previewHandle = '';
      updateRenderEnabled();
    } catch (err) {
      showPhotoError(teamPhotoErrorMessage(err && err.kind ? err.kind : 'read'));
    } finally {
      setLoading(false);
    }
  }

  function prefersNativeCapture() {
    try { if (window.matchMedia('(pointer: coarse)').matches) return true; } catch { /* ignore */ }
    return (navigator.maxTouchPoints || 0) > 0 && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  }

  function stopCamera() {
    if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
    if (cameraVideo) cameraVideo.srcObject = null;
  }

  function revokeCameraShotUrl() {
    if (cameraShotUrl) {
      URL.revokeObjectURL(cameraShotUrl);
      cameraShotUrl = '';
    }
  }

  function closeCamera({ restoreFocus = true } = {}) {
    stopCamera();
    revokeCameraShotUrl();
    cameraBlob = null;
    if (cameraModal) cameraModal.hidden = true;
    if (restoreFocus && takeBtn) takeBtn.focus();
  }

  async function openCamera() {
    if (prefersNativeCapture() && cameraFile) {
      cameraFile.click();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      fileInput?.click();
      return;
    }
    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (cameraVideo) cameraVideo.srcObject = cameraStream;
      if (cameraShot) cameraShot.hidden = true;
      if (cameraVideo) cameraVideo.hidden = false;
      root.querySelector('[data-team-camera-shutter]').hidden = false;
      root.querySelector('[data-team-camera-retake]').hidden = true;
      root.querySelector('[data-team-camera-use]').hidden = true;
      if (cameraModal) {
        cameraModal.hidden = false;
        root.querySelector('[data-team-camera-shutter]')?.focus();
      }
    } catch {
      fileInput?.click();
    }
  }

  function pushHistory(entry) {
    history.unshift(entry);
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
    if (historyEmpty) historyEmpty.hidden = history.length > 0;
    if (!historyEl) return;
    historyEl.innerHTML = '';
    history.forEach((item, index) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      if (item.preview === previewClean) btn.classList.add('is-current');
      btn.setAttribute('aria-label', `Show render ${index + 1}: ${item.title}`);
      const img = document.createElement('img');
      img.src = item.preview;
      img.alt = `${item.title} preview`;
      img.width = 112;
      img.height = 84;
      btn.appendChild(img);
      btn.addEventListener('click', () => showPreview(item));
      li.appendChild(btn);
      historyEl.appendChild(li);
    });
  }

  function showPreview(item) {
    previewClean = item.preview;
    previewHandle = item.handle || selected?.handle || 'room-preview';
    if (beforeImg) beforeImg.src = item.before;
    if (afterImg) afterImg.src = item.preview;
    if (roomImg) roomImg.hidden = true;
    if (empty) empty.hidden = true;
    if (compareWrap) compareWrap.hidden = false;
    if (resultActions) resultActions.hidden = false;
    resetCompareMode(slider, toggleBtn, setCompare);
    syncSteps();
    if (historyEl) {
      historyEl.querySelectorAll('button').forEach((btn, idx) => {
        btn.classList.toggle('is-current', history[idx]?.preview === previewClean);
      });
    }
  }

  async function runRender() {
    if (!photo || !selected || isRendering) return;
    isRendering = true;
    setStatus('');
    updateRenderEnabled();
    startElapsedTimer();
    try {
      const res = await fetch(root.getAttribute('data-visualize'), {
        method: 'POST',
        redirect: 'manual',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          handle: selected.handle,
          finish: currentFinish(),
          stain: currentFinish() === 'as-shown' ? '' : currentStain(),
          image: photo.dataUrl,
          imageType: photo.type,
        }),
      });
      if (res.type === 'opaqueredirect' || res.status === 401) {
        const mapped = formatTeamError({ status: res.status, opaqueRedirect: res.type === 'opaqueredirect' });
        setStatus(mapped.message, { isError: true, reload: mapped.reload });
        return;
      }
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        const mapped = formatTeamError({ status: res.status, code: payload.code, error: payload.error });
        setStatus(mapped.message, { isError: true, reload: mapped.reload });
        return;
      }
      const preview = `data:${payload.mime || 'image/jpeg'};base64,${payload.image}`;
      const item = {
        preview,
        before: photo.dataUrl,
        handle: selected.handle,
        title: `${selected.title}, ${currentFinish() === 'as-shown' ? 'as shown' : `${FINISH_LABEL[currentFinish()] || currentFinish()}${currentStain() ? `, ${STAIN_LABEL[currentStain()] || currentStain()}` : ''}`}`,
      };
      showPreview(item);
      pushHistory(item);
      setStatus(`Preview ready: ${item.title}.`);
    } catch {
      const mapped = formatTeamError({});
      setStatus(mapped.message, { isError: true });
    } finally {
      stopElapsedTimer();
      setLoading(false);
      isRendering = false;
      updateRenderEnabled();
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
    return sample.toDataURL('image/jpeg', 0.85);
  }

  function wantsMockResult() {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') return false;
    return new URLSearchParams(window.location.search).get('mockResult') === '1';
  }

  function showMockResult() {
    if (!wantsMockResult()) return;
    photo = { blob: null, dataUrl: mockRoomPhoto(), type: 'image/jpeg' };
    if (catalog[0]) selectTable(catalog[0].handle);
    const finish = [...root.querySelectorAll('input[name="team-finish"]')].find((input) => !input.disabled && input.value !== 'as-shown');
    if (finish) {
      finish.checked = true;
      syncStains();
    }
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
    actx.fillText('Mock team preview', 64, 120);
    const item = {
      preview: after.toDataURL('image/jpeg', 0.9),
      before: photo.dataUrl,
      handle: selected ? selected.handle : 'mock-table',
      title: selected ? selected.title : 'Mock table',
    };
    showPreview(item);
    pushHistory(item);
    setStatus('Mock result for local screenshots. This is not a live render.');
  }

  document.querySelector('[data-team-upload]')?.addEventListener('click', () => fileInput?.click());
  takeBtn?.addEventListener('click', openCamera);
  reloadBtn?.addEventListener('click', () => window.location.reload());
  fileInput?.addEventListener('change', () => { if (fileInput.files?.[0]) takeFile(fileInput.files[0]); });
  cameraFile?.addEventListener('change', () => { if (cameraFile.files?.[0]) takeFile(cameraFile.files[0]); });
  root.querySelectorAll('.team-pick').forEach((btn) => {
    btn.addEventListener('click', () => selectTable(btn.getAttribute('data-handle')));
  });
  root.querySelectorAll('input[name="team-finish"]').forEach((input) => {
    input.addEventListener('change', syncStains);
  });
  searchEl?.addEventListener('input', () => {
    visibleLimit = TEAM_PAGE_SIZE;
    applyCatalogFilter();
  });
  clearSearchBtn?.addEventListener('click', () => {
    if (searchEl) {
      searchEl.value = '';
      searchEl.focus();
    }
    visibleLimit = TEAM_PAGE_SIZE;
    applyCatalogFilter();
  });
  root.querySelectorAll('[data-team-facet]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFacet = btn.getAttribute('data-team-facet') || 'all';
      visibleLimit = TEAM_PAGE_SIZE;
      root.querySelectorAll('[data-team-facet]').forEach((pill) => {
        const on = pill === btn;
        pill.classList.toggle('is-active', on);
        pill.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      applyCatalogFilter();
    });
  });
  root.querySelector('[data-team-reset-filters]')?.addEventListener('click', () => {
    if (searchEl) searchEl.value = '';
    activeFacet = 'all';
    visibleLimit = TEAM_PAGE_SIZE;
    root.querySelectorAll('[data-team-facet]').forEach((pill) => {
      const on = pill.getAttribute('data-team-facet') === 'all';
      pill.classList.toggle('is-active', on);
      pill.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    applyCatalogFilter();
    searchEl?.focus();
  });
  showMoreBtn?.addEventListener('click', () => {
    visibleLimit += TEAM_PAGE_SIZE;
    applyCatalogFilter();
  });
  renderBtn?.addEventListener('click', runRender);
  downloadBtn?.addEventListener('click', async () => {
    if (!previewClean) return;
    await saveTeamRender(previewClean, { handle: previewHandle || selected?.handle });
  });
  compare?.addEventListener('input', () => setCompare(compare.value));
  toggleBtn?.addEventListener('click', () => cycleCompareMode(slider, toggleBtn, setCompare));
  root.querySelector('[data-team-camera-shutter]')?.addEventListener('click', () => {
    if (!cameraVideo?.videoWidth) return;
    const shot = document.createElement('canvas');
    shot.width = cameraVideo.videoWidth;
    shot.height = cameraVideo.videoHeight;
    shot.getContext('2d').drawImage(cameraVideo, 0, 0);
    shot.toBlob((blob) => {
      if (!blob) return;
      cameraBlob = blob;
      if (cameraVideo) cameraVideo.hidden = true;
      if (cameraShot) {
        revokeCameraShotUrl();
        cameraShotUrl = URL.createObjectURL(blob);
        cameraShot.src = cameraShotUrl;
        cameraShot.hidden = false;
      }
      root.querySelector('[data-team-camera-shutter]').hidden = true;
      root.querySelector('[data-team-camera-retake]').hidden = false;
      root.querySelector('[data-team-camera-use]').hidden = false;
    }, 'image/jpeg', 0.92);
  });
  root.querySelector('[data-team-camera-retake]')?.addEventListener('click', () => {
    revokeCameraShotUrl();
    cameraBlob = null;
    if (cameraShot) cameraShot.hidden = true;
    if (cameraVideo) cameraVideo.hidden = false;
    root.querySelector('[data-team-camera-shutter]').hidden = false;
    root.querySelector('[data-team-camera-retake]').hidden = true;
    root.querySelector('[data-team-camera-use]').hidden = true;
  });
  root.querySelector('[data-team-camera-use]')?.addEventListener('click', () => {
    const blob = cameraBlob;
    closeCamera({ restoreFocus: false });
    if (blob) takeFile(blob);
  });
  root.querySelector('[data-team-camera-close]')?.addEventListener('click', () => closeCamera());
  root.querySelector('[data-team-camera-cancel]')?.addEventListener('click', () => closeCamera());
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && cameraModal && !cameraModal.hidden) {
      closeCamera();
    }
  });

  syncFinishes();
  applyCatalogFilter();
  updateRenderEnabled();
  if (wantsMockResult()) showMockResult();
}
