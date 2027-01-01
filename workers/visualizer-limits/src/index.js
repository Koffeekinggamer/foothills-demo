import { applyLedgerOp, emptyState } from './ledger.js';

const STATE_KEY = 'ledger';

export class VisualizerLimits {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS ledger_state (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          json TEXT NOT NULL
        )
      `);
    });
  }

  loadState() {
    const rows = [...this.ctx.storage.sql.exec('SELECT json FROM ledger_state WHERE id = 1')];
    if (!rows.length) return emptyState();
    try {
      const parsed = JSON.parse(rows[0].json);
      return parsed && typeof parsed === 'object' ? parsed : emptyState();
    } catch {
      return emptyState();
    }
  }

  saveState(state) {
    this.ctx.storage.sql.exec(
      'INSERT INTO ledger_state (id, json) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET json = excluded.json',
      JSON.stringify(state),
    );
  }

  async fetch(request) {
    const url = new URL(request.url);
    const op = url.pathname.replace(/^\//, '') || 'inspect';
    let payload = {};
    if (request.method !== 'GET') {
      try { payload = await request.json(); } catch { payload = {}; }
    }
    const state = this.loadState();
    const result = applyLedgerOp(state, op, payload, Date.now());
    this.saveState(state);
    const status = result.ok === false ? (result.status || 429) : 200;
    return new Response(JSON.stringify(result), {
      status,
      headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    });
  }
}

export default {
  async fetch() {
    return new Response('visualizer-limits', { status: 200 });
  },
};
