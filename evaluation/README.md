# Offline Archie evaluation

Run these commands in the candidate source directory after building the candidate. Use a second, unmodified release folder for the original worker. Both folders need their own `site/_worker.js`, static assets and archive metadata, with `room-metadata.json` one directory above each source folder. Use the same Node version for both runs. The included D1 test adapter uses `node:sqlite`. This suite was run on Node 26.5.0.

```sh
node evaluation/run.mjs /absolute/path/to/original/source ../baseline-eval.json 3
node evaluation/run.mjs . ../after-eval.json 3
node evaluation/compare.mjs ../baseline-eval.json ../after-eval.json ../benchmark.md
```

The runner checks the local Worker request handler at the two public chat routes. It uses local archive assets, an empty in-memory SQLite database per scenario and no network. It never reads provider keys. It replays real preceding assistant messages within a scenario. Each repetition reuses the loaded worker module and starts fresh scenarios. A synthetic request identity separates scenarios. The local database adapter and assertions are outside the worker timing boundary, except for the worker's own queries. Replaying with the same frozen source documents allows the comparison script to reject changed fixtures.

The reference set is specific to this archive release. The named-officer checks use the count of unique complaint references in the reviewed subset, with explicit minimum and role limitations. Ranking checks use the smaller named-subject set. Aggregate numbers never treat mentions, related PDFs or recommendations as separately proved misconduct. Bilingual packet checks require the correct summary and outcome with a matching document and page links. The link checker validates local files and checks explicit PDF page bounds against source metadata. External links are never fetched. The suite does not independently audit scans against original paper records.

The original client requested a complete generation. In the interrupted case the original binding receives a thrown transport error. A binding requesting streaming receives a partial SSE frame then an unexpected close. See the separate provider unit tests for retries, quotas and routing. Live provider output, network timing, production D1 contention and billing require separate verification.

`EVAL_STRICT=1` turns any failure into a non-zero exit. By default the runner can record the original even when some checks fail. Comparison exits non-zero for regressions. Use `EVAL_SHOW='^en-rank-'` to inspect the five English ranking responses locally. Raw responses are omitted from the report files.

