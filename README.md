# Vernon Watch

Source code for [vernonwatch.com](https://vernonwatch.com), an archive of Mount Vernon, New York police complaint records, and for Archie, its records assistant. Run by 914 Labs. Not affiliated with the City or the Police Department.

Archie answers from the published records and from City of Mount Vernon pages, in English and Spanish, with references to the source PDFs. A mention of a person in a file does not establish misconduct.

## What is here

- `src/`: Archie and the site worker
- `site/`: the website
- `test/`: tests
- `evaluation/`: scripts that ask Archie many questions at once

The original PDFs and their full scanned text (`site/corpus.json` and `site/records-index/`) are not included, because they can contain private contact details. Read the records at [vernonwatch.com/library](https://vernonwatch.com/library/). This code may be ahead of the live site.

## Run it

```
npm install
npm run build
npm test
```

Building and some tests need the PDFs and scanned text, which are not included.

It runs on Cloudflare Pages. To host your own copy, put your own IDs in `wrangler.toml`, set the owner address in `src/worker.js`, and see `.env.example` for settings. Never commit keys.

## Corrections

Email support@914labs.dev with the record link and page number. Please leave out private information.

## License

No license has been chosen yet, so all rights are reserved. Files in `site/vendor/` keep their own licenses.

## Release checks

[The Wrangler pipeline](docs/PIPELINE.md) checks archive inputs, English and Spanish Archie responses, public feeds and Cloudflare Pages. Run `npm run test:pipeline` for offline regression tests or `npm run pipeline -- sources` to check the public feeds. Neither needs production credentials. GitHub Actions runs offline tests on pushes to main and pull requests.
