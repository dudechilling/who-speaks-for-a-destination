"""Stamp and verify content-addressed runtime and editorial Markdown URLs."""
import argparse
import hashlib
from pathlib import Path
import re
import time
from urllib.request import Request, urlopen
from urllib.parse import urljoin

SITE = Path("site")
INDEX = SITE / "index.html"
CODEBOOK = SITE / "content/home/codebook.md"
GOVERNANCE = SITE / "data/governance.xlsx"
LANGUAGE = SITE / "data/language.xlsx"
LANGUAGE_META = re.compile(r'<meta name="atlas-language" content="(\./data/language\.[a-f0-9]{16}\.xlsx)">')
GOVERNANCE_META = re.compile(r'<meta name="atlas-governance" content="(\./data/governance\.[a-f0-9]{16}\.xlsx)">')
CODEBOOK_META = re.compile(r'<meta name="atlas-codebook" content="(\./content/home/codebook\.[a-f0-9]{16}\.md)">')
ASSET = re.compile(r'(?P<attr>(?:href|src)=")(?P<path>\./[^"?]+\.(?:js|css))"')
MARKER = re.compile(r'<meta name="atlas-release" content="[a-f0-9]+">\n')
FINGERPRINT = re.compile(r'\.[a-f0-9]{16}\.(?:js|css)$')
TEXT_META = re.compile(r'<meta name="atlas-text:(content/[a-zA-Z0-9_./-]+\.md)" content="(\./content/[a-zA-Z0-9_./-]+\.[a-f0-9]{16}\.md)">')
TEXT_FINGERPRINT = re.compile(r'\.[a-f0-9]{16}\.md$')


def canonical_texts():
    return sorted(p for p in (SITE / "content").rglob("*.md")
                  if not TEXT_FINGERPRINT.search(p.name))


def versioned_text(original):
    data = original.read_bytes()
    return original.with_name(original.stem + "." + digest(data)[:16] + original.suffix)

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
    text_tags = []
    for original in canonical_texts():
        versioned = versioned_text(original)
        versioned.write_bytes(original.read_bytes())
        source = original.relative_to(SITE).as_posix()
        path = "./" + versioned.relative_to(SITE).as_posix()
        text_tags.append(f'<meta name="atlas-text:{source}" content="{path}">\n')
    codebook_path = "./" + versioned_text(CODEBOOK).relative_to(SITE).as_posix()
    gov_copy = versioned_text(GOVERNANCE)
    gov_copy.write_bytes(GOVERNANCE.read_bytes())
    gov_path = "./" + gov_copy.relative_to(SITE).as_posix()
    language_copy = versioned_text(LANGUAGE)
    language_copy.write_bytes(LANGUAGE.read_bytes())
    language_path = "./" + language_copy.relative_to(SITE).as_posix()
    html = html.replace("</head>", f'<meta name="atlas-release" content="{release}">\n<meta name="atlas-codebook" content="{codebook_path}">\n<meta name="atlas-governance" content="{gov_path}">\n<meta name="atlas-language" content="{language_path}">\n' + "".join(text_tags) + "</head>", 1)
    INDEX.write_text(html, encoding="utf-8")
    print(f"Versioned {count} local JS/CSS assets and {len(text_tags)} editorial Markdown files for {release}")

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
    codebook_match = CODEBOOK_META.search(local)
    if not codebook_match:
        raise ValueError("Staged HTML lacks a fingerprinted codebook reference")
    codebook_path = codebook_match.group(1)
    expected_codebook = CODEBOOK.read_bytes()
    if (SITE / codebook_path).read_bytes() != expected_codebook:
        raise ValueError("Staged codebook differs from its canonical source")
    if digest(expected_codebook)[:16] not in codebook_path:
        raise ValueError("Codebook fingerprint differs from its content")
    texts = dict(TEXT_META.findall(local))
    expected_texts = {p.relative_to(SITE).as_posix(): "./" + versioned_text(p).relative_to(SITE).as_posix()
                      for p in canonical_texts()}
    if texts != expected_texts or not texts:
        raise ValueError("Staged editorial content references differ from canonical sources")
    for source, path in texts.items():
        if (SITE / source).read_bytes() != (SITE / path).read_bytes():
            raise ValueError("Staged editorial content differs: " + source)
    gov_path = "./" + versioned_text(GOVERNANCE).relative_to(SITE).as_posix()
    gov_data = GOVERNANCE.read_bytes()
    gov_meta = GOVERNANCE_META.search(local)
    if not gov_meta or gov_meta.group(1) != gov_path or (SITE / gov_path).read_bytes() != gov_data:
        raise ValueError("Staged governance workbook differs from canonical source")
    language_path = "./" + versioned_text(LANGUAGE).relative_to(SITE).as_posix()
    language_data = LANGUAGE.read_bytes()
    language_meta = LANGUAGE_META.search(local)
    if not language_meta or language_meta.group(1) != language_path or (SITE / language_path).read_bytes() != language_data:
        raise ValueError("Staged language workbook differs from canonical source")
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
            public_codebook = CODEBOOK_META.search(served)
            if not public_codebook or public_codebook.group(1) != codebook_path:
                raise ValueError("Public HTML references a different codebook")
            if digest(fetch(urljoin(url, codebook_path))) != digest(expected_codebook):
                raise ValueError("Public codebook differs from canonical source")
            if dict(TEXT_META.findall(served)) != texts:
                raise ValueError("Public editorial content references differ from the staged release")
            for source, path in texts.items():
                if digest(fetch(urljoin(url, path))) != digest((SITE / source).read_bytes()):
                    raise ValueError("Public editorial content differs: " + source)
            live_gov = GOVERNANCE_META.search(served)
            if not live_gov or live_gov.group(1) != gov_path or digest(fetch(urljoin(url, gov_path))) != digest(gov_data):
                raise ValueError("Public governance workbook differs from canonical source")
            live_language = LANGUAGE_META.search(served)
            if not live_language or live_language.group(1) != language_path or digest(fetch(urljoin(url, language_path))) != digest(language_data):
                raise ValueError("Public language workbook differs from canonical source")
            print(f"Verified live release {release}, {len(assets)} JS/CSS assets, {len(texts)} editorial Markdown files and both canonical workbooks")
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
