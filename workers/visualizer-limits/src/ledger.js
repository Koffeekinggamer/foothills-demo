/** Shared OpenAI spend ledger and atomic visualizer counters.
 *  Used by the SQLite Durable Object and by in-memory tests. */

export const MONTHLY_BUDGET_MICROS = 500_000_000;
export const MONTHLY_HARD_STOP_MICROS = 480_000_000;
export const DAILY_ALERT_RATIO = 0.8;
export const MONTHLY_ALERT_RATIO = 0.8;
export const CIRCUIT_TTL_MS = 15 * 60 * 1000;
export const RESERVATION_TTL_MS = 3 * 60 * 1000;
export const CLASSIFY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const UNLOCK_EMAIL_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export const CLIENT_CAPS = {
  'public-site': {
    rendersPerDay: 75,
    rendersPerHour: 15,
    concurrentRenders: 3,
    classifyPerDay: 150,
    leadsPerDay: 30,
    visitorRendersPerDay: 6,
    visitorFreeRenders: 1,
    visitorClassifyPerDay: 10,
    visitorLeadsPerDay: 3,
    visitorUnlocksPerDay: 1,
    prefixRendersPerDay: 24,
    prefixClassifyPerDay: 30,
  },
  'team-app': {
    rendersPerDay: 200,
    rendersPerHour: 40,
    concurrentRenders: 6,
    classifyPerDay: 400,
    leadsPerDay: 0,
    visitorRendersPerDay: 40,
    visitorFreeRenders: 40,
    visitorClassifyPerDay: 40,
    visitorLeadsPerDay: 0,
    visitorUnlocksPerDay: 0,
    prefixRendersPerDay: 80,
    prefixClassifyPerDay: 80,
  },
};

export function emptyState() {
  return {
    monthKey: '',
    monthSpentMicros: 0,
    monthReservedMicros: 0,
    dayKey: '',
    hourKey: '',
    clients: {},
    reservations: {},
    classifyCache: {},
    emailUnlocks: {},
    circuitUntil: 0,
    circuitReason: '',
    alerts: { daily: '', monthly: '' },
  };
}

export function etParts(now = Date.now()) {
  const date = new Date(now);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  const dayKey = `${parts.year}-${parts.month}-${parts.day}`;
  const hourKey = `${dayKey}T${parts.hour}`;
  const monthKey = `${parts.year}-${parts.month}`;
  return { dayKey, hourKey, monthKey };
}

export function msUntilEtMidnight(now = Date.now()) {
  const { dayKey } = etParts(now);
  for (let add = 60_000; add <= 26 * 60 * 60 * 1000; add += 60_000) {
    if (etParts(now + add).dayKey !== dayKey) {
      let lo = add - 60_000;
      let hi = add;
      while (hi - lo > 1000) {
        const mid = Math.floor((lo + hi) / 2);
        if (etParts(now + mid).dayKey !== dayKey) hi = mid;
        else lo = mid;
      }
      return hi;
    }
  }
  return 60 * 60 * 1000;
}

function clientState(state, clientId, now = Date.now()) {
  if (!state.clients[clientId]) {
    const { dayKey, hourKey } = etParts(now);
    state.clients[clientId] = {
      dayKey,
      hourKey,
      rendersDay: 0,
      rendersHour: 0,
      classifyDay: 0,
      leadsDay: 0,
      concurrent: 0,
      visitors: {},
      prefixes: {},
    };
  }
  return state.clients[clientId];
}

function visitorState(client, networkKey, now = Date.now()) {
  if (!client.visitors[networkKey]) {
    const { dayKey } = etParts(now);
    client.visitors[networkKey] = {
      dayKey,
      renders: 0,
      classify: 0,
      leads: 0,
      unlocks: 0,
      inFlight: 0,
      queuedFinish: '',
    };
  }
  return client.visitors[networkKey];
}

function prefixState(client, prefixKey, now = Date.now()) {
  if (!prefixKey) return null;
  if (!client.prefixes[prefixKey]) {
    const { dayKey } = etParts(now);
    client.prefixes[prefixKey] = { dayKey, renders: 0, classify: 0 };
  }
  return client.prefixes[prefixKey];
}

