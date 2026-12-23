# Official publication discovery

The inventory covers six publication pages. They are the City’s Internal Affairs page, its employee complaint page, Police Reform Commission reports, police annual reports, use-of-force reporting and the Justice Department findings page. Reports, blank forms and policy documents are reference material. Their presence does not establish a complaint, a disposition or an incident.

## Monitor

Run `python3 -B tools/discovery.py --check` from the project root. Python 3 and curl are required. The check compares eligible link IDs and paths with aggregate counts and SHA-256 fingerprints in `tools/discovery-baseline.json`. It exits nonzero when a source cannot be checked or its inventory changes. Logs include counts and source labels only. No PDFs or page text are retained by the check.

A new link, a renamed URL or a removed file needs review. Verify the issuer, document identity and scope in the private queue before accepting any baseline changes. A PDF replaced at an unchanged URL is detected on the next content staging pass. This link inventory cannot discover unlinked documents or a FOIL response sent directly to the requester.

## Private staging

Use an absolute, private directory outside the site and repository. It must be owned by the operator, mode 0700, with no symlink components. Use the same state directory as the existing intake job. Run the following in order.

```sh
umask 077
python3 -B tools/discovery.py --stage "$STATE"
python3 -B tools/intake.py "$STATE" --offline
```

Discovery writes content-addressed PDFs to the private inbox and retains each observed URL and revision in `discovery.json`. Intake validates files and prepares visible page images for review. Neither step publishes anything. One pass downloads at most 64 MiB of staged PDF content and accepts PDFs up to 48 MiB. Previously unseen IDs have priority. Inspect errors and deferred entries, then rerun the affected group.

Use `--group justice` or `--group city` to restrict the network pass to that publisher. If the private processing host cannot reach City pages, run `python3 -B tools/discovery.py --stage "$CITY_ONLY" --group city` on a trusted host using a separate private folder. Transfer its `discovery.json` and `inbox/` together over a trusted private channel. On the processing host, run the following.

```sh
python3 -B tools/discovery.py --stage "$STATE" --import-city "$CITY_COPY"
python3 -B tools/intake.py "$STATE" --offline
```

The importer verifies the City host and document ID, filename and SHA-256 against the transferred manifest. It performs no network requests. Checksums detect damaged copies. Their integrity depends on a trusted sender and secure transfer. Keep all documents, manifests and review output outside version control.

Run `python3 -B test/discovery_test.py` for offline tests.
