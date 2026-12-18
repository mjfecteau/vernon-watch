# Archie dual-provider upgrade (Groq + Cloudflare Workers AI)

Production-ready, strict free-tier AI router for Vernon Watch's Archie assistant.
No MSI, local inference, Ollama, or paid OpenAI APIs. No new runtime inference
provider beyond Groq and Cloudflare. Static Bootstrap UI and public-page hosting
are unchanged; authenticated admin access and 914 Labs credit are preserved.

## Architecture

```text
Visitor (Bootstrap UI: archie-ui.js + archie-stream.js parser)
  |  POST /records-ai/chat/completions (+/es)  body {messages, stream, archieStream}
  |  header X-Archie-Stream: 1  →  SSE: progress → meta → deltas → [DONE]
  v
chat() — builds archieRuntime(env, request) [src/inference.js]
  |  quota ledger (D1 archie_usage, compare-and-swap) [src/quota.js]
  |  dialogue state (deterministic, after safety checks) [src/dialogue.js]
  v
Deterministic first: emergency → privacy → records help → dialogue →
  catalog/ranking/statistics/directory → cached lookups (KV, hashed key only)
  |
  +-- model path (only via quota reservation) --> Groq (openai/gpt-oss-120b)
  |      primary by default; OpenAI-compatible /chat/completions; honors
  |      Retry-After; JSON mode for selectors; streaming guard for passages
  +-- failover --> Cloudflare Workers AI (@cf/openai/gpt-oss-120b)
  |      native AI binding; same quota/ledger accounting (Neurons)
  +-- exhausted/disabled --> archive lookup fallback (local index + AI Search
         hints re-validated against local pages; never model prose as fact)
  v
Evidence validation before any public output (src/evidence.js):
  quotes must be exact page substrings; allegations ≠ findings; page-level
  citations with local PDF links; refusal with archive links when unverified.
SSE framing [src/chat.js streamCompletion] matches the parser contract in
site/archie-stream.js: progress {searching|reviewing|preparing},
meta {kind,search,pose,lang}, choices[0].delta.content, [DONE].
Older clients (stream:true without the opt-in) keep the single-frame format.
```

## New modules (concatenated into site/_worker.js by build.js)

| File | Role |
|---|---|
| src/quota.js | D1 ledger, per-minute/day/request/token/Neuron budgets, shared reserves, circuit breakers, exponential backoff, Retry-After, provider health, strict free-tier gate |
| src/inference.js | archieRuntime, Groq + Workers AI transports, deadline/cancel, token accounting, failover (never retries the same model mid-stream), real streamed SSE token guard, quota-controlled semantic search |
| src/retrieval.js | Hybrid local + AI Search hints (re-validated locally), metadata filtering, chunking, rerank, dedupe, confidence threshold, provenance + page links, verified-passage extraction with stream-commit guard |
| src/dialogue.js | Multi-turn state: leader/follow-up scope, year change/reset, file/sustained/compare/first/second intents, fuzzy surname clarification (confirmation-gated), pronoun resolution (single-entry only), session isolation (bounded, validated user turns only) |

Build order in build.js: … review, chat, quota, inference, retrieval,
dialogue, news, worker. The stream parser asset site/archie-stream.js is
preloaded as `/archie-stream.js?v=stream1` alongside archie-ui.

## Free limits (verified Dec 15, 2026 — re-check provider docs periodically)

- Groq `openai/gpt-oss-120b` free plan: **10 req/min, 100 req/day,
  8,000 tokens/min, 200,000 tokens/day**.
  Sources: [Groq rate limits](https://console.groq.com/docs/rate-limits),
  [Groq models](https://console.groq.com/docs/models).
  (Cut from 30/1,000 on Dec 14, 2026 — defaults match the new values.)
- Cloudflare Workers AI: **10,000 Neurons/day free** on Workers Free and
  Paid; overage only on Workers Paid at **$0.011 per 1,000 Neurons**.
  Source: [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/).
  The default `ARCHIE_CF_NEURONS=9000` stays under the free allocation.

## Configuration

See [.env.example](.env.example) (placeholders only). Production:

```sh
cd source
wrangler secret put GROQ_API_KEY            # server-side only; never in browser JS
wrangler d1 execute archie_usage --file=migrations/0001_archie_usage.sql
# Optional tuning (wrangler secret put / env vars):
# ARCHIE_ENABLED, ARCHIE_PRIORITY=groq|cloudflare,
# ARCHIE_CF_FREE, ARCHIE_GROQ_FREE, ARCHIE_SEARCH_FREE (all 'true' to enable),
# ARCHIE_GROQ_RPM/RPD/TPM/TPD, ARCHIE_CF_RPM/RPD/NEURONS,
# ARCHIE_GROQ_SHARED_REQUESTS/TOKENS, ARCHIE_CF_SHARED_NEURONS,
# ARCHIE_TIMEOUT_MS, ARCHIE_BREAKER_FAILURES, ARCHIE_BACKOFF_MS,
# ARCHIE_OUTPUT_TOKENS, ARCHIE_EMBEDDING_NEURONS_PER_M
```

No `.wrangler/` output, corpus, or private data is uploaded anywhere by these
commands. `GROQ_API_KEY` was unavailable during this implementation; all
provider behavior was verified with mocked transports (see Testing).

## Admin dashboard (authenticated, no secrets or conversations)

`/admin/status` keeps its legacy fields (`provider`, `configured`, `catalog`,
`hosting_project`) and adds aggregate ledger metrics: `active` (groq |
cloudflare | documents), `ledger`, `priority`, per-provider `providers[]`
(status, remaining budgets, failures, latency), `requests`, `hits`,
`semantic`, `lookups`, `found`, `rejected`, `failovers`, `latencyMs`,
`firstMs`/`firstCount` (time to first token), `cfEquivalentUSD`,
`estimatedSpendUSD` (always 0 — free tier), shared reserves. The dashboard
renders them without exposing keys or user content.

## Testing

```sh
cd source
npm run build
npm test
node evaluation/run.mjs . ../after-eval.json 3
node evaluation/compare.mjs ../baseline-eval.json ../after-eval.json ../benchmark.md
```

- `npm test` runs the full unit suite (dialogue follow-ups, stream parser,
  admin auth, catalog, bilingual, reliability…).
- The offline evaluation replays 172 distinct bilingual questions (3 runs,
  Node 26.5.0) with local fixtures, an in-memory SQLite D1 adapter, and no
  network: `globalThis.fetch` throws on any attempt. Fault scenarios cover
  provider unavailability, rate limits, timeouts, and truncated streams via
  mocked bindings, including quota, embeddings-off, citation, and session
  isolation paths.
- Never edit `site/_worker.js` directly — it is build output. Baseline
  artifacts (`baseline-worker.js`, `baseline-eval.json`, …) are frozen.

## Deployment

Do not deploy without explicit authorization. When authorized:

```sh
cd source && npm run build && npm test && npx wrangler pages deploy site
```
