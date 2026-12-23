# Vernon Watch release pipeline

Run from the checkout using Node 24 or newer. Use `npm install` for local releases. GitHub runs the offline checks on the sanitized checkout with no private records or Cloudflare credentials. A manual run also probes the published feeds and reference pages. The separate live workflow checks the public site every six hours and on demand. The workflow has read-only repository permissions and cannot deploy.

## Commands

Use `npm run pipeline -- COMMAND`. To get a machine-readable report, use `node tools/pipeline.mjs COMMAND --json`. A failure exits with status 1. Warnings are reported separately.

| Command | What it does |
| --- | --- |
| `sources` | Read the three publisher endpoints, bilingual RSS, live headline status and five official references. |
| `login` | Start Wrangler device authorization and confirm access to the actual production project. |
| `doctor` | Check the selected local archive, Cloudflare settings, public sources and fourteen live Archie behaviors. |
| `check` | Copy inputs into a private temporary directory, rebuild the index and Worker, run the full project tests, audit the results and print a build digest. Works offline with dependencies installed. |
| `plan` | Run the isolated build and source checks, then compare the static manifest with production. Show the base deployment ID, digest and changed paths. |
| `publish` | Rebuild, verify the approved plan, upload once through Wrangler, verify the deployment and previous version, check the live web assets and test Archie. |
| `verify` | Repeat live checks and compare the selected built site with production. |

## Sources and credentials

Select a trusted private source tree with `--root DIR` or `VERNON_ROOT`. The current directory is the default. A full checkout includes the private worker configuration, reviewed catalog, originals mapping, complaint packets, PDFs, OCR corpus, editorial news and tests. The public template has placeholders and cannot be published with this tool.

For `check`, `plan` or `publish`, supply `--archive SITE_DIR` to replace only PDFs and corpus.json in the temporary copy. Supply `--news FILE` for a reviewed bilingual news.json. The build regenerates the OCR index. The audit checks PDF identities, page counts, cited text, search postings, source aliases and both languages. Additional guide and Reading Room file hashes are pinned in tools/reference-pdfs.json. Retain the approved inputs outside Git for later builds. The live news reader retrieves City and Justice updates independently. Probes check availability and structure. They do not automatically add allegations, original documents or editorial translations.

Wrangler uses the normal profile unless `VERNON_WRANGLER_HOME` selects a private writable directory outside the site with mode 0700. Use the same profile for login and subsequent commands. A scoped CI environment can supply CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Keep credentials, raw CLI logs, private snapshots and reports out of the public tree. Only run builds on trusted sources.

## Publishing

1. Run `npm run pipeline -- plan --root "$VERNON_ROOT"`.
2. Inspect the changes, active production ID and SHA-256 digest. The digest covers static assets, the worker and headers. Cloudflare returns the static manifest separately.
3. Run `npm run pipeline -- publish --root "$VERNON_ROOT" --expect "$BASE_ID" --digest "$BUILD_DIGEST"` with the reviewed values and the same optional inputs. This is the only upload command.
4. Save the result privately. Use `verify` against the built release directory to repeat checks. Cloudflare's static manifest excludes the Worker and headers. Live questions exercise Worker behavior.

A separate review is needed for inventory or records changes. This release path preserves the current file set, PDFs, corpus and search index. The pipeline uses a clean Wrangler working directory to preserve production bindings and checks them before and after each upload. It records the previous deployment ID for recovery. It never automatically retries an upload or rolls back another release.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Browser showed consent but no project appeared | Check that the CLI received the active five-minute code. After a timeout run login again. Confirm the same profile and account with doctor. |
| CLI stalls or reports permissions errors | Keep the CLI dependencies, working copy and temporary build on local storage. Download cloud-only files before using them. Check available disk space and the private profile directory. |
| Missing inputs or stale search files | Restore matching PDFs and corpus, then run check. Review the first failed group before downstream errors. |
| Publisher warnings | Look for a blocked request, rate limit or stale update. An empty valid RSS channel can be normal. The site can serve prior successful headlines. |
| Changed deployment or uncertain upload | Inspect the active production ID and run verify before deciding whether to submit a new plan. For a confirmed regression, inspect the previous deployment in Cloudflare Pages before rolling back. |
| Chat regression | Check the named language and behavior in the source tests. The rate fixture is 12 of 55 for one review and must be revised when the reviewed source changes. |

