"""Find new official police publications without uploading documents or visitor data."""
import argparse
import fcntl
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import intake

CITY = 'https://www.mountvernonny.gov'
DOJ = 'https://www.justice.gov'
PAGES = {
    'internal': CITY + '/530/Internal-Affairs',
    'complaints': CITY + '/487/Commendation-or-Complaint-about-an-Emplo',
    'reform': CITY + '/517/Police-Reform-Commission',
    'annual': CITY + '/518/Annual-Reports-Monthly-Crime-Stats-Histo',
    'force': CITY + '/523/Use-of-Force-Reporting',
    'justice': DOJ + '/crt/case-document/findings-report-investigation-mount-vernon-police-department',
}
CITY_DOC = re.compile(r'https://www\.mountvernonny\.gov/DocumentCenter/View/([1-9]\d{0,8})(?:/[A-Za-z0-9._-]{1,250})?(?:\?bidId=)?')
DOJ_DOC = re.compile(r'https://www\.justice\.gov/crt/media/([1-9]\d{0,8})/dl(?:\?inline)?')
LABELS = re.compile(r'\b(?:complaints?|disciplin\w*|misconduct|internal affairs|police reform|use of force|civilian review|annual report\w*|findings report|investigat\w*|accountability|\b(?:cc|ia|uof) 20\d\d)\b', re.I)
PIN = Path(__file__).with_name('discovery-baseline.json')
LIMIT = 64 * 1024 * 1024


def doc_id(url):
    m = CITY_DOC.fullmatch(url)
    if m:
        return 'city-' + m[1]
    m = DOJ_DOC.fullmatch(url)
    if m:
        return 'justice-' + m[1]
    return None