function rollWindows(state, now) {
  const { dayKey, hourKey, monthKey } = etParts(now);
  if (!state.monthKey) {
    state.monthKey = monthKey;
  } else if (state.monthKey !== monthKey) {
    state.monthKey = monthKey;
    state.monthSpentMicros = 0;
    state.monthReservedMicros = 0;
    state.alerts.monthly = '';
  }
  if (!state.dayKey) {
    state.dayKey = dayKey;
  } else if (state.dayKey !== dayKey) {
    state.dayKey = dayKey;
    state.alerts.daily = '';
  }
  state.hourKey = hourKey;
  for (const client of Object.values(state.clients)) {
    if (!client.dayKey) {
      client.dayKey = dayKey;
    } else if (client.dayKey !== dayKey) {
      client.dayKey = dayKey;
      client.rendersDay = 0;
      client.classifyDay = 0;
      client.leadsDay = 0;
      client.visitors = {};
      client.prefixes = {};
    }
    if (!client.hourKey) {
      client.hourKey = hourKey;
    } else if (client.hourKey !== hourKey) {
      client.hourKey = hourKey;
      client.rendersHour = 0;
    }
  }
}

function expireReservations(state, now) {
  for (const [id, row] of Object.entries(state.reservations)) {
    if (row.status !== 'reserved') continue;
    if (now - row.createdAt < RESERVATION_TTL_MS) continue;
    releaseReservation(state, row, now, { expired: true });
  }
}

function expireCache(state, now) {
  for (const [key, row] of Object.entries(state.classifyCache)) {
    if (!row || row.exp <= now) delete state.classifyCache[key];
  }
  for (const [key, row] of Object.entries(state.emailUnlocks)) {
    const exp = typeof row === 'number' ? row : row?.exp;
    if (!exp || exp <= now) delete state.emailUnlocks[key];
  }
  for (const [id, row] of Object.entries(state.reservations)) {
    if (!row || row.status === 'reserved') continue;
    if (now - (row.createdAt || 0) > 2 * 24 * 60 * 60 * 1000) delete state.reservations[id];
  }
}

function capsFor(clientId) {
  return CLIENT_CAPS[clientId] || null;
}

function deny(code, error, extra = {}) {
  return { ok: false, code, error, status: extra.status || 429, ...extra };
}

function maybeAlert(state, clientId) {
  const caps = capsFor(clientId);
  const client = state.clients[clientId];
  const alerts = [];
  if (caps && client && state.alerts.daily !== state.dayKey) {
    if (client.rendersDay >= Math.ceil(caps.rendersPerDay * DAILY_ALERT_RATIO)) {
      state.alerts.daily = state.dayKey;
      alerts.push({
        kind: 'daily',
        clientId,
        used: client.rendersDay,
        cap: caps.rendersPerDay,
      });
    }
  }
  if (state.alerts.monthly !== state.monthKey) {
    if (state.monthSpentMicros + state.monthReservedMicros >= Math.floor(MONTHLY_HARD_STOP_MICROS * MONTHLY_ALERT_RATIO)) {
      state.alerts.monthly = state.monthKey;
      alerts.push({
        kind: 'monthly',
        spentMicros: state.monthSpentMicros + state.monthReservedMicros,
        capMicros: MONTHLY_HARD_STOP_MICROS,
      });
    }
  }
  return alerts;
}

function retryAfterSeconds(state, now, window) {
  if (window === 'hour') {
    const { hourKey } = etParts(now);
    for (let add = 1000; add <= 60 * 60 * 1000; add += 1000) {
      if (etParts(now + add).hourKey !== hourKey) return Math.ceil(add / 1000);
    }
    return 3600;
  }
  return Math.max(1, Math.ceil(msUntilEtMidnight(now) / 1000));
}

export function inspectState(state, now = Date.now()) {
  rollWindows(state, now);
  expireReservations(state, now);
  expireCache(state, now);
  return {
    ok: true,
    monthKey: state.monthKey,
    monthSpentMicros: state.monthSpentMicros,
    monthReservedMicros: state.monthReservedMicros,
    circuitUntil: state.circuitUntil,
    circuitOpen: state.circuitUntil > now,
    clients: state.clients,
  };
}

export function readClassifyCache(state, hash, now = Date.now()) {
  expireCache(state, now);
  const row = state.classifyCache[String(hash || '')];
  if (!row || row.exp <= now) return null;
  return { ok: row.verdict === 'ok', verdict: row.verdict, reason: row.reason || '' };
}

