import { verifyTeamAccess } from '../../_lib/team-access.js';
import { isTesterRequest } from '../../_lib/visualize-guard.js';
import { TEAM_PAUSED, readLedgerStatus } from '../../_lib/visualize-budget.js';
import { json } from '../../_lib/visualize-validate.js';
import { LEDGER_BUDGET_USD, LEDGER_STOP_USD } from '../../../workers/visualizer-limits/src/ledger.js';

const TEAM_HEADERS = { vary: 'Cf-Access-Jwt-Assertion, Origin' };

export async function handleTeamSpend(context) {
  const { request, env } = context;
  if (request.method !== 'GET') return json({ ok: false, error: 'Method not allowed' }, 405, TEAM_HEADERS);
  const access = await verifyTeamAccess(request, env);
  if (!access.ok) return json({ ok: false, error: access.error }, 401, TEAM_HEADERS);

  // Staff browsers must not see spend or budget totals; require admin/automation secret.
  if (!(await isTesterRequest(env, request))) {
    return json({ ok: false, error: 'Not available.' }, 403, TEAM_HEADERS);
  }

  const status = await readLedgerStatus(env);
  if (!status.ok) {
    return json({
      ok: false,
      error: TEAM_PAUSED,
      spentUsd: null,
      budgetUsd: LEDGER_BUDGET_USD,
      stopAtUsd: LEDGER_STOP_USD,
    }, 503, TEAM_HEADERS);
  }
  return json({
    ok: true,
    email: access.email,
    spentUsd: status.spentUsd,
    budgetUsd: status.budgetUsd,
    stopAtUsd: status.stopAtUsd,
    monthKey: status.monthKey,
  }, 200, TEAM_HEADERS);
}

export function onRequest(context) {
  return handleTeamSpend(context);
}
