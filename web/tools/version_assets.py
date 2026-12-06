"""Refresh the cache keys for the web entry point's local scripts and styles."""

import argparse
import hashlib
import re
from pathlib import Path


WEB = Path(__file__).resolve().parents[1]
ASSET = re.compile(r'(?P<attr>src|href)="(?P<path>[\w./-]+\.(?:css|js))(?:\?v=[\da-f]+)?"')


def version(match):
    path = match["path"]
    # Git may check out these text files with CRLF on Windows.
    data = (WEB / path).read_bytes().replace(b"\r\n", b"\n")
    key = hashlib.sha256(data).hexdigest()[:16]
    return f'{match["attr"]}="{path}?v={key}"'


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    entry = WEB / "index.html"
    source = entry.read_text(encoding="utf-8")
    updated = ASSET.sub(version, source)
    if source != updated:
        if args.check:
            raise SystemExit("Stale asset URLs. Run python web/tools/version_assets.py")
        entry.write_text(updated, encoding="utf-8")
