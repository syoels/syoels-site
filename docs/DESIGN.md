# Design & motion guidelines

The rulebook for this site's look and motion, and the starting point for the planned redesign.
It's distilled from the eleven skill repos listed under [Sources](#sources), filtered for this kind of site:
a personal portfolio where **the work leads and the chrome recedes**.

- **Values** live in `src/css/tokens.css`, effects in `src/css/motion.css`, behaviour in `src/js/main.js`.
  This file explains *why*; when it and the code disagree, fix one of them.
- **Content** is not covered here; see `content/README.md`.
- **Your own calls override the sources.** Where you've said something explicitly, it's recorded under
  [Owner preferences](#owner-preferences) and wins over any rule below.

---

## 1. What kind of surface this is

impeccable sorts surfaces into four modes; a portfolio is **Experience**: "the visitor is inside the work;
the artifact leads and chrome recedes." Every other decision follows from that:

- Images and videos are the loudest thing on every page. Type, nav and UI stay quiet around them.
- Spend boldness in **one place** per page (anthropics frontend-design: "let one element be the memorable thing,
  keep everything around it quiet"). Today that place is the cover grid on the home page.
- Copy is in Yoel's own voice: casual, short sentences, "by day / by night", ":)", dashes for asides.
  Don't polish it into marketing copy.

## 2. Visual system (current)

Inherited from the Adobe Portfolio site for parity: white ground, left sidebar, edge-to-edge 3-column cover grid,
centred project column, justified galleries.

| Role | Value | Notes |
|---|---|---|
| Ground | `#fff` | sources prefer a tinted neutral over pure white; candidate for the redesign |
| Text / headings | `#222` | |
| Body copy | `#8a8a8a` | **check contrast:** about 3.5:1 on white, below the 4.5:1 floor for body text (impeccable, huashu). Darken to around `#6b6b6b` |
| Muted (nav, meta) | `#999` | fine for large/secondary text only |
| Accent (links) | `#e93e3e` | the single accent; used for links only. Keep it to one job |
| Display face | Jost (stand-in for Futura PT) | uppercase titles, nav |
| Body face | Mulish (stand-in for Proxima Nova) | 18px / 1.4 |

**Typography rules worth adopting** (huashu typography, impeccable typeset/craft-floor):
- Body measure 65–75 characters (the 760px column at 18px is about 85: slightly long; tighten to `65ch` on text blocks).
- A deliberate type scale (1.25 or 1.333 ratio), no more than five steps.
- `text-wrap: balance` on headings and `text-wrap: pretty` on paragraphs.
- More space above a heading than below it.

### 2.1 Changes since (Dec 2026)

- Tagline "Game Development | Algorithms | 3D Applications | Animation" under the name in the sidebar (from `site.json`).
- The featured project (Kooply Run) comes first in the cover grid; all cells are the same size.
- Project pages end with "Back To Works" on the left and a compact "Next project" link on the right.
- Body text darkened to `#6e6e6e` (was ~3.5:1 contrast, now above 4.5:1).
- Favicon: "YS" in dark grey.
- Responsive WebP images; an accessible lightbox (modal, keyboard-safe, focus returns to the opener).

- Works grid filter tags (Code / 3D / Animation / Hand drawn) above the grid: driven by `site.kinds` + each project's `kinds`, capsule toggles, several at once (a work must have all of them), empty state with "Clear filters", kept in `?tag=a,b`.
- `pair` block: two items side by side; with JS the row pins (sticky) while the 2nd item rises into place 1:1 with the scroll, then the page scrolls on (off for reduced motion). Used for the Shwiflex chat story.
- Each project has a `role` (shown on its cover caption and under the page title). Cover captions read title → light-grey year → role.
- Touch screens: no caption strip over covers; pressing a cover fades its caption in (`.is-touched`). Once you drag/scroll it stays on that cover (no fade-out, no other cover lights up) until every finger lifts.
- Playable games live in `games/<name>` as git submodules (pinned). CI builds each into `/play/<name>/` (`npm run build:games`). A `game` block shows a poster + Play: desktop plays in place (iframe), phones open it full screen. Games update themselves: the deploy workflow checks every 15 min and, if a game moved on, commits the new pointer and redeploys (or run it by hand from the Actions tab).
- Media blocks take an optional `width` (px) for narrow items such as phone screenshots (Shwiflex story).

### 2.2 Tried and reverted: "Light table" overhaul (Dec 2026)

A full redesign was tried: top nav, discipline filters, condensed display type, onion-skin hover, cover-to-hero page morph,
and stop-motion entrance. Two reviewers rated it well, but **Yoel preferred this original design**, so it was reverted
(see git tag `pre-overhaul` and the commits after it). What still applies from it: the content fixes, the performance
and accessibility work listed above, and the lesson that he prefers this calm sidebar-and-grid look to a louder, more
"designed" identity.

## 3. Layout rules

- Grids of images use `minmax(0, 1fr)` tracks; long titles carry `overflow-wrap` so they never overflow (hallmark floor).
- Galleries are justified rows: each item's width follows its aspect ratio so a row shares one height.
  Row height adapts to the gallery's average shape so phone screenshots don't shrink to thumbnails.
- `overflow-x: clip`, never `hidden` or `100vw` (hallmark floor).
- Responsive checks at minimum 1440 and 375 wide (huashu web module). No horizontal scroll on mobile; touch targets at least 44px.
- Don't fall into template scaffolds: identical card grids, numbered sections (01 / 02 / 03) when the content isn't a sequence,
  eyebrow labels over headings (impeccable, hallmark, anthropics).

## 4. Motion

### 4.1 Principles (all sources agree)

1. **Motion needs a job:** continuity (where did I go?), feedback (it heard me), or one earned moment.
   Ask what would be lost if it were instant; if nothing, cut it (hallmark, impeccable, open-design animation-discipline,
   which cites research showing decorative animation doesn't help comprehension).
2. **One authored moment per page, not scattered effects.** "Fade-and-slide-up entrances on each section and hover transitions
   on every card are the generic default and read as AI-generated" (anthropics frontend-design; same rule in impeccable
   craft-floor and huashu web module).
3. **Ease out on arrival, ease in on exit, exits faster** (60–75% of the entrance). Never `linear` except for scrubbing and progress;
   never the browser's default `ease` (hallmark, impeccable, huashu "linear is a number, expo-out is an object").
4. **Snappy by default.** Feedback 100–160ms, state change 150–220ms, overlays and transitions 300–500ms,
   one authored entrance up to about 800ms (open-design, Emil Kowalski, impeccable). Frequent interactions (hover seen 50 times a visit)
   stay at the short end.
5. **Nothing appears from nothing:** enter from `scale(.95–.98)` plus opacity, never `scale(0)` (Emil Kowalski).
6. **Only `transform` and `opacity`** for movement; `clip-path`, blur and mask are allowed when they stay smooth.
   Never `transition: all`, never animate `width`/`height`/`top`/`left` (hallmark floor, huashu-motion).
7. **Content is visible without JavaScript** and every effect has a `prefers-reduced-motion` path:
   drop movement, keep short opacity fades for state changes (hallmark, open-design). View Transitions do **not** respect
   reduced motion on their own; override the pseudo-elements.
8. **Loops are rare and polite:** stop off-screen and in hidden tabs; anything continuous past 5 seconds needs a pause control
   (WCAG 2.2.2); no rapid flashing (more than three flashes a second).
9. **Rhythm is contrast** (huashu-motion): fast against slow, motion against stillness. A hold after something lands is part of the motion.
10. **Juice = anticipation, contact, recovery** (pixelfx): fast in, slow out; a tiny wind-up or press-in before a release; a follow-through that settles.
    Use this vocabulary for press states and the occasional playful moment, not for routine UI.

### 4.2 Tokens

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` | arrivals (expo-out, the common recommendation across huashu, impeccable, hallmark) |
| `--ease-in` | `cubic-bezier(.7, 0, .84, 0)` | exits |
| `--dur-micro` | 120ms | press, colour change |
| `--dur-short` | 220ms | hover, menus, page-out |
| `--dur-long` | 420ms | reveals, page-in, lightbox |
| `--dur-hover` | 650ms | works-grid hover (owner preference: slower and softer) |
| `--stagger` | 45ms | between items revealed together, capped at 6 |
| `--reveal-distance` | 14px | rise distance for reveals |

### 4.3 What the site does today

| Effect | Job | Verdict against the sources |
|---|---|---|
| Cross-page View Transition (page cross-fade only). The card-title → heading morph was removed (owner: letters flew in from too far, scattered); the page title now fades in scaling down from 1.06 with a slight overshoot | continuity | ✅ |
| Cover grid wipes in (clip) with a settling zoom, staggered | the page's one authored moment | ✅ |
| Works-grid hover: slow push-in, translucent info card | feedback | ✅ (tuned per owner preference) |
| Every block and gallery item fades up on scroll on project pages | pacing | ⚠️ exactly the "fade-up on every section" tell. **Recommendation:** keep the reveal only for the first screen of a page, or only for galleries, and let text appear instantly |
| Nav underline draws from the left | feedback | ✅ |
| Logo letters "boil" at 12fps on hover | personality: a stop-motion nod to the animation work | ✅ one memorable detail ("one detail that could only have been put there by this person": open-design anti-slop) |
| Idle cover wobble every 7–12s | occasional attention grabber (owner request) | ⚠️ acceptable as one-shot and intermittent; keep it rare, off under reduced motion, never on project pages |
| Resume link "pop" on arrival | emphasis | ⚠️ borderline decoration; candidate to remove |
| Lightbox fade and directional slide | continuity | ✅ |
| Silent videos play only while on screen | performance | ✅ |

### 4.4 Ideas worth trying (inspiration)

- **Cover → page shared element** (oil-motion pattern 03 "small window expands into the main stage"): morph the clicked cover image
  into the top of the project page with a View Transition. It's a natural upgrade of the current title morph, and probably the strongest
  single moment the site could have.
- **Scatter into order** (oil-motion 05): on first load, covers start slightly rotated and offset, like prints thrown on a desk, and settle
  into the grid. Fits a stop-motion and hand-made identity; do it once per session.
- **Press with anticipation** (pixelfx, Emil Kowalski): buttons dip to `scale(.97)` on press and spring back with slight overshoot.
- **Frame-step reveals** (stop-motion vocabulary): use `steps()` timing on one signature element instead of smooth tweens, so the motion
  itself says "animator". Use it once, not everywhere.

## 5. Things never to do

Compiled from the anti-pattern lists in impeccable, hallmark, open-design, stitch taste-design, huashu-design and anthropics frontend-design:

- Purple-to-blue or neon gradients, gradient text, glow halos.
- Emoji or Unicode glyphs as icons; hand-drawn browser or OS frames.
- A coloured bar down one side of a rounded card; cards inside cards; identical card grids as page structure.
- Eyebrow labels over headings; `A · B · C` middle-dot meta strings; `→` glued to link text; numbered sections that aren't sequences.
- One italic or coloured word inside a heading.
- Invented numbers, testimonials or logo walls.
- Custom cursors, cursor followers, parallax for its own sake, endless decorative loops, bouncing "scroll down" chevrons.
- `transition: all`; animating layout properties.
- Warm cream + serif + terracotta, or near-black + one acid accent, or default Tailwind indigo, chosen because they're defaults rather than for this subject.

## 6. Owner preferences

Recorded from Yoel's own requests. These win over any rule above.

- Motion: "be snappy, use ease curves, don't overdo it."
- Works-grid hover: slower and subtler zoom; translucent, not aggressive, overlay; smaller title text.
- Menu items are uniform: all project titles shown in capitals. (hallmark bans tracked-caps nav; this is a deliberate exception.)
- Kooply Run is the lead project and is listed under Games, not Tech art.
- Prefers the original sidebar design over the "Light table" overhaul.
- Wanted: page and section transitions, scroll reveals, occasional attention grabbers, "fun juice", within the restraint above.
- No phone number anywhere public.

## 7. How to run the redesign

A process that works, combining the sources:

1. **Name the subject's world first** (anthropics frontend-design, impeccable new-work): animation, stop motion, game dev, 3D scans,
   sketchbooks, Bezalel. List concrete artifacts from that world (a dope sheet, an exposure sheet, a light table, a sketchbook spread,
   a game level editor, a film slate) and design from them, not from "portfolio template".
2. **Make three genuinely different directions** before building one (huashu-design's three-direction gate).
   Show each as a real first screen, not a mood board, and pick one.
3. **Write the choice down here** as tokens (4–6 named colours, the type roles, the layout concept) and one line on what the
   memorable element is.
4. **Build only in `src/`.** `content/` and `assets/` don't change for a redesign.
5. **Check before shipping:** screenshots at 1440 and 375, reduced motion on, contrast, keyboard focus, no console errors.
   Then "remove one accessory" (anthropics frontend-design).

Directions from the sources that suit a portfolio like this:

| Direction | From | Why it fits |
|---|---|---|
| Gallery dark: deep negative space, single-column large images, small caption text | huashu-design web styles | the work leads completely |
| White-box gallery (Kenya Hara): generous white, quiet type, precise spacing | huashu-design | close to today's look, but more intentional |
| Magazine: serif display, sans body, mono metadata, images as first-class citizens | guizang Style A | suits the sketchbook and drawing work |
| Swiss: one sans, extreme size contrast, 12-column grid, a single accent, hairline rules | guizang Style B | suits the tech-art and tools side (Kooply, Houdini) |
| Stop-motion / hand-made: paper texture, frame-stepped motion, slightly imperfect alignment | derived from the work itself | the most specific to Yoel; highest risk, highest payoff |

## Sources

| Repo | What was used |
|---|---|
| [anthropics/skills](https://github.com/anthropics/skills) · frontend-design | subject-first design, one bold move, generic-AI tells, restraint |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | surface modes (Experience), craft floor, animate, quieter, typeset, layout |
| [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | non-negotiable floor, motion durations and easings, one reveal per page, scroll choreography budget |
| [nexu-io/open-design](https://github.com/nexu-io/open-design) | animation-discipline (research-backed thresholds, reduced motion, loops), anti-AI-slop, Emil Kowalski motion skills |
| [google-labs-code/stitch-skills](https://github.com/google-labs-code/stitch-skills) | DESIGN.md structure, taste-design anti-patterns (its "perpetual micro-motion" advice is deliberately **not** followed here) |
| [alchaincyf/huashu-design](https://github.com/alchaincyf/huashu-design) | three-direction process, animation best practices (expo-out, holds, physics), typography scale and measure, web style library |
| [alchaincyf/huashu-motion](https://github.com/alchaincyf/huashu-motion) | rhythm is contrast, every change has a verb, craft holds up close |
| [oil-oil/oil-motion](https://github.com/oil-oil/oil-motion) | web motion pattern cards (small window → stage, scatter into order, shared geometry), one source of truth per fact |
| [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) | juice: anticipation, contact freeze, recovery; fast in, slow out; "trust your eyes" |
| [op7418/guizang-ppt-skill](https://github.com/op7418/guizang-ppt-skill) | magazine and Swiss direction principles (structure over decoration, single accent, images first) |
| [Vincentwei1021/anything2explainer](https://github.com/Vincentwei1021/anything2explainer) | holds after elements land, one hero per shot, no "breathing" added to static objects to fake life |

Most of these repos are written for slides, videos or generated UI; only the parts that apply to a website were kept.