## Archie evaluation

Each local release build runs a fixed regression sample of 2,000 question turns in 1,632 dialogues. The sample covers 1,000 turns per language and includes repeated follow-ups, 1,659 distinct phrasings, citation targets, deliberate name and case conflicts, and references to scanned pages. The runner blocks network requests and uses the built Worker with local static assets. It checks specified facts, exclusions and links. Passing this development sample does not establish accuracy on unseen visitor questions or test the hosted AI providers.

Use `npm run evaluate:archie` in a built checkout with the private archive. To save an aggregate comparison outside the checkout, run `node evaluation/quality-run.mjs . "$REPORT_FILE"`. For before-and-after comparisons, use the same evaluator on each root and compare the rubric, data and scorer digests. The release step requires all 500 baseline checks and 1,500 expanded checks and no invalid links or attempted network requests. Review the rubric when published coverage changes.

## Monitoring

The read-only workflow runs at 00:17, 06:17, 12:17 and 18:17 UTC. It checks eleven feeds and source endpoints, twelve bilingual conversation scenarios and four official City PDF digests. It invokes only fixed, synthetic public queries. A warning or failure marks the run unsuccessful and identifies the failing check in GitHub Actions. GitHub notification preferences determine alert delivery. No raw answers, PDF contents, private records, visitor histories or Cloudflare credentials are sent to the workflow.

To reproduce the public checks from a populated or public checkout, run `node tools/monitor.mjs` and `python3 -B tools/check-city.py`. The latter requires a Python installation with a working CA trust store. Changes to a City document require review of the upstream file and digest before revising `tools/city-digests.json`. Treat rate limits and connection errors separately from content changes.

## Private intake

Use Python 3.12 with PyMuPDF on a private host. Keep the state directory outside the site and repository. It must be owned by the operator and have mode 0700. Run `python3 -B tools/intake.py "$STATE"`. Incoming PDFs placed in `inbox/` are validated and deduplicated by SHA-256 alongside the four official City documents. The site's public headline feed supplies suggestions from known publishers. Links inside documents or feeds are never fetched. New files produce a manifest, page images and a review queue under `pending/`. Reprocessing verifies the stored files and leaves prior entries intact. Inspect any errors even when other items succeed.

For a disconnected run, use `--offline` to process the local inbox only. When the City host is unreachable, use `--snapshot` to refresh headlines and read previously verified PDFs in `city-cache/` named after keys in `tools/city-digests.json` with the extension `.pdf`. This mode checks the pinned SHA-256 for each file and cannot refresh a changed City document. The live GitHub check verifies the upstream files independently. Run the intake tests with `python3 -B -m unittest discover -s test -p intake_test.py`.

All intake and OCR output stays private. Compare candidate text against the visible original, check redactions and numbers, and review source scope before updating the approved archive. The code deployment tool rejects archive changes.

## Research and private review

The [research panel](https://vernonwatch.com/database/#research) uses reviewed complaint references, with a separate provisional collection. Its Spanish counterpart is at [Investigación](https://vernonwatch.com/es/database/#research). Subject filters use explicit role evidence. A mention, a recommendation and a personnel order have different meanings. The evidence filter refers to a file, and a recorded action may concern someone else. The 2026 chart excludes the referral while the full release count includes it.

Reports are generated in the browser. Downloading a report saves a self-contained HTML file with links to the original pages. Use the browser print command to save a PDF. Case years can differ from notice dates. Labels summarize selected records. They cannot establish a department-wide rate.

The build checks source identity, case references, dates, roles, page links and reviewed statements against `research-review.json`. Inspect the original record before changing a pin. Never regenerate the pins as a routine build step. An automatic check of a pin cannot establish whether a new statement is true.

The owner dashboard displays daily counts for completed responses, clarification requests, unverified answers, privacy refusals, rate limits, interruptions and errors. The counters use fixed categories, reset at UTC midnight, and contain no questions, answers, IP addresses or person identifiers. A response count measures service behavior only.

See [official publication discovery](discovery.md) for private intake and review. The live workflow checks the publication lists, and the offline workflow tests staging and the research routes.
