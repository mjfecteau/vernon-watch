"""Private, append-only PDF and headline intake. Never publishes or follows suggestions."""
import argparse
from datetime import date
import fcntl
import hashlib
import http.client
import json
import math
import os
from pathlib import Path
import re
import signal
import stat
import tempfile
from urllib.parse import urlsplit

CITY = "https://www.mountvernonny.gov/DocumentCenter/View/"
PDFS = {
    "notice": CITY + "11138/ORG-7-8-INTERNAL-AFFAIRS",
    "procedure": CITY + "11191/2061-2-Civilian-Complaints",
    "booklet": CITY + "1248/Civilian-Complaint-Form-English---Fillable",
    "policy": CITY + "11291/3170-USE-OF-BODY-WORN-CAMERAS",
}
FEED = "https://vernonwatch.com/news/headlines.json"
PDF_LIMIT = 48 * 1024 * 1024
JSON_LIMIT = 2 * 1024 * 1024
PAGE_LIMIT = 500


def require(ok, message):
    if not ok:
        raise ValueError(message)


def timeout(*_):
    raise TimeoutError("source deadline")


def download(url):
    # No redirect handler, saved cookies, netrc, ambient proxy or inherited headers.
    require(url in PDFS.values() or url == FEED, "unapproved source")
    target = urlsplit(url)
    media, limit = ("application/json", JSON_LIMIT) if url == FEED else ("application/pdf", PDF_LIMIT)
    conn = http.client.HTTPSConnection(target.hostname, timeout=12)
    previous = signal.signal(signal.SIGALRM, timeout)
    signal.alarm(25)
    try:
        conn.request("GET", target.path, headers={"Accept": media, "User-Agent": "VernonWatch/1.0"})
        with conn.getresponse() as response:
            require(response.status == 200, "HTTP " + str(response.status))
            require(response.headers.get_content_type() == media, "wrong media type")
            declared = response.getheader("Content-Length")
            if declared is not None:
                require(declared.isdigit() and int(declared) <= limit, "bad length")
            data = response.read(limit + 1)
            require(0 < len(data) <= limit, "source size")
            require(declared is None or len(data) == int(declared), "short response")
            return data
    finally:
        signal.alarm(0)
        signal.signal(signal.SIGALRM, previous)
        conn.close()


def suggestion(item):
    # Treat a headline as unverified, plain metadata. Never fetch its URL.
    url = item["url"]
    require(isinstance(url, str) and len(url) <= 720 and re.fullmatch(r"[!-~]+", url), "headline URL")
    require(not re.search(r"[\\#<>]|%(?:2e|2f|5c|0[0-9a-f]|7f)", url, re.I), "URL encoding")
    parsed = urlsplit(url)
    require(parsed.scheme == "https" and ".." not in parsed.path, "URL scope")
    if parsed.netloc == "www.justice.gov":
        require(parsed.path.startswith("/usao-sdny/pr/"), "DOJ path")
        source = "U.S. Department of Justice"
    else:
        require(parsed.netloc in ("www.mountvernonny.gov", "mountvernonny.gov"), "City host")
        require(re.match(r"^/(?:CivicAlerts\.aspx$|(?:m/)?newsflash/|DocumentCenter/View/)", parsed.path, re.I), "City path")
        source = "City of Mount Vernon"
    title = item["title"]
    require(isinstance(title, str) and title.strip() and len(title) <= 240 and
            title.isprintable() and not re.search("[<>]", title), "headline title")
    day = date.fromisoformat(item["date"]).isoformat()
    return dict(url=url, title=title, date=day, publisher=source, status="needs-editorial-review", publish=False)


def directory(path):
    require(not path.is_symlink(), "linked directory")
    path.mkdir(mode=0o700, exist_ok=True)
    st = path.lstat()
    require(stat.S_ISDIR(st.st_mode) and st.st_uid == os.getuid() and not st.st_mode & 0o077, "private directory required")


def regular(path):
    st = path.lstat()
    require(stat.S_ISREG(st.st_mode) and st.st_nlink == 1 and st.st_uid == os.getuid(), "unsafe file")
    return st


def read(path, limit):
    st = regular(path)
    require(0 < st.st_size <= limit, "file size")
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as f:
        require(os.path.samestat(st, os.fstat(f.fileno())), "file changed")
        data = f.read(limit + 1)
        require(len(data) == st.st_size == os.fstat(f.fileno()).st_size and
                st.st_mtime_ns == os.fstat(f.fileno()).st_mtime_ns, "file incomplete")
        return data


def write(path, data):
    with path.open("xb") as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())


def encode(obj):
    return (json.dumps(obj, sort_keys=True, ensure_ascii=False, indent=2) + "\n").encode()


def sync_directory(path):
    fd = os.open(path, os.O_DIRECTORY | os.O_RDONLY | os.O_NOFOLLOW)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def commit(path, data):
    # Publish only the local manifest, after all immutable objects are durable.
    if path.is_symlink() or path.exists():
        if read(path, 64 * 1024 * 1024) == data:
            return
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        staged = Path(tmp) / "new.json"
        write(staged, data)
        os.replace(staged, path)
        sync_directory(path.parent)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def render(data, destination):
    import pymupdf as fitz
    # Rasterize the displayed page with annotations. Never read hidden text,
    # attachments, form values or an OCR layer under a redaction.
    pages = []
    with fitz.open(stream=data, filetype="pdf") as doc:
        require(doc.is_pdf and not doc.needs_pass and not doc.is_repaired, "invalid or encrypted PDF")
        require(0 < doc.page_count <= PAGE_LIMIT, "page limit")
        for number, page in enumerate(doc, 1):
            box = page.rect
            require(all(math.isfinite(x) and 1 <= x <= 50000 for x in (box.width, box.height)), "page size")
            zoom = min(4, 1900 / max(box.width, box.height))
            for annotation in page.annots() or ():
                if annotation.type[0] == fitz.PDF_ANNOT_REDACT:
                    page.draw_rect(annotation.rect + (-2, -2, 2, 2), color=(0,), fill=(0,), overlay=True)
            pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), colorspace=fitz.csGRAY, alpha=False, annots=True)
            require(0 < pix.width <= 1902 and 0 < pix.height <= 1902, "invalid raster")
            png = pix.tobytes("png")
            filename = f"page-{number:04d}.png"
            write(destination / filename, png)
            pages.append(dict(page=number, raster=filename, sha256=digest(png),
                              status="needs-ocr-and-visual-review", indexed=False, verified=False))
    return pages


