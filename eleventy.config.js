import { HtmlBasePlugin } from "@11ty/eleventy";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

// Content lives in /content (design-agnostic JSON) and /assets (media).
// Everything under /src is presentation: swap it out for a redesign.
export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin); // rewrites absolute URLs when hosted under a sub-path

  eleventyConfig.addPassthroughCopy({ assets: "assets" });
  eleventyConfig.addPassthroughCopy({ "src/css": "css", "src/js": "js", "src/robots.txt": "robots.txt", "src/admin": "admin" });
  eleventyConfig.addPassthroughCopy({
    "node_modules/@fontsource-variable/bricolage-grotesque/files": "fonts/bricolage/files",
  });
  // Font CSS: fontsource's file with font-display "optional" (paired with a preload in <head>):
  // the display face either renders on the first frame or not at all, so the big titles never jump (CLS).
  eleventyConfig.on("eleventy.after", ({ dir }) => {
    const src = readFileSync("node_modules/@fontsource-variable/bricolage-grotesque/standard.css", "utf8");
    mkdirSync(`${dir.output}/fonts/bricolage`, { recursive: true });
    writeFileSync(`${dir.output}/fonts/bricolage/standard.css`, src.replace(/font-display:\s*swap/g, "font-display: optional"));
  });
  eleventyConfig.watchIgnores.add("assets/**");
  eleventyConfig.addWatchTarget("content/");

  // Aspect ratio (width / height) of a block, used to size side-by-side rows.
  eleventyConfig.addFilter("ratio", (block) => {
    if (!block) return 1;
    if (block.type === "media") return block.item.width / block.item.height;
    if (block.type === "embed") {
      if (block.width) return block.width / block.height;
      const [w, h] = (block.aspect || "16/9").split("/").map(Number);
      return w / h;
    }
    if (block.type === "gallery") return block.items.reduce((s, m) => s + m.width / m.height, 0);
    return 1;
  });
  eleventyConfig.addFilter("avgRatio", (items) => (items.reduce((s, m) => s + m.width / m.height, 0) / items.length).toFixed(3));
  // "a / b": keep the slash with the word before it so a line never starts with "/"
  eleventyConfig.addFilter("keepSlashes", (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/ \/ /g, "&nbsp;/ "));
  eleventyConfig.addFilter("without", (arr, item) => (arr || []).filter((x) => x !== item));
  // "A | B | C": render the pipes as quiet separators (hidden from screen readers)
  eleventyConfig.addFilter("separators", (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .split(/\s*\|\s*/).map((part) => `<span class="tag">${part}</span>`).join('<span class="sep" aria-hidden="true"> | </span>'));
  eleventyConfig.addFilter("ofType", (blocks, type) => (blocks || []).filter((b) => b.type === type));
  eleventyConfig.addFilter("notOfType", (blocks, type) => (blocks || []).filter((b) => b.type !== type));
  eleventyConfig.addFilter("absoluteUrl", (path, base) => new URL(path, base).href);

  // OFFLINE=1: rewrite root-relative URLs to relative ones so _site/*.html opens straight from disk.
  if (process.env.OFFLINE) {
    eleventyConfig.addTransform("offline-relative-urls", function (html) {
      const out = this.page.outputPath || "";
      if (!out.endsWith(".html")) return html;
      const depth = out.replace(/\\/g, "/").split("/_site/")[1].split("/").length - 1;
      const up = depth ? "../".repeat(depth) : "./";
      return html.replace(/(\s(?:src|href|poster)=")\/(?!\/)([^"#]*)(#[^"]*)?"/g, (m, attr, path, hash = "") => {
        if (path === "" || path.endsWith("/")) path += "index.html";
        return `${attr}${up}${path}${hash}"`;
      });
    });
  }

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md"],
    htmlTemplateEngine: "njk",
  };
}
