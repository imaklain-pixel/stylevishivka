#!/usr/bin/env python3
"""Create lightweight WebP thumbnails for the portfolio without changing originals."""
from pathlib import Path
import hashlib
import re
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "portfolio.html"
IMAGE_DIR = ROOT / "assets" / "images"
THUMB_DIR = IMAGE_DIR / "thumbs"
THUMB_DIR.mkdir(parents=True, exist_ok=True)

html = HTML.read_text(encoding="utf-8")
pattern = re.compile(r'(<div class="gallery-item">\s*<img\s+src=")assets/images/([^"]+)(")')
seen = set()

def make_name(filename: str) -> str:
    path = Path(filename)
    safe_stem = re.sub(r"[^A-Za-z0-9_-]+", "-", path.stem).strip("-")[:70] or "image"
    suffix = hashlib.sha1(filename.encode("utf-8")).hexdigest()[:8]
    return f"{safe_stem}-{suffix}.webp"

def replace(match):
    original = match.group(2)
    source = IMAGE_DIR / original
    if not source.is_file():
        raise FileNotFoundError(f"Portfolio image is missing: {source}")
    thumb_name = make_name(original)
    thumb = THUMB_DIR / thumb_name
    if original not in seen:
        with Image.open(source) as image:
            image = ImageOps.exif_transpose(image)
            if image.mode not in ("RGB", "RGBA"):
                image = image.convert("RGBA" if "A" in image.getbands() else "RGB")
            image.thumbnail((640, 640), Image.Resampling.LANCZOS)
            image.save(thumb, "WEBP", quality=76, method=6)
        seen.add(original)
    return match.group(1) + f"assets/images/thumbs/{thumb_name}" + match.group(3)

updated, count = pattern.subn(replace, html)
if count == 0:
    if "assets/images/thumbs/" in html:
        print("All portfolio gallery images already use thumbnails; nothing to generate.")
        raise SystemExit(0)
    raise SystemExit("No portfolio gallery images matched; refusing to change the page.")
HTML.write_text(updated, encoding="utf-8")
print(f"Generated {len(seen)} thumbnails; updated {count} gallery image references.")
