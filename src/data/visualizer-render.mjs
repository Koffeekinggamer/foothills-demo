/** Wood-pick render gate: debounce, one in-flight request, and Turnstile token age. */

export const WOOD_PICK_DEBOUNCE_MS = 500;
export const TURNSTILE_TOKEN_TTL_MS = 280000;
export const PREPARING_COPY = 'Preparing your preview';

export function createRenderGate() {
  return {
    inFlight: false,
    queuedFinish: null,
    lastPickAt: 0,
    lastPickFinish: '',
    tokenIssuedAt: 0,
  };
}

export function noteWoodPick(gate, finish, now, debounceMs = WOOD_PICK_DEBOUNCE_MS) {
  const id = String(finish || 'as-shown');
  const at = Number(now) || 0;
  if (gate.lastPickFinish === id && at - gate.lastPickAt < debounceMs) {
    return { gate, accepted: false };
  }
  return {
    gate: { ...gate, lastPickAt: at, lastPickFinish: id },
    accepted: true,
  };
}

export function tokenIsFresh(issuedAt, now, ttl = TURNSTILE_TOKEN_TTL_MS) {
  const issued = Number(issuedAt) || 0;
  if (!issued) return false;
  return (Number(now) || 0) - issued < ttl;
}

export function planRender(gate, finish, { tokenReady = true, widgetPresent = false } = {}) {
  const id = String(finish || 'as-shown');
  if (widgetPresent && !tokenReady) {
    return { gate: { ...gate, queuedFinish: id }, action: 'wait-token', finish: id };
  }
  if (gate.inFlight) {
    if (gate.queuedFinish === id || (!gate.queuedFinish && gate.lastPickFinish === id)) {
      return { gate, action: 'ignore', finish: id };
    }
    return { gate: { ...gate, queuedFinish: id }, action: 'restart', finish: id };
  }
  return { gate: { ...gate, inFlight: true, queuedFinish: null }, action: 'start', finish: id };
}

export function finishRender(gate) {
  const queued = gate.queuedFinish;
  return {
    gate: { ...gate, inFlight: false, queuedFinish: null, tokenIssuedAt: 0 },
    queuedFinish: queued,
  };
}
