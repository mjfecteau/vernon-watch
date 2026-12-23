# Vernon Watch release pipeline

Run from the checkout using Node 24 or newer. Use `npm install` for local releases. GitHub runs the offline checks on the sanitized checkout with no private records or Cloudflare credentials. A manual run also probes the published feeds and reference pages. The workflow has read-only repository permissions and cannot deploy.

## Commands

Use `npm run pipeline -- COMMAND`. To get a machine-readable report, use `node tools/pipeline.mjs COMMAND --json`. A failure exits with status 1. Warnings are reported separately.

| Command | What it does |
| --- | --- |
| `sources` | Read the three publisher endpoints, bilingual RSS, live headline status and five official references. |
| `login` | Start Wrangler device authorization and confirm access to the actual production project. |
| `doctor` | Check the selected local archive, Cloudflare settings, public sources and six live Archie behaviors. |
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

Each local release build runs a fixed regression sample of 500 question turns in 452 dialogues. The sample covers 250 turns per language and includes repeated follow-ups, 465 distinct phrasings, citation targets, deliberate name and case conflicts, and references to scanned pages. The runner blocks network requests and uses the built Worker with local static assets. It checks specified facts, exclusions and links. Passing this development sample does not establish accuracy on unseen visitor questions or test the hosted AI providers.

Use `npm run evaluate:archie` in a built checkout with the private archive. To save an aggregate comparison outside the checkout, run `node evaluation/quality-run.mjs . "$REPORT_FILE"`. For before-and-after comparisons, use the same evaluator on each root and compare the rubric, data and scorer digests. The release step requires all 500 checks and no invalid links or attempted network requests. Review the rubric when published coverage changes.