def stage(pending, data):
    require(0 < len(data) <= PDF_LIMIT and data.startswith(b"%PDF-") and b"%%EOF" in data[-2048:], "invalid PDF")
    key = digest(data)
    obj = pending / key
    if obj.exists() or obj.is_symlink():
        directory(obj)
        require(digest(read(obj / "original.pdf", PDF_LIMIT)) == key, "original changed")
        review = json.loads(read(obj / "review.json", JSON_LIMIT))
        pages = review["pages"]
        require(review["sha256"] == key and review["pageCount"] == len(pages) and
                0 < len(pages) <= PAGE_LIMIT, "review mismatch")
        for num, page in enumerate(pages, 1):
            name = f"page-{num:04d}.png"
            require(page["page"] == num and page["raster"] == name and
                    digest(read(obj / name, 8 * 1024 * 1024)) == page["sha256"], "raster mismatch")
    else:
        with tempfile.TemporaryDirectory(dir=pending) as temp:
            path = Path(temp) / "record"
            path.mkdir(mode=0o700)
            pages = render(data, path)
            write(path / "original.pdf", data)
            write(path / "review.json", encode(dict(sha256=key, pageCount=len(pages), pages=pages, publish=False)))
            sync_directory(path)
            os.rename(path, obj)
            sync_directory(pending)
    return key, len(pages)


def run(root, offline=False, snapshot=False):
    root = Path(root).absolute()
    require(".." not in root.parts and all(not p.is_symlink() for p in root.parents), "linked state path")
    directory(root)
    lock = os.open(root, os.O_DIRECTORY | os.O_NOFOLLOW | os.O_RDONLY)
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return process(root, offline, snapshot)
    finally:
        os.close(lock)


def process(root, offline, snapshot):
    inbox, pending = root / "inbox", root / "pending"
    directory(inbox)
    directory(pending)
    path = root / "manifest.json"
    db = dict(version=1, documents={}, suggestions={}, current={})
    if path.exists() or path.is_symlink():
        db = json.loads(read(path, 64 * 1024 * 1024))
        require(db["version"] == 1 and all(isinstance(db[k], dict) for k in ("documents","suggestions","current")), "bad manifest")
    docs, suggestions = db["documents"], db["suggestions"]
    old_docs, old_news = len(docs), len(suggestions)
    errors = {}

    def reject(source, error):
        # No raw file paths, text or URL parameters in service logs.
        errors.setdefault(source, []).append(type(error).__name__)

    def ingest(source, data):
        key, count = stage(pending, data)
        doc = docs.setdefault(key, dict(sha256=key, pageCount=count, review=f"pending/{key}/review.json",
                                        sources=[], status="pending", publish=False))
        if source not in doc["sources"]:
            doc["sources"].append(source)
            doc["sources"].sort()
        db["current"][source] = key

    for file in sorted(inbox.iterdir()):
        try:
            require(file.suffix.lower() == ".pdf", "unsupported inbox entry")
            ingest("inbox/" + file.name, read(file, PDF_LIMIT))
        except Exception as e:
            reject("inbox", e)
    if not offline:
        for name, url in PDFS.items():
            try:
                if snapshot:
                    # Use only independently pinned copies when the City is unreachable.
                    directory(root / "city-cache")
                    pins = json.loads(read(Path(__file__).with_name("city-digests.json"), 8192))
                    data = read(root / "city-cache" / (name + ".pdf"), PDF_LIMIT)
                    require(digest(data) == pins[name], "City snapshot changed")
                else:
                    data = download(url)
                ingest(url, data)
            except Exception as e:
                reject(name, e)
        try:
            feed = json.loads(download(FEED))
            require(isinstance(feed["items"], list) and len(feed["items"]) <= 100, "invalid feed")
            for item in feed["items"]:
                try:
                    record = suggestion(item)
                    suggestions.setdefault(digest(encode(record)), record)
                except Exception as e:
                    reject("headline", e)
        except Exception as e:
            reject("feed", e)

    commit(path, encode(db))
    return dict(documents=len(docs), newDocuments=len(docs)-old_docs, suggestions=len(suggestions),
                newSuggestions=len(suggestions)-old_news, errors=errors, published=0)


if __name__ == "__main__":
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("state")
    parser.add_argument("--offline", action="store_true", help="Only process local inbox PDFs")
    parser.add_argument("--snapshot", action="store_true", help="Use pinned City PDFs from city-cache and still refresh the headline feed")
    args = parser.parse_args()
    try:
        result = run(args.state, args.offline, args.snapshot)
    except Exception as e:
        print(json.dumps({"fatal": type(e).__name__}))
        raise SystemExit(2)
    print(json.dumps(result, sort_keys=True))
    raise SystemExit(int(bool(result["errors"])))
