"""Build the design-agnostic content catalogue (content/*.json) from the live
Adobe Portfolio pages + the files already downloaded into assets/.

Each page becomes an ordered list of typed blocks:
  text    {html}                         sanitized rich text (a, br, p, strong, em)
  gallery {items:[media]}                justified grid (Portfolio "media collection")
  media   {item: media}                  single full-width image / video
  embed   {provider, src, aspect, title} YouTube / Vimeo / itch.io iframe
  row     {children:[block]}             side-by-side blocks (Portfolio "tree")
media = {src, type: image|video, width, height, alt, poster?}

Usage: python tools/build_catalogue.py
"""
import json, os, re, subprocess
import requests
from bs4 import BeautifulSoup, NavigableString
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(ROOT, "assets", *p)
BASE = "https://syoels.com"
manifest = json.load(open(os.path.join(ROOT, "tools", "portfolio-manifest.json"), encoding="utf-8"))
SRC2ITEM = {}
for p in manifest["pages"]:
    for it in p["images"] + ([p["cover"]] if p.get("cover") else []):
        if it.get("src"):
            SRC2ITEM[it["src"].split("?")[0]] = it
EMBED_OVERRIDES = {"frame-jam-2019": "https://player.vimeo.com/video/457309203"}
LINK_REWRITES = {"https://syoelsadobe.myportfolio.com/work": "/"}


def dims(rel):
    path = A(rel)
    if rel.endswith(".mp4"):
        out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                              "stream=width,height", "-of", "csv=p=0", path], capture_output=True, text=True).stdout
        w, h = out.strip().split(",")[:2]
        return int(w), int(h)
    return Image.open(path).size


def media(it):
    w, h = dims(it["file"])
    m = {"src": "/assets/" + it["file"], "type": it.get("type", "image"), "width": w, "height": h, "alt": it.get("alt", "")}
    if it.get("poster"):
        m["poster"] = "/assets/" + it["poster"]
    return m


def best_src(img):
    best, bw = img.get("data-src") or img.get("src") or "", 0
    for part in (img.get("data-srcset") or img.get("srcset") or "").split(","):
        b = part.strip().split()
        if len(b) == 2 and b[1].endswith("w") and int(b[1][:-1]) > bw:
            best, bw = b[0], int(b[1][:-1])
    return best.split("?")[0]


def clean_html(node):
    """Keep only structural/inline-semantic markup; drop Portfolio styling."""
    keep = {"a", "br", "strong", "b", "em", "i", "u", "p"}
    for el in node.find_all(True):
        if el.name == "div":
            el.name = "p"
        if el.name not in keep:
            el.unwrap()
            continue
        href = el.get("href")
        el.attrs = {}
        if el.name == "a" and href:
            href = LINK_REWRITES.get(href.rstrip("/"), href)
            el["href"] = href
            if href.startswith("http"):
                el["target"], el["rel"] = "_blank", "noopener"
    html = node.decode_contents().strip()
    html = re.sub(r"<p>\s*(<br/?>)?\s*</p>", "", html)
    return html


def embed(src, iframe=None):
    src = src.split("&api_key")[0]
    if "youtube" in src:
        vid = re.search(r"embed/([\w-]+)", src).group(1)
        return {"type": "embed", "provider": "youtube", "id": vid, "src": f"https://www.youtube-nocookie.com/embed/{vid}", "aspect": "16/9"}
    if "vimeo" in src:
        return {"type": "embed", "provider": "vimeo", "src": src, "aspect": "16/9"}
    if "itch.io" in src:
        return {"type": "embed", "provider": "itch", "src": src.split("?")[0] + "?linkback=true", "width": 552, "height": 167}
    return {"type": "embed", "provider": "other", "src": src, "aspect": "16/9"}


def parse_module(m, slug):
    kind = next((c[len("project-module-"):] for c in m.get("class", []) if c.startswith("project-module-")), "")
    if kind == "text":
        rt = m.select_one(".rich-text") or m
        if rt.get_text(strip=True) in ("", "Back To Works"):
            return None
        return {"type": "text", "html": clean_html(rt)}
    if kind in ("media_collection", "image"):
        items = []
        for img in m.select("img"):
            if "js-grid__item-image" in (img.get("class") or []) or kind == "image":
                it = SRC2ITEM.get(best_src(img))
                if it and not any(x["src"] == "/assets/" + it["file"] for x in items):
                    items.append(media(it))
        if not items:
            return None
        return {"type": "media", "item": items[0]} if kind == "image" and len(items) == 1 else {"type": "gallery", "items": items}
    if kind in ("embed", "video"):
        if slug in EMBED_OVERRIDES:
            return embed(EMBED_OVERRIDES[slug])
        f = m.select_one("iframe")
        return embed(f.get("src") or f.get("data-src")) if f else None
    if kind == "tree":
        kids = [b for b in (parse_module(c, slug) for c in direct_modules(m)) if b]
        return {"type": "row", "children": kids} if kids else None
    return None


def direct_modules(root):
    out = []
    for m in root.select(".project-module"):
        parent = m.find_parent(class_="project-module")
        if parent is (root if "project-module" in (root.get("class") or []) else None):
            out.append(m)
    return out


def scrape_page(p):
    d = BeautifulSoup(requests.get(f"{BASE}/{p['slug']}", timeout=60).text, "html.parser")
    main = d.select_one(".project-modules, .page-content") or d
    return [b for b in (parse_module(m, p["slug"]) for m in direct_modules(main)) if b]


def local_blocks(p):
    imgs = [x for x in p["images"] if x.get("type") != "video"]
    vids = [x for x in p["images"] if x.get("type") == "video"]
    blocks = [{"type": "text", "html": "<p>" + p["description"] + "</p>"}]
    if imgs: blocks.append({"type": "gallery", "items": [media(x) for x in imgs]})
    if vids: blocks.append({"type": "gallery", "items": [media(x) for x in vids]})
    for src, title in zip(p.get("embeds", []), p.get("embed_titles", [])):
        e = embed(src); e["title"] = title
        if p["slug"] == "kooply-run-level-editor": e["aspect"] = "9/16"
        blocks.append(e)
    return blocks


def main():
    projects, about = [], None
    for p in manifest["pages"]:
        blocks = local_blocks(p) if p.get("source") == "local" else scrape_page(p)
        entry = {"slug": p["slug"], "title": p["title"], "year": p.get("year", ""), "blocks": blocks}
        if p.get("cover"):
            entry["cover"] = media(p["cover"])
        if p["slug"] == "about-me":
            about = entry
        else:
            projects.append(entry)
        print(p["slug"], [b["type"] for b in blocks])
    os.makedirs(os.path.join(ROOT, "content"), exist_ok=True)
    json.dump(projects, open(os.path.join(ROOT, "content", "projects.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    json.dump(about, open(os.path.join(ROOT, "content", "about.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)


if __name__ == "__main__":
    main()
