// Turns the hand-editable content (content/*.json) into the view-model the templates use.
// Everything derivable lives here, so the content files only hold facts a human decides:
//   media dimensions + type  -> read from the file itself
//   video poster             -> "<name>.poster.jpg" next to the video, if present
//   embed provider/src/ratio -> parsed from the plain URL
//   text                     -> Markdown -> HTML
//   hidden: true             -> dropped (projects, blocks and individual media items)
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import MarkdownIt from "markdown-it";
import { imageSize } from "image-size";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const CONTENT = path.join(ROOT, "content");
const SHOW_HIDDEN = !!process.env.SHOW_HIDDEN; // preview hidden items locally

const md = new MarkdownIt({ html: false, linkify: true, breaks: false });
const defaultLink = md.renderer.rules.link_open || ((t, i, o, e, s) => s.renderToken(t, i, o));
md.renderer.rules.link_open = (tokens, idx, opts, env, self) => {
  const href = tokens[idx].attrGet("href") || "";
  if (/^https?:\/\//.test(href)) {
    tokens[idx].attrSet("target", "_blank");
    tokens[idx].attrSet("rel", "noopener");
  }
  return defaultLink(tokens, idx, opts, env, self);
};

export const readJson = (rel) => JSON.parse(readFileSync(path.join(CONTENT, rel), "utf8"));
export const listJson = (dir) =>
  readdirSync(path.join(CONTENT, dir)).filter((f) => f.endsWith(".json")).sort()
    .map((f) => ({ slug: f.replace(/\.json$/, ""), ...readJson(path.join(dir, f)) }));

const visible = (x) => x && (SHOW_HIDDEN || !x.hidden);
const fileOf = (src) => path.join(ROOT, decodeURIComponent(src.replace(/^\//, "")));

function mp4Size(file) {
  const buf = readFileSync(file);
  const walk = (start, end) => {
    for (let o = start; o + 8 <= end; ) {
      let size = buf.readUInt32BE(o);
      const type = buf.toString("latin1", o + 4, o + 8);
      let hdr = 8;
      if (size === 1) { size = Number(buf.readBigUInt64BE(o + 8)); hdr = 16; }
      if (size === 0) size = end - o;
      if (["moov", "trak"].includes(type)) { const r = walk(o + hdr, o + size); if (r) return r; }
      if (type === "tkhd") {
        const p = o + hdr, v = buf[p];
        const w = buf.readUInt32BE(p + (v === 1 ? 88 : 76)) >>> 16;
        const h = buf.readUInt32BE(p + (v === 1 ? 92 : 80)) >>> 16;
        if (w && h) return { width: w, height: h };
      }
      o += size;
    }
    return null;
  };
  return walk(0, buf.length);
}

const sizeCache = new Map();
export function media(m) {
  if (!visible(m) || !m.src) return null;
  const isVideo = /\.(mp4|webm|mov)$/i.test(m.src);
  const file = fileOf(m.src);
  if (!sizeCache.has(file)) {
    let dims = { width: 16, height: 9 };
    try { dims = isVideo ? mp4Size(file) || dims : imageSize(readFileSync(file)); }
    catch (e) { console.warn(`[content] missing or unreadable media: ${m.src}`); }
    sizeCache.set(file, { width: dims.width, height: dims.height });
  }
  const out = { src: m.src, type: isVideo ? "video" : "image", alt: m.alt || "", ...sizeCache.get(file) };
  const poster = m.src.replace(/\.[^.]+$/, ".poster.jpg");
  if (isVideo && existsSync(fileOf(poster))) out.poster = poster;
  if (!isVideo) {
    // responsive WebP variants made by tools/optimize-images.py, found by naming convention
    const stem = m.src.replace(/\.[^.]+$/, "");
    const set = [640, 1280].filter((w) => w < out.width && existsSync(fileOf(`${stem}.w${w}.webp`))).map((w) => `${stem}.w${w}.webp ${w}w`);
    if (existsSync(fileOf(`${stem}.webp`))) set.push(`${stem}.webp ${out.width}w`);
    if (set.length) out.srcset = set.join(", ");
  }
  return out;
}

export function embed(url) {
  let m;
  const yt = (id, aspect, watch) => ({ provider: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}`, aspect,
    watch, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` });
  if ((m = url.match(/youtube\.com\/shorts\/([\w-]+)/))) return yt(m[1], "9/16", `https://www.youtube.com/shorts/${m[1]}`);
  if ((m = url.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/))([\w-]+)/)))
    return yt(m[1], "16/9", `https://www.youtube.com/watch?v=${m[1]}`);
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)))
    return { provider: "vimeo", src: `https://player.vimeo.com/video/${m[1]}`, aspect: "16/9", watch: `https://vimeo.com/${m[1]}` };
  if ((m = url.match(/itch\.io\/embed\/(\d+)/)))
    return { provider: "itch", src: `https://itch.io/embed/${m[1]}?linkback=true`, width: 552, height: 167 };
  return { provider: "other", src: url, aspect: "16/9" };
}

