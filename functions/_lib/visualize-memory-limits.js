/** In-memory VISUALIZER_LIMITS binding for unit tests. Serializes like a Durable Object. */

import { applyLedgerOp, emptyState } from '../../workers/visualizer-limits/src/ledger.js';

export function memoryLimits(state = emptyState()) {
  let chain = Promise.resolve();
  const handle = async (request) => {
    const url = new URL(typeof request === 'string' ? request : request.url);
    const op = url.pathname.replace(/^\//, '') || 'inspect';
    let payload = {};
    if (typeof request !== 'string' && request.method !== 'GET') {
      try { payload = await request.json(); } catch { payload = {}; }
    }
    const result = applyLedgerOp(state, op, payload, Date.now());
    const status = result.ok === false ? (result.status || 429) : 200;
    return new Response(JSON.stringify(result), {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8' },
    });
  };
  return {
    state,
    idFromName(name) { return String(name || 'visualizer-spend'); },
    get() {
      return {
        fetch(input, init) {
          const request = typeof input === 'string' ? new Request(input, init) : input;
          const run = chain.then(() => handle(request), () => handle(request));
          chain = run.then(() => undefined, () => undefined);
          return run;
        },
      };
    },
  };
}
