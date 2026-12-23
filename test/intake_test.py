"""Offline intake checks. These tests never contact a publisher."""
from email.message import Message
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location("intake", Path(__file__).resolve().parents[1] / "tools/intake.py")
intake = importlib.util.module_from_spec(spec)
spec.loader.exec_module(intake)

DUMMY = b"%PDF-1.6\nlocal test only\n%%EOF\n"
HEADLINE = dict(title="Police update", url="https://www.mountvernonny.gov/CivicAlerts.aspx?AID=123", date="2026-03-08")


def fake_render(data, root):
    image = b"visible raster" + data
    intake.write(root / "page-0001.png", image)
    return [dict(page=1, raster="page-0001.png", sha256=intake.digest(image), verified=False)]


class Response(io.BytesIO):
    def __init__(self, content, status=200, media="application/pdf", size=None):
        super().__init__(content)
        self.status = status
        self.headers = Message()
        self.headers["Content-Type"] = media
        if size is not None:
            self.headers["Content-Length"] = str(size)

    def getheader(self, name):
        return self.headers.get(name)


class IntakeTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name).resolve()
        self.root = self.base / "state"
        self.inbox = self.root / "inbox"
        self.manifest = self.root / "manifest.json"
        intake.run(self.root, offline=True)

    @patch.object(intake, "render", side_effect=fake_render)
    def test_hash_identity_versions_idempotence_and_no_suggestion_fetch(self, renderer):
        calls = []
        def publisher(url):
            calls.append(url)
            if url == intake.FEED:
                return json.dumps({"items": [HEADLINE, HEADLINE]}).encode()
            self.assertIn(url, intake.PDFS.values())
            return DUMMY
        with patch.object(intake, "download", side_effect=publisher):
            (self.inbox / "city.PDF").write_bytes(DUMMY)
            first = intake.run(self.root)
            self.assertEqual(len(calls), 5)
            self.assertNotIn(HEADLINE["url"], calls)
            self.assertEqual(first["newDocuments"], 1)
            self.assertEqual(first["newSuggestions"], 1)
            self.assertEqual(first["errors"], {})
            original = self.manifest.read_bytes()
            row = json.loads(original)["documents"][intake.digest(DUMMY)]
            self.assertFalse(row["publish"])
            self.assertEqual(len(row["sources"]), 5)
            second = intake.run(self.root)
            self.assertEqual(second["newDocuments"], 0)
            self.assertEqual(second["newSuggestions"], 0)
            self.assertEqual(self.manifest.read_bytes(), original)
            self.assertEqual(renderer.call_count, 1)
            (self.inbox / "city.PDF").write_bytes(DUMMY.replace(b"local", b"revised"))
            self.assertEqual(intake.run(self.root)["documents"], 2)

    @patch.object(intake, "render", side_effect=fake_render)
    def test_invalid_inputs_are_isolated_and_rechecks_detect_tampering(self, _):
        (self.inbox / "ok.pdf").write_bytes(DUMMY)
        (self.inbox / "broken.pdf").write_bytes(b"<html>not a PDF</html>")
        (self.inbox / "text.txt").write_bytes(DUMMY)
        result = intake.run(self.root, offline=True)
        self.assertEqual(result["documents"], 1)
        self.assertEqual(len(result["errors"]["inbox"]), 2)
        (self.root / "pending" / intake.digest(DUMMY) / "page-0001.png").write_bytes(b"tamper")
        self.assertEqual(len(intake.run(self.root, offline=True)["errors"]["inbox"]), 3)

    @patch.object(intake, "render", side_effect=RuntimeError("interrupted"))
    def test_failed_render_never_exposes_unfinished_directory(self, _):
        (self.inbox / "city.pdf").write_bytes(DUMMY)
        original = self.manifest.read_bytes()
        self.assertTrue(intake.run(self.root, offline=True)["errors"])
        self.assertEqual(list((self.root / "pending").iterdir()), [])
        self.assertEqual(self.manifest.read_bytes(), original)

    @patch.object(intake, "render", side_effect=fake_render)
    def test_failed_commit_recovers_next_run(self, renderer):
        (self.inbox / "city.pdf").write_bytes(DUMMY)
        before = self.manifest.read_bytes()
        with patch.object(os, "replace", side_effect=OSError):
            with self.assertRaises(OSError):
                intake.run(self.root, offline=True)
        self.assertEqual(before, self.manifest.read_bytes())
        self.assertEqual(intake.run(self.root, offline=True)["documents"], 1)
        self.assertEqual(renderer.call_count, 1)

    def test_symlinks_hardlinks_and_unsafe_directories(self):
        external = self.base / "private.pdf"
        external.write_bytes(DUMMY)
        (self.inbox / "linked.pdf").symlink_to(external)
        os.link(external, self.inbox / "hard.pdf")
        with patch.object(intake, "render") as renderer:
            self.assertEqual(len(intake.run(self.root, offline=True)["errors"]["inbox"]), 2)
            renderer.assert_not_called()
        linked = self.base / "redirect"
        linked.symlink_to(self.root)
        for root in (linked, linked / "nested", self.root / ".." / "escape"):
            with self.assertRaises(ValueError):
                intake.run(root, offline=True)
        self.manifest.unlink()
        self.manifest.symlink_to(external)
        with self.assertRaises(ValueError):
            intake.run(self.root, offline=True)
        self.assertEqual(external.read_bytes(), DUMMY)

    def test_fixed_download_targets_redirects_type_and_length(self):
        with patch.object(intake.http.client, "HTTPSConnection") as constructor:
            for url in (HEADLINE["url"], "http://vernonwatch.com/news/headlines.json", intake.PDFS["policy"] + "?key=x"):
                with self.assertRaises(ValueError):
                    intake.download(url)
            constructor.assert_not_called()
            connection = constructor.return_value
            for bad in [Response(DUMMY, 302), Response(DUMMY, media="text/html"),
                        Response(DUMMY, size=len(DUMMY)+1), Response(DUMMY, size=intake.PDF_LIMIT+1)]:
                connection.getresponse.return_value = bad
                with self.assertRaises(ValueError):
                    intake.download(intake.PDFS["notice"])
            connection.getresponse.return_value = Response(DUMMY)
            self.assertEqual(intake.download(intake.PDFS["procedure"]), DUMMY)
            self.assertEqual(connection.request.call_count, 5)
            self.assertNotIn("Authorization", connection.request.call_args.kwargs["headers"])

    def test_news_scope(self):
        self.assertFalse(intake.suggestion(HEADLINE)["publish"])
        justice = "https://www.justice.gov/usao-sdny/pr/release"
        self.assertEqual(intake.suggestion(dict(HEADLINE, url=justice))["publisher"], "U.S. Department of Justice")
        for url in ("http://mountvernonny.gov/newsflash/1", "https://www.justice.gov/other",
                    "https://www.justice.gov.evil.example/usao-sdny/pr/a", justice + "/../escape",
                    "https://name:pw@mountvernonny.gov/newsflash/1", justice + "/%2e%2e/", "file:///etc/hosts"):
            with self.assertRaises(ValueError):
                intake.suggestion(dict(HEADLINE, url=url))

    @unittest.skipUnless(importlib.util.find_spec("pymupdf"), "PyMuPDF required for real rendering")
    def test_real_render_excludes_embedded_text_and_rejects_bad_pdf(self):
        import pymupdf as fitz
        with fitz.open() as pdf:
            for _ in range(2):
                page = pdf.new_page(width=320, height=240)
                page.insert_text((20, 40), "Hidden source string")
                page.draw_rect(page.rect, color=(0, 0, 0), fill=(0, 0, 0))
            data = pdf.tobytes()
        (self.inbox / "pages.pdf").write_bytes(data)
        (self.inbox / "invalid.pdf").write_bytes(DUMMY)
        result = intake.run(self.root, offline=True)
        self.assertEqual(result["documents"], 1)
        self.assertEqual(len(result["errors"]["inbox"]), 1)
        root = self.root / "pending" / intake.digest(data)
        review = (root / "review.json").read_bytes()
        self.assertNotIn(b"Hidden source string", review)
        self.assertEqual(json.loads(review)["pageCount"], 2)
        for row in json.loads(review)["pages"]:
            self.assertFalse(row["verified"] or row["indexed"])
            image = fitz.Pixmap(str(root / row["raster"]))
            self.assertEqual(image.pixel(80, 148), (0,))


if __name__ == "__main__":
    unittest.main()
