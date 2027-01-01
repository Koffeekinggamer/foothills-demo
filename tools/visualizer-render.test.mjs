import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PREPARING_COPY,
  TURNSTILE_TOKEN_TTL_MS,
  WOOD_PICK_DEBOUNCE_MS,
  createRenderGate,
  finishRender,
  noteWoodPick,
  planRender,
  tokenIsFresh,
} from '../src/data/visualizer-render.mjs';

test('picking a wood starts one render, and a double tap of the same chip is ignored', () => {
  let gate = createRenderGate();
  const first = noteWoodPick(gate, 'as-shown', 1000);
  assert.equal(first.accepted, true);
  gate = first.gate;
  const plan = planRender(gate, 'as-shown', { tokenReady: true, widgetPresent: true });
  assert.equal(plan.action, 'start');
  gate = plan.gate;
  assert.equal(gate.inFlight, true);
  const again = noteWoodPick(gate, 'as-shown', 1000 + WOOD_PICK_DEBOUNCE_MS - 1);
  assert.equal(again.accepted, false);
  const duplicate = planRender(gate, 'as-shown', { tokenReady: true, widgetPresent: true });
  assert.equal(duplicate.action, 'ignore');
  assert.equal(duplicate.gate.inFlight, true);
});

test('a later wood during a render queues only the latest choice and never starts a second request', () => {
  let gate = createRenderGate();
  gate = noteWoodPick(gate, 'oak', 2000).gate;
  gate = planRender(gate, 'oak', { tokenReady: true }).gate;
  const cherry = planRender(gate, 'cherry', { tokenReady: true });
  assert.equal(cherry.action, 'restart');
  gate = cherry.gate;
  const walnut = planRender(gate, 'natural-walnut', { tokenReady: true });
  assert.equal(walnut.action, 'restart');
  assert.equal(walnut.gate.queuedFinish, 'natural-walnut');
  assert.equal(walnut.gate.inFlight, true);
  const done = finishRender(walnut.gate);
  assert.equal(done.queuedFinish, 'natural-walnut');
  assert.equal(done.gate.inFlight, false);
  const next = planRender(done.gate, done.queuedFinish, { tokenReady: true });
  assert.equal(next.action, 'start');
});

test('a missing or expired Turnstile token waits, then a fresh token can start', () => {
  let gate = createRenderGate();
  const waiting = planRender(gate, 'hickory', { tokenReady: false, widgetPresent: true });
  assert.equal(waiting.action, 'wait-token');
  assert.equal(waiting.gate.inFlight, false);
  assert.equal(PREPARING_COPY, 'Preparing your preview');
  assert.equal(/[\u2026.]{3}|…/.test(PREPARING_COPY), false);
  gate = { ...waiting.gate, tokenIssuedAt: 10_000 };
  assert.equal(tokenIsFresh(gate.tokenIssuedAt, 10_000 + TURNSTILE_TOKEN_TTL_MS - 1), true);
  assert.equal(tokenIsFresh(gate.tokenIssuedAt, 10_000 + TURNSTILE_TOKEN_TTL_MS), false);
  const ready = planRender(gate, 'hickory', { tokenReady: true, widgetPresent: true });
  assert.equal(ready.action, 'start');
  const spent = finishRender(ready.gate);
  assert.equal(spent.gate.tokenIssuedAt, 0);
  assert.equal(tokenIsFresh(spent.gate.tokenIssuedAt, 20_000), false);
});