class Anchors(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.source = source
        self.links = {}
        self.href = None
        self.anchors = 0

    def handle_starttag(self, tag, attrs):
        if tag != 'a':
            return
        attrs = dict(attrs)
        self.anchors += 1
        self.href = attrs.get('href')
        self.text = [attrs.get('aria-label') or '']

    def handle_data(self, data):
        if self.href:
            self.text.append(data)

    def handle_endtag(self, tag):
        if tag != 'a' or not self.href:
            return
        href, self.href = self.href, None
        if not (href.startswith('/') or href.startswith('https://')) or href.startswith('//'):
            return
        if re.search(r'[^!-~]|[\\%#]|\.\.', href):
            return
        try:
            url = urljoin(PAGES[self.source], href)
            key = doc_id(url)
        except ValueError:
            return
        if not key or key == 'city-12218' or (self.source == 'justice') != key.startswith('justice-'):
            return
        # The global accessibility footer, commendation templates and unrelated
        # crime-statistics tables must never become complaint evidence.
        label = re.sub(r'[^a-zA-Z0-9]+', ' ', ' '.join(self.text + [urlsplit(url).path]))
        if self.source in ('internal', 'justice') or LABELS.search(label):
            self.links[key] = url


def extract(source, data):
    text = data.decode('utf-8-sig', 'replace')
    intake.require(not re.search(r'challenge-platform|<title>\s*(?:access denied|just a moment|page not found)', text, re.I), 'challenge')
    p = Anchors(source)
    p.feed(text)
    p.close()
    intake.require(p.anchors and len(p.links) <= 100, 'invalid page')
    intake.require(p.links or source == 'internal' and re.search(r'internal affairs', text, re.I), 'missing document list')
    return p.links


def get(url, ceiling):
    # curl uses the platform CA trust store, including on macOS. No cookies,
    # credentials, proxy passed in page text or automatic redirects.
    with tempfile.TemporaryDirectory() as tmp:
        head = Path(tmp) / 'headers'
        body = Path(tmp) / 'body'
        response = subprocess.run([
            'curl', '--disable', '--proto', '=https', '--connect-timeout', '8', '--max-time', '25',
            '--max-filesize', str(ceiling), '--silent', '-A', 'VernonWatch/1.0',
            '--dump-header', str(head), '--output', str(body),
            '--write-out', '%{http_code}', '--url', url,
        ], check=True, capture_output=True, timeout=30)
        status = int(response.stdout)
        meta = head.read_bytes().decode('iso8859-1').strip().split('\r\n\r\n')[-1]
        headers = {k.lower(): v.strip() for k, v in (line.split(':', 1) for line in meta.splitlines() if ':' in line)}
        return status, headers, intake.read(body, ceiling) if status == 200 else b''


def fetch(url, limit=intake.PDF_LIMIT):
    key = doc_id(url)
    intake.require((key and '..' not in url) or url in PAGES.values(), 'source')
    cap = min(intake.PDF_LIMIT, limit) if key else intake.JSON_LIMIT
    intake.require(cap > 0, 'size limit')
    status, headers, payload = get(url, cap)
    # City links without slugs can redirect to a named PDF. Allow one
    # canonical slug change, strictly bound to the same City document ID.
    if status in (301, 302) and key and key.startswith('city-'):
        target = headers.get('location', '')
        if target.startswith('/DocumentCenter/View/'):
            target = CITY + target
        intake.require(doc_id(target) == key and '..' not in target, 'unexpected redirect')
        status, headers, payload = get(target, cap)
    expected = 'application/pdf' if key else 'text/html'
    intake.require(status == 200 and headers.get('content-type', '').split(';')[0].strip().lower() == expected, 'media')
    if key:
        intake.require(payload.startswith(b'%PDF-') and b'%%EOF' in payload[-2048:], 'PDF envelope')
    return payload


def collect(group):
    sets, links, failed = {}, {}, []
    for source, url in PAGES.items():
        if group != 'all' and group != ('justice' if source == 'justice' else 'city'):
            continue
        for n in range(2):
            try:
                current = extract(source, fetch(url))
                sets[source] = dict(count=len(current), fingerprint=intake.digest(intake.encode(current)))
                links.update(current)
                break
            except (OSError, ValueError, subprocess.SubprocessError):
                if n:
                    failed.append(source)
                else:
                    time.sleep(1)
    return sets, links, failed


def import_city(root, bundle):
    # Copy a private Mac snapshot into the normal MSI intake queue using
    # only content-addressed paths. Do not fetch any URL in the bundle.
    bundle = Path(bundle).absolute()
    intake.require('..' not in bundle.parts and all(not p.is_symlink() for p in bundle.parents), 'unsafe path')
    intake.directory(bundle)
    intake.directory(bundle / 'inbox')
    entries = json.loads(intake.read(bundle / 'discovery.json', LIMIT))
    import_rows = []
    for key, versions in entries.items():
        for sha, row in versions.items():
            name = 'discovery-' + sha + '.pdf'
            intake.require(key.startswith('city-') and doc_id(row['url']) == key
                           and '..' not in row['url'] and re.fullmatch('[a-f0-9]{64}', sha)
                           and row['file'] == name and row['publish'] is False, 'untrusted bundle row')
            import_rows.append((key, row['url'], bundle / 'inbox' / name, sha))
    return save(root, {}, imported=import_rows)


def save(root, links, budget=LIMIT, imported=()):
    root = Path(root).absolute()
    intake.require('..' not in root.parts and all(not p.is_symlink() for p in root.parents), 'unsafe path')
    intake.directory(root)
    with os.fdopen(os.open(root / '.discovery.lock', os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600), 'r+b') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        inbox = root / 'inbox'
        intake.directory(inbox)
        path = root / 'discovery.json'
        old = json.loads(intake.read(path, LIMIT)) if path.exists() or path.is_symlink() else {}
        new, errors, remaining = 0, 0, 0
        # Check previously unseen links first. Always recheck known URLs for
        # replacement files. Track each version separately and never approve it.
        order = sorted(links.items(), key=lambda row: (row[0] in old, row[0]))
        rows = [(k, u, None, None) for k, u in order] + list(imported)
        for key, url, local, expected in rows:
            if budget <= 0:
                remaining += 1
                continue
            try:
                intake.require(doc_id(url) == key, 'bad key')
                cap = min(intake.PDF_LIMIT, budget)
                if local is not None:
                    data = intake.read(local, cap)
                    intake.require(intake.digest(data) == expected and data.startswith(b'%PDF-')
                                   and b'%%EOF' in data[-2048:], 'changed bundle')
                else:
                    try:
                        data = fetch(url, cap)
                    except (OSError, subprocess.SubprocessError):
                        time.sleep(1)
                        data = fetch(url, cap)
                budget -= len(data)
                sha = intake.digest(data)
                name = 'discovery-' + sha + '.pdf'
                dest = inbox / name
                if dest.exists() or dest.is_symlink():
                    intake.require(intake.digest(intake.read(dest, intake.PDF_LIMIT)) == sha, 'staged file mismatch')
                else:
                    intake.commit(dest, data)
                    new += 1
                versions = old.setdefault(key, {})
                versions[sha] = dict(url=url, file=name, bytes=len(data), publish=False, status='pending')
            except (OSError, ValueError, subprocess.SubprocessError):
                errors += 1
        intake.commit(path, intake.encode(old))
        return dict(staged=new, errors=errors, deferred=remaining)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--check', action='store_true')
    modes.add_argument('--stage', type=Path)
    parser.add_argument('--group', choices=['city','justice','all'], default='all')
    parser.add_argument('--import-city', type=Path, help='Import a transferred City snapshot instead of accessing the network')
    args = parser.parse_args()
    if args.import_city:
        if not args.stage:
            parser.error('--import-city requires --stage')
        status = import_city(args.stage, args.import_city)
        print(json.dumps(status, sort_keys=True))
        return int(bool(status['errors'] or status['deferred']))
    sets, links, failed = collect(args.group)
    reference = json.loads(PIN.read_bytes())
    changed = [key for key, value in sets.items() if reference.get(key) != value]
    report = dict(pages=len(sets), documents=len(links), failed=failed, changed=changed)
    bad = bool(failed)
    if args.check:
        bad |= bool(changed)
    else:
        status = save(args.stage, links)
        report.update(status)
        bad |= bool(status['errors'] or status['deferred'])
    print(json.dumps(report, sort_keys=True))
    return int(bad)


if __name__ == '__main__':
    os.umask(0o077)
    try:
        sys.exit(main())
    except Exception as exc:
        print(json.dumps(dict(failure=type(exc).__name__)))
        sys.exit(1)
