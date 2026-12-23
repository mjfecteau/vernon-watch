"""Public-source discovery tests using synthetic sources only."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import discovery as d

PDF = b'%PDF-1.6\nunit\n%%EOF'
CITY = d.CITY + '/DocumentCenter/View/23'
JUSTICE = d.DOJ + '/crt/media/321/dl'


class Discovery(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()

    def test_allowed_links_and_footer(self):
        data = b'''<a href="/DocumentCenter/View/23"><b>Police</b> complaint</a>
        <a href="/DocumentCenter/View/12/Winter-traffic">Monthly crime statistics</a>
        <a href="/DocumentCenter/View/12218">ADA complaint policy</a>
        <a href="https://elsewhere.test/DocumentCenter/View/22">Discipline</a>
        <a href="//www.mountvernonny.gov/DocumentCenter/View/21">Disciplined</a>
        <a href="/DocumentCenter/View/24/%2e%2e/">Misconduct</a>
        <a href="/DocumentCenter/View/25?q=private">Complaint</a>
        <a href="https://www.justice.gov/crt/media/321/dl">Report</a>'''
        self.assertEqual(d.extract('complaints', data), {'city-23': CITY})
        self.assertEqual(d.extract('justice', data), {'justice-321': JUSTICE})

    def test_empty_or_broken(self):
        for sample in [b'', b'<html>Access denied</html>', b'<title>Just a moment</title>']:
            with self.assertRaises(ValueError):
                d.extract('annual', sample)
        self.assertEqual(d.extract('internal', b'<a href="/">Internal Affairs</a>'), {})

    @patch.object(d, 'get')
    def test_redirect_scope(self, get):
        for dest in [CITY + '4', CITY + '/..', JUSTICE, 'https://unrelated.test/', '//example.com']:
            get.return_value = (301, {'location': dest}, b'')
            with self.assertRaises(ValueError):
                d.fetch(CITY)
        self.assertEqual(get.call_count, 5)
        get.side_effect = [(301, {'location': CITY + '/Test?bidId='}, b''),
                           (200, {'content-type': 'application/pdf'}, PDF)]
        self.assertEqual(d.fetch(CITY), PDF)

    @patch.object(d, 'get')
    def test_bad_origin_and_spoofed_pdf(self, get):
        for url in ['https://www.justice.gov/tool', 'https://www.mountvernonny.gov.evil.test/DocumentCenter/View/23',
                    'https://www.mountvernonny.gov/DocumentCenter/View/23/..', CITY + '/%2e%2e']:
            with self.assertRaises(ValueError):
                d.fetch(url)
        get.assert_not_called()
        get.return_value = (200, {'content-type': 'application/pdf'}, b'<html>')
        with self.assertRaises(ValueError):
            d.fetch(JUSTICE)

    @patch.object(d, 'fetch')
    def test_staging_preserves_versions_and_privacy(self, fetch):
        links = {'city-23': CITY}
        fetch.return_value = PDF
        self.assertEqual(d.save(self.root, links)['staged'], 1)
        self.assertEqual(d.save(self.root, links)['staged'], 0)
        fetch.return_value = PDF.replace(b'unit', b'revision')
        self.assertEqual(d.save(self.root, links)['staged'], 1)
        entries = json.loads((self.root / 'discovery.json').read_text())['city-23']
        self.assertEqual(len(entries), 2)
        for version in entries.values():
            self.assertFalse(version['publish'])
            self.assertEqual(version['status'], 'pending')

    @patch.object(d, 'fetch')
    def test_import_never_downloads_or_accepts_tampering(self, fetch):
        fetch.return_value = PDF
        bundle, receiver = self.root / 'private', self.root / 'other'
        d.save(bundle, {'city-23': CITY})
        fetch.reset_mock()
        self.assertEqual(d.import_city(receiver, bundle)['staged'], 1)
        self.assertEqual(d.import_city(receiver, bundle)['staged'], 0)
        next((bundle/'inbox').iterdir()).write_bytes(b'changed')
        self.assertEqual(d.import_city(receiver, bundle)['errors'], 1)
        fetch.assert_not_called()

    @patch.object(d, 'fetch')
    def test_bad_fetch_and_link(self, fetch):
        fetch.side_effect = [ValueError(), PDF]
        result = d.save(self.root, {'city-23': CITY, 'justice-321': JUSTICE})
        self.assertEqual(result, {'staged': 1, 'errors': 1, 'deferred': 0})
        link = self.root / 'alias'
        link.symlink_to(self.root)
        with self.assertRaises(ValueError):
            d.save(link, {})


if __name__ == '__main__':
    unittest.main()
