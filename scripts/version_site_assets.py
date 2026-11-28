"""Stamp the staged Pages entry point with immutable, content-addressed JS/CSS URLs."""
import argparse
import hashlib
from pathlib import Path
import re
import time
from urllib.request import Request, urlopen
from urllib.parse import urljoin

SITE = Path("site")
INDEX = SITE / "index.html"
ASSET = re.compile(r'(?P<attr>(?:href|src)=")(?P<path>\./[^"?]+\.(?:js|css))"')
MARKER = re.compile(r'<meta name="atlas-release" content="[a-f0-9]+">\n')
FINGERPRINT = re.compile(r'\.[a-f0-9]{16}\.(?:js|css)$')

def digest(data):
    return hashlib.sha256(data).hexdigest()

def stamp(release):
    html = INDEX.read_text(encoding="utf-8")
    if MARKER.search(html):
        raise ValueError("Stage from an unstamped index.html")
    def replace(match):
        relative = Path(match["path"])
        original = SITE / relative
        data = original.read_bytes()
        versioned = original.with_name(original.stem + "." + digest(data)[:16] + original.suffix)
        versioned.write_bytes(data)
        return match["attr"] + "./" + versioned.relative_to(SITE).as_posix() + '"'
    html, count = ASSET.subn(replace, html)
    if not count or "./clause-coding." not in html:
        raise ValueError("Expected local scripts and stylesheets were not stamped")
    html = html.replace("</head>", f'<meta name="atlas-release" content="{release}">\n</head>', 1)
    INDEX.write_text(html, encoding="utf-8")
    print(f"Versioned {count} local assets for {release}")

def fetch(url):
    req = Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "research-atlas-release-check"})
    with urlopen(req, timeout=15) as response:
        return response.read()

def verify(base, release):
    local = INDEX.read_text(encoding="utf-8")
    marker = f'<meta name="atlas-release" content="{release}">'
    if marker not in local:
        raise ValueError("Staged HTML lacks its release marker")
    url = base.rstrip("/") + "/?release=" + release
    assets = [m["path"] for m in ASSET.finditer(local)]
    if not assets or not all(FINGERPRINT.search(p) for p in assets):
        raise ValueError("Staged asset references are not fingerprinted")
    for attempt in range(8):
        try:
            served = fetch(url).decode("utf-8")
            if marker not in served:
                raise ValueError("Public HTML does not yet match this release")
            public_assets = [m["path"] for m in ASSET.finditer(served)]
            if public_assets != assets:
                raise ValueError("Public asset list differs from the staged entry point")
            for path in assets:
                expected = (SITE / path).read_bytes()
                if digest(fetch(urljoin(url, path))) != digest(expected):
                    raise ValueError("Public asset differs: " + path)
            print(f"Verified live release {release} and {len(assets)} JS/CSS assets")
            return
        except (OSError, ValueError) as error:
            print(f"Live verification attempt {attempt + 1}: {error}", flush=True)
            if attempt == 7:
                raise
            time.sleep(5)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", required=True)
    parser.add_argument("--verify-base")
    args = parser.parse_args()
    if not re.fullmatch(r"[a-f0-9]{7,64}", args.release):
        parser.error("Release must be a Git commit hash")
    if args.verify_base:
        verify(args.verify_base, args.release)
    else:
        stamp(args.release)
