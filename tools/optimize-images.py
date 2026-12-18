"""Generate responsive WebP variants next to every image in assets/ (derived files, safe to regenerate).

  <name>.png  ->  <name>.w640.webp, <name>.w1280.webp (only widths smaller than the original)
                  <name>.webp (original size)
The build (src/_data/lib/normalize.js) finds these by convention and emits srcset; content keeps
pointing at the original file. Run after adding images:  python tools/optimize-images.py
"""
import os, sys
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets")
WIDTHS = (640, 1280)
done = skipped = 0
for dirpath, _, files in os.walk(ROOT):
    for f in files:
        stem, ext = os.path.splitext(f)
        if ext.lower() not in (".png", ".jpg", ".jpeg") or stem.endswith(".poster"):
            continue
        src = os.path.join(dirpath, f)
        outs = [(None, os.path.join(dirpath, stem + ".webp"))]
        with Image.open(src) as im:
            w, h = im.size
            outs += [(tw, os.path.join(dirpath, f"{stem}.w{tw}.webp")) for tw in WIDTHS if tw < w * 0.9]
            todo = [(tw, o) for tw, o in outs if not os.path.exists(o) or os.path.getmtime(o) < os.path.getmtime(src)]
            if not todo:
                skipped += 1
                continue
            base = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
            for tw, out in todo:
                img = base if tw is None else base.resize((tw, round(h * tw / w)), Image.LANCZOS)
                img.save(out, "WEBP", quality=80, method=4)
            done += 1
print(f"optimized {done} images, {skipped} already up to date")
