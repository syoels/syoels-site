# Motion

Principles (distilled from impeccable `animate`, hallmark `microinteractions` / `scroll-choreography`):
every effect has a job; snappy; ease-out on enter, faster ease-in on exit; capped stagger;
content visible without JS; reduced motion keeps fades and drops movement.

Tokens live in `src/css/tokens.css` (`--ease-out`, `--ease-in`, `--dur-*`, `--stagger`); effects in `src/css/motion.css`; behaviour in `src/js/main.js`.

| Effect | Job | Where |
|---|---|---|
| Cross-page View Transition; card title morphs into page heading | continuity | `@view-transition`, `view-transition-name: t-<slug>` |
| Covers wipe in (clip) with a settling zoom, staggered per batch | the one focal entrance | `.cover-card.reveal` |
| Blocks / gallery items fade-rise once on scroll | pacing, not decoration | `.reveal` + IntersectionObserver |
| Cover hover: image push-in, info card scales up, text rises | feedback | `.cover-card:hover` |
| Nav underline draws from left | feedback | `.site-nav a::after` |
| Logo letters "boil" at 12fps on hover | personality (stop-motion nod) | `@keyframes boil` |
| Idle cover wobble every ~7-12s (only when idle, visible, in view) | occasional attention grabber | `.nudge` |
| Lightbox: fade in, directional slide between items | continuity | `lb-in` |
| Videos play only while on screen | performance | `video[data-autoplay]` |

Turning something off: delete its rule in `motion.css` - nothing else depends on it.
