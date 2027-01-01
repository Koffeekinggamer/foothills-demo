/** Shared monthly spend ledger for public and team visualizer calls.
 *
 *  Binding: VISUALIZER_LIMITS
 *  Preferred shape: { reserve, commit, release, status }
 *  Durable Object namespace: idFromName('visualizer-spend') plus fetch POST
 *  /reserve /commit /release /status with JSON bodies.
 *
 *  Calendar month is America/New_York. Budget $500. Stop new calls at $480.
 */

export const LEDGER_BUDGET_USD = 500;
export const LEDGER_STOP_USD = 480;
export const DEFAULT_RENDER_COST_USD = 0.2;
export const TEAM_PAUSED = 'Team renders paused. The monthly visualizer budget is unavailable.';
export const PUBLIC_PAUSED = 'Room previews are paused. Please call (864) 457-2400.';
export const BUDGET_ERROR = 'Visualizer renders are paused for the rest of this month.';

export function renderCostUsd(env) {
  const raw = Number(env?.VISUALIZER_RENDER_COST_USD);
  return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_RENDER_COST_USD;
}

export function nyMonthKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  return `${year}-${month}`;
}

export function nyDayKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = parts.find((part) => part.type === 'month')?.value;
  const day = parts.find((part) => part.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

function isProduction(env) {
  return String(env?.PUBLIC_SITE_MODE || '').trim().toLowerCase() === 'production';
}

async function rpc(stub, path, payload) {
  const res = await stub.fetch(`https://visualizer-limits/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok && data.ok !== false) return { ok: false, code: 'unavailable', status: res.status };
  return data;
}

export function ledgerFromEnv(env) {
  const binding = env?.VISUALIZER_LIMITS;
  if (!binding) return null;
  if (typeof binding.reserve === 'function' && typeof binding.commit === 'function' && typeof binding.release === 'function') {
    return binding;
  }
  if (typeof binding.get === 'function' && typeof binding.idFromName === 'function') {
    const stub = binding.get(binding.idFromName('visualizer-spend'));
    return {
      reserve: (payload) => rpc(stub, 'reserve', payload),
      commit: (payload) => rpc(stub, 'commit', payload),
      release: (payload) => rpc(stub, 'release', payload),
      status: () => rpc(stub, 'status', {}),
    };
  }
  return null;
}

export async function readLedgerStatus(env) {
  const ledger = ledgerFromEnv(env);
  if (!ledger || typeof ledger.status !== 'function') {
    if (isProduction(env)) return { ok: false, paused: true };
    return { ok: true, spentUsd: 0, budgetUsd: LEDGER_BUDGET_USD, stopAtUsd: LEDGER_STOP_USD, monthKey: nyMonthKey(), skipped: true };
  }
  try {
    const status = await ledger.status();
    if (!status || status.ok === false) return { ok: false, paused: true };
    return {
      ok: true,
      spentUsd: Number(status.spentUsd) || 0,
      budgetUsd: Number(status.budgetUsd) || LEDGER_BUDGET_USD,
      stopAtUsd: Number(status.stopAtUsd) || LEDGER_STOP_USD,
      monthKey: status.monthKey || nyMonthKey(),
    };
  } catch {
    return { ok: false, paused: true };
  }
}

export async function reserveRender(env, { source, actor } = {}) {
  const ledger = ledgerFromEnv(env);
  if (!ledger) {
    if (isProduction(env)) return { ok: false, paused: true, ledger: null };
    return { ok: true, skipped: true, ledger: null, reservationId: '' };
  }
  try {
    const reserved = await ledger.reserve({
      estimatedCostUsd: renderCostUsd(env),
      source: source || 'team',
      actor: actor || '',
      monthKey: nyMonthKey(),
    });
    if (!reserved || reserved.ok === false) {
      return {
        ok: false,
        paused: reserved?.code !== 'budget',
        budget: reserved?.code === 'budget',
        ledger,
        spentUsd: reserved?.spentUsd,
      };
    }
    return { ok: true, ledger, reservationId: reserved.reservationId, spentUsd: reserved.spentUsd };
  } catch {
    return { ok: false, paused: true, ledger };
  }
}

export async function commitRender(hold) {
  if (!hold?.ledger || !hold.reservationId) return;
  try { await hold.ledger.commit({ reservationId: hold.reservationId }); } catch { /* spend already reserved */ }
}

export async function releaseRender(hold) {
  if (!hold?.ledger || !hold.reservationId) return;
  try { await hold.ledger.release({ reservationId: hold.reservationId }); } catch { /* next reserve still checks budget */ }
}
