# Visualizer limits Worker

SQLite Durable Object that holds the shared OpenAI spend ledger and the atomic visualizer counters. Cloudflare Pages cannot define a Durable Object, so this Worker owns the class and Pages binds it as `VISUALIZER_LIMITS`.

Do not deploy this Worker or change Pages bindings from an agent session. The owner's team runs the commands below.

## What it stores

- Shared monthly OpenAI ledger for `public-site` and `team-app`: $500 per calendar month in America/New_York, hard stop at $480.
- Public site caps: 75 renders per day, 15 per hour, 3 concurrent, reset at midnight Eastern.
- Per network visitor caps, classifier caps, lead caps, one in-flight render per network, classify cache, circuit breaker.

The Durable Object name is `visualizer-spend` (`idFromName('visualizer-spend')`). The shared contract is `POST /reserve`, `/commit`, `/release`, and `/status`, matching the team app. Public site caps, classifier cache, circuit breaker, and preview reset stay on extra operations in the same object.

Team daily counters use the Durable Object America/New_York day. A client `daily.dayKey` is ignored if sent and is not required. PR #64 should stop sending `dayKey`. Team renders are capped at 60 per staff key per Eastern day. The Durable Object uses `min(daily.limit, 60)` when a limit is sent, and 60 when it is omitted. A reserve with a `daily` object and no `source` or `clientId` is treated as `team-app`.

While the quota circuit is tripped, both public and team reserves return `{ ok: false, code: "quota_paused", reason }`.

## Deploy

From this directory, after `npx wrangler login`:

```
npx wrangler deploy
```

That publishes the Worker named `visualizer-limits` and creates the SQLite Durable Object class `VisualizerLimits`.

## Bind to Cloudflare Pages

Pages project: the Foothills site (production and preview).

Dashboard:

1. Workers & Pages, open the Pages project.
2. Settings, Bindings, Add, Durable Object.
3. Variable name: `VISUALIZER_LIMITS`.
4. Durable Object namespace: `VisualizerLimits` from the `visualizer-limits` Worker.
5. Repeat for Production and Preview.
6. Redeploy Pages so the binding is live.

Wrangler Pages config equivalent:

```
[[durable_objects.bindings]]
name = "VISUALIZER_LIMITS"
class_name = "VisualizerLimits"
script_name = "visualizer-limits"
```

Local:

```
npx wrangler dev
```

in this directory, and in the repo root:

```
npx wrangler pages dev dist --do VISUALIZER_LIMITS=VisualizerLimits@visualizer-limits
```

## Pages runtime variables

Set these on the Pages project. Do not put secrets in git.

| Name | Required | Purpose |
|---|---|---|
| `VISUALIZER_LIMITS` | Yes | Durable Object binding above |
| `VISUALIZER_KV` | Yes | Existing KV namespace for unlock records and preview receipts |
| `VISUALIZER_TOKEN_SECRET` | Yes | HMAC root for purpose-specific keys. Missing secret returns 503. No `OPENAI_API_KEY` fallback |
| `TURNSTILE_SECRET_KEY` | Yes | Turnstile siteverify |
| `OPENAI_API_KEY` | Yes | Image edits and photo classification |
| `VISUALIZER_TESTER_SECRET` | Preview testers | Compared in constant time with the `X-Visualizer-Tester-Secret` header |
| `VISUALIZER_RENDER_COST_USD` | No | Estimated cost per render. Default `0.20` |
| `VISUALIZER_CLASSIFY_COST_USD` | No | Estimated cost per classifier call. Default `0.005` |
| `VISUALIZER_DISABLED` | No | Kill switch. `1` or `true` stops paid visualizer calls |
| `VISUALIZER_ALERT_WEBHOOK` | No | Optional POST target when daily or monthly use hits 80 percent |
| `VISUALIZER_TURNSTILE_HOSTS` | Preview | Extra Turnstile hostnames for authorized preview hosts, comma separated |

pages.dev hosts never serve public paid renders. Preview deployments make no paid calls unless the tester header matches `VISUALIZER_TESTER_SECRET`.