export function writeClassifyCache(state, hash, verdict, reason = '', now = Date.now()) {
  const key = String(hash || '');
  if (!key) return { ok: false };
  state.classifyCache[key] = {
    verdict: verdict === 'ok' ? 'ok' : 'reject',
    reason: String(reason || ''),
    exp: now + CLASSIFY_CACHE_TTL_MS,
  };
  return { ok: true };
}

export function tripCircuit(state, reason = 'quota', now = Date.now()) {
  state.circuitUntil = now + CIRCUIT_TTL_MS;
  state.circuitReason = String(reason || 'quota');
  return { ok: true, circuitUntil: state.circuitUntil };
}

export function queueFinish(state, clientId, networkKey, finish, now = Date.now()) {
  rollWindows(state, now);
  const caps = capsFor(clientId);
  if (!caps) return deny('unknown_client', 'Unknown visualizer client.', { status: 400 });
  const client = clientState(state, clientId);
  const visitor = visitorState(client, networkKey);
  visitor.queuedFinish = String(finish || '');
  return { ok: true, queuedFinish: visitor.queuedFinish, inFlight: visitor.inFlight };
}

export function readQueuedFinish(state, clientId, networkKey, now = Date.now()) {
  rollWindows(state, now);
  const client = state.clients[clientId];
  const visitor = client?.visitors?.[networkKey];
  return { ok: true, queuedFinish: visitor?.queuedFinish || '', inFlight: visitor?.inFlight || 0 };
}

function releaseReservation(state, row, now, { expired = false } = {}) {
  if (!row || row.status !== 'reserved') return;
  const client = clientState(state, row.clientId, now);
  const visitor = row.networkKey ? visitorState(client, row.networkKey, now) : null;
  const prefix = prefixState(client, row.prefixKey, now);
  state.monthReservedMicros = Math.max(0, state.monthReservedMicros - (row.costMicros || 0));
  if (row.kind === 'render') {
    client.rendersDay = Math.max(0, client.rendersDay - 1);
    client.rendersHour = Math.max(0, client.rendersHour - 1);
    client.concurrent = Math.max(0, client.concurrent - 1);
    if (visitor) {
      visitor.renders = Math.max(0, visitor.renders - 1);
      visitor.inFlight = Math.max(0, visitor.inFlight - 1);
    }
    if (prefix) prefix.renders = Math.max(0, prefix.renders - 1);
  } else if (row.kind === 'classify') {
    client.classifyDay = Math.max(0, client.classifyDay - 1);
    if (visitor) visitor.classify = Math.max(0, visitor.classify - 1);
    if (prefix) prefix.classify = Math.max(0, prefix.classify - 1);
  } else if (row.kind === 'lead') {
    client.leadsDay = Math.max(0, client.leadsDay - 1);
    if (visitor) visitor.leads = Math.max(0, visitor.leads - 1);
  }
  row.status = expired ? 'expired' : 'released';
}

