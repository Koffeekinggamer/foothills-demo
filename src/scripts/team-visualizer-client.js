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
import { WOOD_FINISHES } from '../data/visualizer.mjs';
import { TABLE_STAINS, stainsForSpecies } from '../data/table-stains.mjs';

const FINISH_LABEL = Object.fromEntries(WOOD_FINISHES.map((row) => [row.id, row.label]));
const STAIN_LABEL = Object.fromEntries(TABLE_STAINS.map((row) => [row.id, row.label]));
const MAX_HISTORY = 12;
const SESSION_EXPIRED_ERROR = 'Staff session expired. Reload the page to sign in again.';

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
  const roomImg = root.querySelector('[data-team-room]');
  const empty = root.querySelector('[data-team-empty]');
  const slider = root.querySelector('[data-team-slider]');
  const beforeImg = root.querySelector('[data-team-before]');
  const afterImg = root.querySelector('[data-team-after-img]');
  const afterPane = root.querySelector('[data-team-after]');
  const compare = root.querySelector('[data-team-compare]');
  const statusEl = root.querySelector('[data-team-status]');
  const photoError = root.querySelector('[data-team-photo-error]');
  const renderBtn = root.querySelector('[data-team-render]');
  const downloadBtn = root.querySelector('[data-team-download]');
  const historyEl = root.querySelector('[data-team-history]');
  const stainField = root.querySelector('[data-team-stain-field]');
  const searchEl = root.querySelector('[data-team-search]');
  const spendEl = document.querySelector('[data-team-spend]');
  const cameraModal = root.querySelector('[data-team-camera]');
  const cameraVideo = root.querySelector('[data-team-camera-video]');
  const cameraShot = root.querySelector('[data-team-camera-shot]');

  let photo = null;
  let selected = null;
  let previewClean = '';
  let cameraStream = null;
  let cameraBlob = null;
  let cameraShotUrl = '';
  const history = [];

  function asset(path) {
    return base + String(path || '').replace(/^\//, '');
  }

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.hidden = !msg;
    statusEl.textContent = msg || '';
    statusEl.classList.toggle('is-error', !!isError);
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

  function updateRenderEnabled() {
    if (renderBtn) renderBtn.disabled = !(photo && selected);
  }

  function setCompare(value) {
    const n = Math.max(0, Math.min(100, Number(value) || 0));
    if (afterPane) afterPane.style.clipPath = `inset(0 0 0 ${n}%)`;
    if (slider) slider.style.setProperty('--team-split', `${n}%`);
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
    try {
      const blob = await preparePhoto(file);
      const dataUrl = await blobToDataUrl(blob);
      photo = { blob, dataUrl, type: 'image/jpeg' };
      if (roomImg) {
        roomImg.src = dataUrl;
        roomImg.hidden = false;
      }
      if (empty) empty.hidden = true;
      if (slider) slider.hidden = true;
      if (downloadBtn) downloadBtn.hidden = true;
      previewClean = '';
      updateRenderEnabled();
    } catch (err) {
      showPhotoError(teamPhotoErrorMessage(err && err.kind ? err.kind : 'read'));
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

  function closeCamera() {
    stopCamera();
    revokeCameraShotUrl();
    cameraBlob = null;
    if (cameraModal) cameraModal.hidden = true;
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
      if (cameraModal) cameraModal.hidden = false;
    } catch {
      fileInput?.click();
    }
  }

  function pushHistory(entry) {
    history.unshift(entry);
    if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
    if (!historyEl) return;
    historyEl.innerHTML = '';
    history.forEach((item, index) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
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
    if (beforeImg) beforeImg.src = item.before;
    if (afterImg) afterImg.src = item.preview;
    if (roomImg) roomImg.hidden = true;
    if (empty) empty.hidden = true;
    if (slider) slider.hidden = false;
    if (downloadBtn) downloadBtn.hidden = false;
    setCompare(50);
  }

  async function runRender() {
    if (!photo || !selected) return;
    setStatus('Rendering the room preview.');
    if (renderBtn) renderBtn.disabled = true;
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
        setStatus(SESSION_EXPIRED_ERROR, true);
        return;
      }
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        setStatus(payload.error || 'We could not generate that preview.', true);
        return;
      }
      const preview = `data:${payload.mime || 'image/jpeg'};base64,${payload.image}`;
      const item = {
        preview,
        before: photo.dataUrl,
        title: `${selected.title}, ${currentFinish() === 'as-shown' ? 'as shown' : `${FINISH_LABEL[currentFinish()] || currentFinish()}${currentStain() ? `, ${STAIN_LABEL[currentStain()] || currentStain()}` : ''}`}`,
      };
      showPreview(item);
      pushHistory(item);
      setStatus('Preview ready.');
      loadSpend();
    } catch {
      setStatus('We could not generate that preview.', true);
    } finally {
      updateRenderEnabled();
    }
  }

  async function loadSpend() {
    if (!spendEl) return;
    try {
      const res = await fetch(root.getAttribute('data-spend'), {
        redirect: 'manual',
        headers: { Accept: 'application/json' },
      });
      if (res.type === 'opaqueredirect' || res.status === 401) {
        spendEl.textContent = SESSION_EXPIRED_ERROR;
        return;
      }
      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        spendEl.textContent = payload.error || 'Month spend unavailable';
        return;
      }
      spendEl.textContent = `Month spend: $${Number(payload.spentUsd).toFixed(2)} of $${payload.budgetUsd}`;
    } catch {
      spendEl.textContent = 'Month spend unavailable';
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
      title: selected ? selected.title : 'Mock table',
    };
    showPreview(item);
    pushHistory(item);
    if (spendEl) spendEl.textContent = 'Month spend: $12.40 of $500';
    setStatus('Mock result for local screenshots. This is not a live render.');
  }

  document.querySelector('[data-team-upload]')?.addEventListener('click', () => fileInput?.click());
  document.querySelector('[data-team-take]')?.addEventListener('click', openCamera);
  fileInput?.addEventListener('change', () => { if (fileInput.files?.[0]) takeFile(fileInput.files[0]); });
  cameraFile?.addEventListener('change', () => { if (cameraFile.files?.[0]) takeFile(cameraFile.files[0]); });
  root.querySelectorAll('.team-pick').forEach((btn) => {
    btn.addEventListener('click', () => selectTable(btn.getAttribute('data-handle')));
  });
  root.querySelectorAll('input[name="team-finish"]').forEach((input) => {
    input.addEventListener('change', syncStains);
  });
  searchEl?.addEventListener('input', () => {
    const q = (searchEl.value || '').trim().toLowerCase();
    root.querySelectorAll('[data-team-card]').forEach((card) => {
      card.hidden = q ? !(card.getAttribute('data-search') || '').includes(q) : false;
    });
  });
  renderBtn?.addEventListener('click', runRender);
  downloadBtn?.addEventListener('click', () => {
    if (!previewClean) return;
    const a = document.createElement('a');
    a.href = previewClean;
    a.download = 'foothills-team-room-preview.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  compare?.addEventListener('input', () => setCompare(compare.value));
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
    closeCamera();
    if (blob) takeFile(blob);
  });
  root.querySelector('[data-team-camera-close]')?.addEventListener('click', closeCamera);

  syncFinishes();
  updateRenderEnabled();
  if (wantsMockResult()) showMockResult();
  else loadSpend();
}
