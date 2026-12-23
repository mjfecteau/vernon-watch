"""Report upstream changes without publishing a PDF or copying text into logs."""
from intake import PDFS, digest, download
import json
from pathlib import Path
import sys
import time

expected = json.loads(Path(__file__).with_name('city-digests.json').read_text())
ok = True
for name, url in PDFS.items():
    for attempt in range(2):
        try:
            if digest(download(url)) != expected[name]:
                print(f'::error::City document {name} has changed. Stage it for review before updating the approved digest.')
                ok = False
            else:
                print('Current', name)
            break
        except Exception as exc:
            if attempt:
                print(f'::error::Could not verify City document {name} ({type(exc).__name__})')
                ok = False
            else:
                time.sleep(2)
sys.exit(0 if ok else 1)
