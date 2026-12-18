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

## 2. Visual system: "Light table" (Dec 2026 overhaul)

**Idea:** the site is an animator's light table. Neutral paper ground, ink type, one red pencil for interaction.
The work is the loudest thing; the animator shows through in a few precise moves: frame-stepped motion,
an onion-skin hover, and a peg-bar mark.

| Role | Token | Value |
|---|---|---|
| Ground (paper) | `--paper` | `#ededea` |
| Raised surface | `--sheet` | `#f6f6f4` |
| Headings, primary text (ink) | `--ink` | `#161616` |
| Body copy | `--ink-2` | `#3d3d3b` (~9:1) |
| Meta, captions | `--ink-3` | `#636360` (~5:1) |
| Hairlines | `--rule` | `#cdcdc8` |
| Control outlines | `--control` | `#9a9a95` (3:1, WCAG 1.4.11) |
| Red pencil: links, active state, focus, hover marks **only** | `--red` | `#c42b2b` (~5:1) |
| Behind loading media | `--media-bg` | `#dcdcd7` |

**Type:** one variable family, Bricolage Grotesque (self-hosted, `font-display: optional` plus a preload, so no layout shift).
- *Display:* weight 760, width 78%, uppercase, line-height around .88. Used for the name, project titles, the closing tile and the next-project title.
- *Text:* the same family at normal width. Body is 18px/1.55 with a 62ch measure; meta is 14px with tabular numerals.
- Chrome (nav, filters, labels) is deliberately sentence case. Only titles are uppercase.

**Signature elements**
- **Peg bar** (round–slot–round, ink, red on hover) beside the logo: the registration bar animators punch their paper for.
- **Onion skin:** on hover a pale ghost of the project's next frame shows through the cover, offset 6/−5px, like the drawing underneath on a light table.
- **Stop-motion timing:** signature motion runs in held 12fps frames (`--frame: 83ms`).

**Pages**
- *Home:* the name in display type, the tagline, discipline filters, then the work grid. The featured project leads at 2×2; a closing "About me" tile fills the last row.
- *Project:* title and meta, with the intro text beside them; a full-width hero (the project's own media, deduped from its gallery); then galleries, embeds and text; then a "Next project" band.
- *About:* circular portrait and text; profiles as a ruled list; a resume button.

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
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` | arrivals, morphs |
| `--ease-in` | `cubic-bezier(.7, 0, .84, 0)` | exits |
| `--ease-hover` | `cubic-bezier(.25, .46, .45, .94)` | the slow hover (expo-out made 650ms *feel* fast) |
| `--dur-micro` / `--dur-short` / `--dur-long` | 120 / 220 / 420ms | press / hover and menus / reveals and lightbox |
| `--dur-morph` | 520ms | cover → hero page morph |
| `--dur-hover` | 650ms in (400ms out) | work-grid hover (owner preference) |
| `--frame` | 83ms | one drawing at 12fps; stop-motion effects use `steps(1)` holds on this grid |

### 4.3 What the site does

| Effect | Job | Notes |
|---|---|---|
| **Drop onto the table:** covers fall into place in 4 held 12fps drawings, staggered on the frame grid | the page's one authored moment | first visit per session only; up to 6 cards, including ones scrolled into view; never during a filter |
| **Cover → hero morph** (cross-document View Transition) | continuity | exactly one element is named `project-cover` (set on click in `js/vt.js`); going back morphs into the card; under reduced motion it's a crossfade in place |
| Cover "lands" in 2 held frames after the morph | juice | only when arriving from the grid |
| **Filter reflow** (same-document View Transition, type `filter`) | continuity | page doesn't fade, only cards move; URL `?kind=`, Back works, live region announces the count |
| Chip label boils once when picked | feedback with personality | 3 frames |
| **Onion-skin hover** plus a 1.02 push-in and a red title underline | feedback, and the light-table idea made literal | pointer devices only |
| Logo letters boil, peg bar turns red | personality | hover only |
| Idle nudge on a visible cover | occasional attention grabber (owner request) | at most 3 per page, only when idle, off when motion is paused |
| Lightbox fade and directional slide | continuity | modal: background inert, Tab trapped, Esc and arrows always work, focus returns to the opener |
| Silent loops play only on screen | performance | footer "Pause animations" stops all loops and nudges (WCAG 2.2.2) |
| **Removed in the overhaul:** fade-up on every block, title morph, resume "pop" | | they were generic or broke under review |

### 4.4 Ideas not yet done

- **Exposure-sheet project header:** a hairline table next to the title with year, role, team, tools and play links, plus a frame counter that steps at 12fps on load.
  Needs role, team and tools facts in the content first.
- **Scatter into order:** the first-visit drop could start from the covers thrown loosely on the table, not just dropped from above.
- **Press on twos:** a 2-frame squash on click before the page morph.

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
- Titles are uniform: every project title shows in capitals (menus, cards, pages). Navigation chrome stays sentence case on purpose.
- Wanted: page and section transitions, scroll reveals, occasional attention grabbers, "fun juice", within the restraint above.
- No phone number anywhere public.

## 7. How to run the next redesign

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
