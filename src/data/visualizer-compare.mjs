/** Shared before/after comparison slider state helpers. */

export function applyCompareValue(slider, afterPane, compareRange, value) {
  const n = Math.max(0, Math.min(100, Number(value) || 0));
  if (afterPane) afterPane.style.clipPath = `inset(0 0 0 ${n}%)`;
  if (slider) slider.style.setProperty('--viz-split', `${n}%`);
  if (compareRange) {
    compareRange.value = String(n);
    compareRange.setAttribute('aria-valuetext', `${n}% before, ${100 - n}% preview`);
  }
  return n;
}

export function resetCompareMode(slider, toggleBtn, setCompare) {
  if (slider) slider.setAttribute('data-mode', 'split');
  if (toggleBtn) {
    toggleBtn.setAttribute('aria-pressed', 'false');
    toggleBtn.textContent = 'Show original only';
  }
  if (setCompare) setCompare(50);
}

export function cycleCompareMode(slider, toggleBtn, setCompare) {
  if (!slider || !toggleBtn) return 'split';
  const mode = slider.getAttribute('data-mode') || 'split';
  const next = mode === 'split' ? 'before' : mode === 'before' ? 'after' : 'split';
  slider.setAttribute('data-mode', next);
  toggleBtn.setAttribute('aria-pressed', next === 'split' ? 'false' : 'true');
  toggleBtn.textContent = next === 'split'
    ? 'Show original only'
    : next === 'before'
      ? 'Show preview only'
      : 'Show comparison slider';
  if (setCompare) {
    if (next === 'before') setCompare(100);
    else if (next === 'after') setCompare(0);
    else setCompare(50);
  }
  return next;
}
