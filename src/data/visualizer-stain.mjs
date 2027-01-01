/** Debounced stain and species render gate.
 *  Species then stain taps share one timer so they produce one render. */

export const STAIN_RENDER_DEBOUNCE_MS = 400;

export function renderChoiceKey(choice) {
  return `${choice?.finish || ''}|${choice?.stain || ''}`;
}

export function createStainRenderGate({
  delay = STAIN_RENDER_DEBOUNCE_MS,
  render,
  setTimeoutFn = setTimeout,
  clearTimeoutFn = clearTimeout,
} = {}) {
  let timer = 0;
  let pending = null;
  let inFlightKey = '';
  let seq = 0;

  function cancel() {
    if (timer) clearTimeoutFn(timer);
    timer = 0;
    pending = null;
  }

  function schedule(choice) {
    pending = choice;
    if (timer) clearTimeoutFn(timer);
    timer = setTimeoutFn(() => {
      timer = 0;
      const next = pending;
      pending = null;
      if (!next || typeof render !== 'function') return;
      const key = renderChoiceKey(next);
      if (key && key === inFlightKey) return;
      const token = ++seq;
      inFlightKey = key;
      Promise.resolve(render(next, token)).finally(() => {
        if (token === seq && inFlightKey === key) inFlightKey = '';
      });
    }, delay);
  }

  function markStarted(choice) {
    inFlightKey = renderChoiceKey(choice);
  }

  function currentSeq() {
    return seq;
  }

  return { schedule, cancel, markStarted, currentSeq };
}