export function reserve(state, input, now = Date.now()) {
  rollWindows(state, now);
  expireReservations(state, now);
  expireCache(state, now);

  const clientId = String(input?.clientId || '');
  const caps = capsFor(clientId);
  if (!caps) return deny('unknown_client', 'Unknown visualizer client.', { status: 400 });
  if (state.circuitUntil > now) {
    return deny('circuit_open', 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.', {
      status: 503,
      retryAfter: Math.max(1, Math.ceil((state.circuitUntil - now) / 1000)),
    });
  }

  const kind = String(input?.kind || '');
  const networkKey = String(input?.networkKey || '');
  const prefixKey = String(input?.prefixKey || '');
  const costMicros = Math.max(0, Math.round(Number(input?.costMicros) || 0));
  const unlocked = !!input?.unlocked;
  const emailKey = String(input?.emailKey || '');
  const client = clientState(state, clientId, now);
  const visitor = networkKey ? visitorState(client, networkKey, now) : null;
  const prefix = prefixState(client, prefixKey, now);

  if (kind === 'render' || kind === 'classify') {
    if (state.monthSpentMicros + state.monthReservedMicros + costMicros > MONTHLY_HARD_STOP_MICROS) {
      return deny('monthly_budget', 'Room previews are paused for this month. Please call (864) 457-2400.', {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
  }

  if (kind === 'render') {
    if (!networkKey) return deny('missing_network', 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.', { status: 503 });
    if (client.rendersDay >= caps.rendersPerDay) {
      return deny('daily_cap', "Today's preview limit is reached. Please try again tomorrow, or call (864) 457-2400.", {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
    if (client.rendersHour >= caps.rendersPerHour) {
      return deny('hourly_cap', 'Room previews are busy right now. Please try again shortly, or call (864) 457-2400.', {
        retryAfter: retryAfterSeconds(state, now, 'hour'),
      });
    }
    if (client.concurrent >= caps.concurrentRenders) {
      return deny('concurrent_cap', 'Room previews are busy right now. Please try again shortly, or call (864) 457-2400.', {
        retryAfter: 5,
      });
    }
    if (visitor.inFlight >= 1) {
      if (input?.finish) visitor.queuedFinish = String(input.finish);
      return deny('in_flight', 'A preview is already rendering for this connection. Please wait for it to finish.', {
        status: 409,
        retryAfter: 5,
        queuedFinish: visitor.queuedFinish,
      });
    }
    const visitorCap = unlocked ? caps.visitorRendersPerDay : caps.visitorFreeRenders;
    if (visitor.renders >= visitorCap) {
      const needsLead = !unlocked && visitor.renders < caps.visitorRendersPerDay;
      return deny(needsLead ? 'needs_lead' : 'visitor_cap', needsLead
        ? 'Fill out the information below to receive your hi-res image and 5 more previews.'
        : "You have reached today's preview limit. Please try again tomorrow, or call (864) 457-2400.", {
        needsLead,
        remaining: 0,
      });
    }
    if (prefix && prefix.renders >= caps.prefixRendersPerDay) {
      return deny('prefix_cap', "You have reached today's preview limit. Please try again tomorrow, or call (864) 457-2400.", {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
    client.rendersDay += 1;
    client.rendersHour += 1;
    client.concurrent += 1;
    visitor.renders += 1;
    visitor.inFlight += 1;
    if (prefix) prefix.renders += 1;
  } else if (kind === 'classify') {
    if (!networkKey) return deny('missing_network', 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.', { status: 503 });
    if (client.classifyDay >= caps.classifyPerDay) {
      return deny('classify_daily_cap', "Today's photo check limit is reached. Please try again tomorrow, or call (864) 457-2400.", {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
    if (visitor.classify >= caps.visitorClassifyPerDay) {
      return deny('classify_visitor_cap', "You have reached today's photo check limit. Please try again tomorrow, or call (864) 457-2400.", {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
    if (prefix && prefix.classify >= caps.prefixClassifyPerDay) {
      return deny('classify_prefix_cap', "You have reached today's photo check limit. Please try again tomorrow, or call (864) 457-2400.", {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
    client.classifyDay += 1;
    visitor.classify += 1;
    if (prefix) prefix.classify += 1;
  } else if (kind === 'lead') {
    if (!networkKey) return deny('missing_network', 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.', { status: 503 });
    if (client.leadsDay >= caps.leadsPerDay) {
      return deny('lead_daily_cap', "Today's form limit is reached. Please try again tomorrow, or call (864) 457-2400.", {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
    if (visitor.leads >= caps.visitorLeadsPerDay) {
      return deny('lead_visitor_cap', "You have reached today's form limit. Please try again tomorrow, or call (864) 457-2400.", {
        retryAfter: retryAfterSeconds(state, now, 'day'),
      });
    }
    client.leadsDay += 1;
    visitor.leads += 1;
  } else if (kind === 'unlock') {
    if (!networkKey || !emailKey) return deny('missing_network', 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.', { status: 503 });
    const existingEmail = state.emailUnlocks[emailKey];
    const existingExp = typeof existingEmail === 'number' ? existingEmail : existingEmail?.exp;
    if (existingEmail && existingExp > now) {
      return {
        ok: true,
        reuse: true,
        unlockId: existingEmail.unlockId || '',
        remainingHint: true,
      };
    }
    if (visitor.unlocks >= caps.visitorUnlocksPerDay) {
      return deny('unlock_visitor_cap', 'This connection already unlocked extra previews today. Please try again tomorrow, or call (864) 457-2400.');
    }
    visitor.unlocks += 1;
    const unlockId = String(input?.unlockId || '');
    state.emailUnlocks[emailKey] = { exp: now + UNLOCK_EMAIL_TTL_MS, unlockId };
    return { ok: true, reuse: false, unlockId, alerts: maybeAlert(state, clientId) };
  } else {
    return deny('unknown_kind', 'Unknown reservation kind.', { status: 400 });
  }

  state.monthReservedMicros += costMicros;
  const id = String(input?.reservationId || crypto.randomUUID());
  const remaining = kind === 'render'
    ? Math.max(0, (unlocked ? caps.visitorRendersPerDay : caps.visitorFreeRenders) - visitor.renders)
    : undefined;
  state.reservations[id] = {
    id,
    clientId,
    kind,
    networkKey,
    prefixKey,
    costMicros,
    createdAt: now,
    status: 'reserved',
    unlocked,
  };
  return {
    ok: true,
    reservationId: id,
    remaining,
    needsLead: kind === 'render' && !unlocked && remaining === 0,
    alerts: maybeAlert(state, clientId),
    queuedFinish: visitor?.queuedFinish || '',
  };
}

export function commit(state, reservationId, now = Date.now()) {
  rollWindows(state, now);
  expireReservations(state, now);
  const row = state.reservations[String(reservationId || '')];
  if (!row) return { ok: false, code: 'missing_reservation', status: 409 };
  if (row.status === 'committed') return { ok: true, already: true };
  if (row.status !== 'reserved') return { ok: false, code: 'not_reserved', status: 409 };
  const client = clientState(state, row.clientId, now);
  const visitor = row.networkKey ? visitorState(client, row.networkKey, now) : null;
  state.monthReservedMicros = Math.max(0, state.monthReservedMicros - (row.costMicros || 0));
  state.monthSpentMicros += row.costMicros || 0;
  if (row.kind === 'render') {
    client.concurrent = Math.max(0, client.concurrent - 1);
    if (visitor) visitor.inFlight = Math.max(0, visitor.inFlight - 1);
  }
  row.status = 'committed';
  const caps = capsFor(row.clientId);
  const remaining = row.kind === 'render' && visitor && caps
    ? Math.max(0, (row.unlocked ? caps.visitorRendersPerDay : caps.visitorFreeRenders) - visitor.renders)
    : undefined;
  return {
    ok: true,
    remaining,
    needsLead: row.kind === 'render' && !row.unlocked && remaining === 0,
    queuedFinish: visitor?.queuedFinish || '',
    alerts: maybeAlert(state, row.clientId),
  };
}

export function release(state, reservationId, now = Date.now()) {
  rollWindows(state, now);
  const row = state.reservations[String(reservationId || '')];
  if (!row) return { ok: true, missing: true };
  if (row.status !== 'reserved') return { ok: true, already: row.status };
  releaseReservation(state, row, now);
  return { ok: true };
}

export function resetVisitor(state, clientId, networkKey, now = Date.now()) {
  rollWindows(state, now);
  const caps = capsFor(clientId);
  if (!caps) return deny('unknown_client', 'Unknown visualizer client.', { status: 400 });
  if (!networkKey) return deny('missing_network', 'Room previews are temporarily unavailable. Please try again later, or call (864) 457-2400.', { status: 503 });
  const client = clientState(state, clientId, now);
  const visitor = client.visitors[networkKey];
  if (visitor) {
    if (visitor.inFlight) client.concurrent = Math.max(0, client.concurrent - visitor.inFlight);
    visitor.renders = 0;
    visitor.classify = 0;
    visitor.leads = 0;
    visitor.unlocks = 0;
    visitor.inFlight = 0;
    visitor.queuedFinish = '';
  }
  return { ok: true, cleared: true };
}

export function applyLedgerOp(state, op, payload = {}, now = Date.now()) {
  if (op === 'reserve') return reserve(state, payload, now);
  if (op === 'commit') return commit(state, payload.reservationId, now);
  if (op === 'release') return release(state, payload.reservationId, now);
  if (op === 'inspect') return inspectState(state, now);
  if (op === 'trip') return tripCircuit(state, payload.reason, now);
  if (op === 'cache-get') return { ok: true, cached: readClassifyCache(state, payload.hash, now) };
  if (op === 'cache-put') return writeClassifyCache(state, payload.hash, payload.verdict, payload.reason, now);
  if (op === 'queue') return queueFinish(state, payload.clientId, payload.networkKey, payload.finish, now);
  if (op === 'queue-get') return readQueuedFinish(state, payload.clientId, payload.networkKey, now);
  if (op === 'reset-visitor') return resetVisitor(state, payload.clientId, payload.networkKey, now);
  return { ok: false, code: 'unknown_op', status: 400 };
}
