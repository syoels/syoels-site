# Content (single source of truth)

Everything the site *says* lives here; everything it *looks like* lives in `src/`.
Each fact is stored once. Anything that can be derived (image sizes, video posters,
embed players, nav lists) is computed at build time by `src/_data/lib/normalize.js`.

```
content/
  site.json            name, tagline, SEO title/description, email, resume, nav, disciplines, social links
  pages/about.json     About Me page (blocks)
  projects/<slug>.json one file per project; the file name is the URL (/good-boy/)
assets/
  projects/<slug>/...  media files (videos: silent loops + optional <name>.poster.jpg)
  files/               downloads (resume)
```

## Project file
```json
{
  "title": "GOOD BOY",
  "year": "2020",
  "kinds": ["Games"],   // disciplines, used by the home filters; options listed in site.json "kinds"
  "order": 30,          // lower = earlier in the grid and menu
  "hidden": false,      // true = not published (file kept)
  "cover": { "src": "/assets/projects/good-boy/cover.png" },
  "blocks": [ ... ]
}
```
Delete the file to remove a project completely. Rename the file to change its URL.

## Blocks
Every block (and every media item) accepts `"hidden": true`.

| type      | fields                               |
|-----------|--------------------------------------|
| `text`    | `body` (Markdown)                    |
| `media`   | `item: { src, alt? }`                |
| `gallery` | `items: [{ src, alt? }]`             |
| `embed`   | `url` (YouTube / Shorts / Vimeo / itch.io embed URL), `title?`, `aspect?` |
| `row`     | `children: [block]` side-by-side     |
| `contact` | `intro`, `outro`, `resume_text` (email/links/resume come from site.json) |
| `tagline` | `intro` (text before the tagline; the tagline itself is `site.json` → `tagline`) |

## Editing
- In the browser: `/admin/` (GitHub login; every save is a commit).
- By hand: edit the JSON, run `npm start`, check http://localhost:8080.
- `SHOW_HIDDEN=1 npm start` previews hidden items.

`tools/migration/` holds the one-time Adobe Portfolio import (archived; not a source of truth).
