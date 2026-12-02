#!/usr/bin/env python3
"""Move base64-embedded images out of the HTML pages into img/.

Design exports arrive as single self-contained HTML files with every image
inlined as a data: URI. This rewrites each page to reference real files in
img/ instead, so the HTML stays small and editable. Identical images shared
between pages are stored once.

Usage:  python3 scripts/extract-images.py            (all *.html in wip/)
        python3 scripts/extract-images.py page.html  (specific pages)
"""
import base64, hashlib, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / "wip"          # the full site lives here while the coming soon page is up
IMG = SITE / "img"
DATA_URI = re.compile(r'data:(image|video)/([a-z0-9+.-]+);base64,([A-Za-z0-9+/=\s]+)')
EXT = {"jpeg": "jpg", "svg+xml": "svg"}


def slug(text, limit=48):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:limit].rstrip("-") or "image"


def guess_name(html, start):
    """Name the image from its <img alt>, its CSS custom property or its CSS selector."""
    tag_start = html.rfind("<", 0, start)
    tag = html[tag_start:html.find(">", start) + 1]
    if tag.startswith("<img") or tag.startswith("<video") or tag.startswith("<source"):
        alt = re.search(r'alt="([^"]*)"', tag)
        if alt and alt.group(1).strip():
            return slug(alt.group(1))
    before = html[max(0, start - 300):start]
    var = re.search(r"--([a-z0-9-]+)\s*:\s*url\(\"?$", before)
    if var:
        return slug(var.group(1))
    sel = re.findall(r"([.#][a-zA-Z][\w-]*)[^{}]*\{[^{}]*$", before)
    if sel:
        return slug(sel[-1])
    return "image"


def main(pages):
    IMG.mkdir(exist_ok=True)
    by_hash = {hashlib.sha1(p.read_bytes()).hexdigest(): p.name
               for p in IMG.iterdir() if p.is_file()}
    used = {p.name for p in IMG.iterdir()}
    for page in pages:
        html = page.read_text()
        out, last, count = [], 0, 0
        for m in DATA_URI.finditer(html):
            data = base64.b64decode(re.sub(r"\s", "", m.group(3)))
            digest = hashlib.sha1(data).hexdigest()
            name = by_hash.get(digest)
            if not name:
                ext = EXT.get(m.group(2), m.group(2))
                base, n = guess_name(html, m.start()), 1
                name = f"{base}.{ext}"
                while name in used:
                    n += 1
                    name = f"{base}-{n}.{ext}"
                (IMG / name).write_bytes(data)
                by_hash[digest], _ = name, used.add(name)
            out += [html[last:m.start()], f"img/{name}"]
            last, count = m.end(), count + 1
        if count:
            out.append(html[last:])
            page.write_text("".join(out))
        print(f"{page.name}: {count} embedded images moved to img/")


if __name__ == "__main__":
    args = [pathlib.Path(a).resolve() for a in sys.argv[1:]] or sorted(SITE.glob("*.html"))
    main(args)
