"""Scrape artwork + project metadata from the Adobe Portfolio site (syoels.com).

Usage:
  python tools/scrape_portfolio.py --manifest-only     # build assets/manifest.json
  python tools/scrape_portfolio.py [slug ...]          # download images (all projects if none given)
"""
import json, os, re, sys, time
import requests
from bs4 import BeautifulSoup

BASE = "https://syoels.com"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")
MANIFEST = os.path.join(ROOT, "tools", "portfolio-manifest.json")
# Videos hosted on Adobe's own player get replaced with these embeds.
EMBED_OVERRIDES = {"frame-jam-2019": ["https://player.vimeo.com/video/457309203"]}
S = requests.Session()
S.headers["User-Agent"] = "Mozilla/5.0 (syoels-site migration)"


def get(url):
    for i in range(4):
        try:
            r = S.get(url, timeout=60)
            r.raise_for_status()
            return r
        except Exception as e:
            if i == 3:
                raise
            time.sleep(2 * (i + 1))


def best_src(img):
    best, bw = img.get("data-src") or img.get("src") or "", 0
    for part in (img.get("data-srcset") or img.get("srcset") or "").split(","):
        bits = part.strip().split()
        if len(bits) == 2 and bits[1].endswith("w"):
            w = int(bits[1][:-1])
            if w > bw:
                best, bw = bits[0], w
    return best if best and not best.startswith("data:") else None


def ext_of(url):
    e = os.path.splitext(url.split("?")[0])[1].lower()
    return ".jpg" if e == ".jpeg" else e


def build_manifest():
    soup = BeautifulSoup(get(BASE + "/work").text, "html.parser")
    projects = []
    for a in soup.select("a"):
        img = a.select_one("img.cover__img")
        if not img:
            continue
        slug = a.get("href", "").rstrip("/").rsplit("/", 1)[-1]
        label = " ".join(a.get_text(" ").split())
        m = re.match(r"(\d{4})\s+(.*)", label)
        year, title = (m.group(1), m.group(2)) if m else ("", label)
        projects.append({"slug": slug, "title": title, "year": year,
                         "cover": {"src": best_src(img), "file": f"projects/{slug}/cover{ext_of(best_src(img))}"}})
    pages = [{"slug": "about-me", "title": "About Me", "page": True}] + projects
    for p in pages:
        d = BeautifulSoup(get(f"{BASE}/{p['slug']}").text, "html.parser")
        main = d.select_one("main") or d
        for junk in main.select("header, nav, .js-site-header, .page-header-wrap"):
            junk.decompose()
        imgs, seen = [], set()
        for img in main.select("img"):
            if "cover__img" in (img.get("class") or []):
                continue
            src = best_src(img)
            if src and "myportfolio.com" in src and src not in seen:
                seen.add(src)
                imgs.append({"src": src, "alt": img.get("alt", "")})
        folder = "site" if p.get("page") else f"projects/{p['slug']}"
        for i, im in enumerate(imgs, 1):
            im["file"] = f"{folder}/{p['slug']}-{i:02d}{ext_of(im['src'])}" if p.get("page") else f"{folder}/{i:02d}{ext_of(im['src'])}"
        p["images"] = imgs
        embeds = [f.get("src") or f.get("data-src") for f in main.select("iframe")]
        p["embeds"] = EMBED_OVERRIDES.get(p["slug"], [e for e in embeds if e])
        texts = []
        for el in main.select(".rich-text, .project-module-text"):
            t = el.get_text("\n", strip=True).replace("Back To Works", "").strip()
            if t and t not in texts and not any(t in x for x in texts):
                texts.append(t)
        p["description"] = "\n\n".join(texts)
        p["links"] = sorted({a["href"] for el in main.select(".rich-text, .project-module-text") for a in el.select("a[href]") if not a["href"].rstrip("/").endswith("/work")})
        print(f"{p['slug']}: {len(imgs)} images, {len(p['embeds'])} embeds")
    # Keep hand-added projects (not on Adobe Portfolio) when rebuilding.
    if os.path.exists(MANIFEST):
        local = [x for x in json.load(open(MANIFEST, encoding="utf-8"))["pages"] if x.get("source") == "local"]
        pages[1:1] = local
    os.makedirs(ASSETS, exist_ok=True)
    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump({"source": BASE, "pages": pages}, f, indent=2, ensure_ascii=False)


def download(slugs):
    pages = json.load(open(MANIFEST, encoding="utf-8"))["pages"]
    for p in pages:
        if (slugs and p["slug"] not in slugs) or p.get("source") == "local":
            continue
        items = p["images"] + ([p["cover"]] if "cover" in p else [])
        for it in items:
            out = os.path.join(ASSETS, it["file"])
            if os.path.exists(out) and os.path.getsize(out) > 0:
                continue
            os.makedirs(os.path.dirname(out), exist_ok=True)
            data = get(it["src"]).content
            with open(out + ".part", "wb") as f:
                f.write(data)
            os.replace(out + ".part", out)
        print(f"{p['slug']}: {len(items)} files")


if __name__ == "__main__":
    if "--manifest-only" in sys.argv:
        build_manifest()
    else:
        download([a for a in sys.argv[1:] if not a.startswith("-")])