export function block(b) {
  if (!visible(b)) return null;
  switch (b.type) {
    case "text": return { type: "text", html: md.render(b.body || "") };
    case "media": { const item = media(b.item); return item && { type: "media", item, width: Number(b.width) || null }; }
    case "gallery": { const items = (b.items || []).map(media).filter(Boolean); return items.length ? { type: "gallery", items } : null; }
    case "pair": { const items = (b.items || []).map(media).filter(Boolean).slice(0, 2); return items.length ? { type: "pair", items } : null; }
    case "links": { const items = (b.items || []).filter((l) => l && l.url && l.label); return items.length ? { type: "links", items } : null; }
    case "game": {
      // a playable web game: poster + Play. Desktop plays it in place (iframe); phones open it full screen.
      if (!b.src) return null;
      const poster = b.poster ? media({ src: b.poster }) : null, posterMobile = b.posterMobile ? media({ src: b.posterMobile }) : null;
      return { type: "game", src: b.src, title: b.title || "Game", poster, posterMobile, aspect: b.aspect || "16/10" };
    }
    case "embed": return b.url ? { type: "embed", title: b.title || "", ...embed(b.url), ...(b.aspect ? { aspect: b.aspect } : {}) } : null;
    case "row": { const children = (b.children || []).map(block).filter(Boolean); return children.length ? { type: "row", children } : null; }
    case "section": {
      // a titled part of a page: heading + optional text + its own blocks; revealed as one unit
      const children = (b.children || []).map(block).filter(Boolean);
      return { type: "section", title: b.title || "", html: b.body ? md.render(b.body) : "", children };
    }
    case "tagline": return { ...b };
    case "contact": return { ...b, html_intro: md.renderInline(b.intro || ""), html_outro: md.renderInline(b.outro || "") };
    default: console.warn(`[content] unknown block type: ${b.type}`); return null;
  }
}

export const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

// All media items of a page in reading order (through rows and galleries).
function allMedia(blocks) {
  const out = [];
  for (const b of blocks) {
    if (b.type === "media") out.push(b.item);
    if (b.type === "gallery" || b.type === "pair") out.push(...b.items);
    if (b.type === "row" || b.type === "section") out.push(...allMedia(b.children));
  }
  return out;
}
// Remove one media item (by src) from galleries / media blocks so it isn't shown twice.
function withoutMedia(blocks, src) {
  return blocks.map((b) => {
    if (b.type === "gallery") {
      const items = b.items.filter((m) => m.src !== src);
      return items.length > 1 ? { ...b, items } : items.length ? { type: "media", item: items[0] } : null;
    }
    if (b.type === "media") return b.item.src === src ? null : b;
    if (b.type === "row") { const children = withoutMedia(b.children, src); return children.length ? { ...b, children } : null; }
    return b;
  }).filter(Boolean);
}

export function page(p) {
  const blocks = (p.blocks || []).map(block).filter(Boolean);
  const cover = p.cover ? media(p.cover) : null;
  const pool = allMedia(blocks);
  // hero: explicit "hero" field, else the first landscape media on the page, else the cover
  const hero = (p.hero && media(p.hero)) || pool.find((m) => m.width / m.height >= 1.2) || null;
  // onion skin for the work-grid hover: the first other picture of the project
  const onionSrc = pool.find((m) => (!cover || m.src !== cover.src) && (m.type === "image" || m.poster));
  const onion = onionSrc ? (onionSrc.type === "image" ? onionSrc : { ...onionSrc, type: "image", src: onionSrc.poster, srcset: undefined }) : null;
  return {
    ...p, cover, hero: hero || cover, heroIsCover: !hero || (cover && hero.src === cover.src), onion,
    blocks, // (the old sidebar design shows no hero, so nothing is deduped; use withoutMedia() if a hero comes back)
    kinds: (p.kinds || []).map((label) => ({ label, slug: slugify(label) })),
  };
}

// Order: the featured project first (it leads the grid at double size), then by "order".
export const projects = () =>
  listJson("projects").filter(visible)
    .sort((a, b) => (b.featured === true) - (a.featured === true) || (a.order ?? 1e9) - (b.order ?? 1e9) || a.slug.localeCompare(b.slug))
    .map(page);
