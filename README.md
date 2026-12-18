# syoels-site

Yoel Simhovitch's portfolio: a static site (Eleventy) generated from a JSON content catalogue, hosted on GitHub Pages.

```
content/   what the site says  - single source of truth (see content/README.md)
assets/    media + downloads
src/       how it looks        - layouts, components, CSS tokens, motion, JS (swap for a redesign)
tools/     cms config generator, offline build, archived Adobe Portfolio migration
docs/      DESIGN.md: the "Light table" design & motion system, inspiration, redesign process
```

## Run it

After adding images, run `python tools/optimize-images.py` (makes the responsive WebP versions).

```sh
npm install              # once (on each machine)
npm start                # live preview at http://localhost:8080
npm run build            # production build into _site/
npm run build:offline    # _site/ with relative links: open _site/index.html straight from disk
SHOW_HIDDEN=1 npm start  # preview items marked hidden
```

## Edit content
- **Browser:** https://syoels.com/admin/ (or `/syoels-site/admin/` before the domain moves). Sign in with a GitHub fine-grained token (this repo only, *Contents: read & write*). Each save is a commit; the site redeploys in ~1 min.
- **By hand:** edit `content/**/*.json`, commit, push.

## Deploy
Push to `main` → `.github/workflows/deploy.yml` builds and publishes to GitHub Pages.
One-time: repo *Settings → Pages → Source: GitHub Actions*.

## Redesign
Content and presentation are separate: a redesign replaces `src/` (start with `src/css/tokens.css`);
`content/` and `assets/` stay as they are. Templates consume the normalized view-model from
`src/_data/lib/normalize.js`.
