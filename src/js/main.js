// Small progressive enhancements. The site works without JS (videos just won't autoplay).

// --- mobile menu ---
const toggle = document.querySelector(".menu-toggle");
const nav = document.getElementById("site-nav");
toggle?.addEventListener("touchstart", () => {}, { passive: true }); // lets :active (press squeeze) fire on iOS
toggle?.addEventListener("click", () => {
  const open = toggle.getAttribute("aria-expanded") !== "true";
  nav.querySelectorAll(".site-nav__sub li").forEach((li, i) => li.style.setProperty("--n", i));
  toggle.classList.add("has-toggled"); // animate icon swaps only after the first tap, never on page load
  toggle.setAttribute("aria-expanded", String(open));
  nav.classList.toggle("is-open", open);
});

// --- touch screens: pressing a cover shows its caption (like desktop hover). Once the finger drags/scrolls the
//     caption stays on that cover (no fade-out, no other cover lighting up) until every finger is lifted ---
if (matchMedia("(hover: none)").matches && document.querySelector(".cover-grid")) {
  let cur = null;
  const set = (el) => { if (el === cur) return; cur?.classList.remove("is-touched"); el?.classList.add("is-touched"); cur = el; };
  document.addEventListener("touchstart", (e) => {
    if (e.touches.length > 1) return;                       // extra fingers never change the caption
    const t = e.changedTouches[0];
    set(document.elementFromPoint(t.clientX, t.clientY)?.closest(".cover-card") || null);
  }, { passive: true });
  const end = (e) => { if (e.touches.length === 0) set(null); };
  const lift = () => set(null);
  document.addEventListener("touchend", end, { passive: true });
  document.addEventListener("touchcancel", end, { passive: true });
  addEventListener("pagehide", lift);
  addEventListener("pageshow", lift);              // coming back to the grid (back button) starts clean
  document.addEventListener("contextmenu", lift);  // long-press menu can swallow touchend
  document.addEventListener("visibilitychange", lift);
}

// --- game blocks: Play loads the game in place on desktop; on phones the link just opens it full screen ---
document.querySelectorAll("[data-game-src]").forEach((a) => a.addEventListener("click", (e) => {
  if (matchMedia("(max-width: 860px), (hover: none)").matches) return;   // phones: follow the link (full screen)
  e.preventDefault();
  const frame = document.createElement("div");
  frame.className = "game__frame";
  const f = document.createElement("iframe");
  Object.assign(f, { src: a.dataset.gameSrc, title: a.dataset.gameTitle, allow: "autoplay; fullscreen; gamepad; accelerometer; gyroscope", allowFullscreen: true });
  frame.append(f); a.replaceWith(frame); f.focus();
}));

// --- platform-aware links: items with an Apple alternative (App Store) go there on iPhone / iPad / Mac ---
if (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
  document.querySelectorAll("a[data-apple-href]").forEach((a) => { a.href = a.dataset.appleHref; });
}

// --- silent looping videos (converted GIFs): play only while on screen, never while motion is paused ---
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
const videos = [...document.querySelectorAll("video[data-autoplay]")];
const onScreen = new Set();
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target);
      if (e.isIntersecting && !reduceMotion) e.target.play().catch(() => {});
      else e.target.pause();
    }
  }, { rootMargin: "200px 0px" });
  videos.forEach((v) => io.observe(v));
}
if (reduceMotion) videos.forEach((v) => (v.controls = true));

// --- lightbox: modal (page behind is inert, Tab stays inside), Esc/arrows always work, focus returns to the opener ---
const box = document.querySelector(".lightbox");
const stage = box?.querySelector(".lightbox__stage");
const count = box?.querySelector(".lightbox__count");
const behind = () => document.querySelectorAll("body > *:not(.lightbox)");
let group = [];
let index = 0;
let opener = null;

function render(dir = 0) {
  const link = group[index];
  stage.replaceChildren();
  stage.classList.toggle("from-right", dir > 0);
  stage.classList.toggle("from-left", dir < 0);
  let el;
  if (link.dataset.type === "video") {
    // silent loops: no native controls (they swallow Esc/arrows for keyboard users); click or Space pauses
    el = document.createElement("video");
    Object.assign(el, { src: link.href, muted: true, loop: true, autoplay: true, playsInline: true, tabIndex: -1 });
    el.addEventListener("click", (e) => { e.stopPropagation(); el.paused ? el.play() : el.pause(); });
  } else {
    el = document.createElement("img");
    const img = link.querySelector("img");
    el.src = link.href;
    if (img?.srcset) { el.srcset = img.srcset; el.sizes = "100vw"; }
    el.alt = img?.alt || "";
  }
  el.className = "media";
  stage.append(el);
  const multi = group.length > 1;
  box.querySelector(".lightbox__prev").hidden = !multi;
  box.querySelector(".lightbox__next").hidden = !multi;
  if (count) count.textContent = multi ? `${index + 1} / ${group.length}` : "";
}
function open(link) {
  opener = link;
  group = [...document.querySelectorAll(".page-blocks .lightbox-link")].filter((a) => getComputedStyle(a).pointerEvents !== "none");
  index = Math.max(0, group.indexOf(link));
  render();
  box.classList.add("is-opening");
  box.hidden = false;
  behind().forEach((el) => (el.inert = true));
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.remove("is-opening")));
  document.body.style.overflow = "hidden";
  box.querySelector(".lightbox__close").focus();
}
function close() {
  box.classList.add("is-closing");
  setTimeout(() => { box.hidden = true; box.classList.remove("is-closing"); stage.replaceChildren(); }, reduceMotion ? 0 : 160);
  behind().forEach((el) => (el.inert = false));
  document.body.style.overflow = "";
  opener?.focus();
}
const step = (d) => { index = (index + d + group.length) % group.length; render(d); };

if (box) {
  document.addEventListener("click", (e) => {
    const link = e.target.closest(".lightbox-link");
    if (!link || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    open(link);
  });
  box.querySelector(".lightbox__close").addEventListener("click", close);
  box.querySelector(".lightbox__prev").addEventListener("click", () => step(-1));
  box.querySelector(".lightbox__next").addEventListener("click", () => step(1));
  box.addEventListener("click", (e) => { if (e.target === box || e.target === stage) close(); });
  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); close(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === " " && document.activeElement?.tagName !== "BUTTON") {
      const v = stage.querySelector("video");
      if (v) { e.preventDefault(); v.paused ? v.play() : v.pause(); }
    }
    if (e.key === "Tab") {
      const f = [...box.querySelectorAll("button:not([hidden])")];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  let x0 = null;
  box.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  box.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    x0 = null;
  });
}

// --- Works filter tags: toggles, several can be on (a work must have all of them); kept in ?tag=a,b ---
const filterBar = document.querySelector(".grid-filters");
if (filterBar) {
  const cards = [...document.querySelectorAll(".cover-grid .cover-card")];
  const btns = [...filterBar.querySelectorAll("[data-filter]")];
  const empty = document.querySelector(".cover-grid__empty");
  const known = new Set(btns.map((b) => b.dataset.filter));
  const apply = (tags, animate) => {
    tags = tags.filter((t) => known.has(t));
    btns.forEach((b) => b.setAttribute("aria-pressed", String(tags.includes(b.dataset.filter))));
    let shown = 0;
    cards.forEach((c) => {
      const own = c.dataset.tags.split(" ");
      const show = tags.every((t) => own.includes(t));
      const wasHidden = c.hidden;
      c.hidden = !show; shown += show;
      c.classList.remove("is-filtered-in");
      if (show && animate) { void c.offsetWidth; c.classList.add("is-filtered-in"); if (wasHidden) c.classList.add("is-in"); }
    });
    if (empty) empty.hidden = shown > 0;
    const u = new URL(location.href);
    tags.length ? u.searchParams.set("tag", tags.join(",")) : u.searchParams.delete("tag");
    history.replaceState(null, "", u);
  };
  const current = () => btns.filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.dataset.filter);
  filterBar.hidden = false;
  filterBar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]"); if (!b) return;
    const t = b.dataset.filter, on = current();
    apply(on.includes(t) ? on.filter((x) => x !== t) : [...on, t], true);
  });
  empty?.querySelector(".cover-grid__reset").addEventListener("click", () => apply([], true));
  apply((new URLSearchParams(location.search).get("tag") || "").split(",").filter(Boolean), false);
}

// --- pinned pairs: the left item scrolls in as usual, then the row holds still while the right item
//     rises into place 1:1 with the scroll; after that the page scrolls on. Off for reduced motion. ---
const pins = [...document.querySelectorAll(".block--pin-pair")].filter((el) => el.querySelector(".pin-pair__item--late"));
if (pins.length && !reduceMotion) {
  const layout = () => pins.forEach((el) => {
    const h = el.querySelector(".pin-pair__sticky").offsetHeight;
    const top = Math.max(16, (innerHeight - h) / 2);
    el._pin = { top, travel: Math.max(0, innerHeight - top) };
    el.style.setProperty("--pin-top", top + "px");
    el.style.setProperty("--pin-travel", el._pin.travel + "px");
    el.style.setProperty("--pin-hold", Math.round(innerHeight * 0.35) + "px"); // still pinned a bit after the pair lines up
    el.classList.add("is-pinned");
  });
  let raf = 0;
  const update = () => { raf = 0; pins.forEach((el) => {
    const { top, travel } = el._pin;
    const p = travel ? Math.min(1, Math.max(0, (top - el.getBoundingClientRect().top) / travel)) : 1;
    el.style.setProperty("--pin-p", p.toFixed(4));
  }); };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  layout(); update();
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", () => { layout(); update(); });
}

// --- reveal on scroll: elements that enter together stagger (capped), each reveals once ---
// a section reveals as one unit ("in bulk"); loose gallery items reveal one by one
const revealTargets = [...document.querySelectorAll(
  ".cover-card, .page-title, .page-blocks > .block:not(.block--gallery), .gallery__item, .page-end, .resume-link"
)].filter((el) => !(el.classList.contains("gallery__item") && el.closest(".block--section")));
if ("IntersectionObserver" in window) {
  const ro = new IntersectionObserver((entries) => {
    let i = 0;
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.style.setProperty("--i", Math.min(i++, 6));
      e.target.classList.add("is-in");
      ro.unobserve(e.target);
    }
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
  revealTargets.forEach((el) => { el.classList.add("reveal"); ro.observe(el); });
  // failsafe: never leave on-screen content hidden if the observer misses something
  setTimeout(() => revealTargets.forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) el.classList.add("is-in");
  }), 1500);
}

// --- occasional attention grabber: when the visitor is idle on the grid, one cover wobbles ---
const covers = [...document.querySelectorAll(".cover-card")];
if (covers.length && !reduceMotion) {
  let lastInput = performance.now();
  ["pointermove", "scroll", "keydown", "touchstart"].forEach((t) =>
    addEventListener(t, () => (lastInput = performance.now()), { passive: true }));
  let nudges = 0; // at most 3 per page view (WCAG 2.2.2)
  const tick = () => {
    const idle = performance.now() - lastInput > 4500;
    if (idle && !document.hidden) {
      const inView = covers.filter((c) => {
        const r = c.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && !c.matches(":hover");
      });
      const c = inView[Math.floor(Math.random() * inView.length)];
      if (c) {
        nudges++;
        c.classList.add("nudge");
        c.addEventListener("animationend", () => c.classList.remove("nudge"), { once: true });
      }
    }
    if (nudges < 3) setTimeout(tick, 7000 + Math.random() * 5000);
  };
  setTimeout(tick, 6000);
}

// --- opened from disk (file://): YouTube/Vimeo refuse to play without a referrer (YouTube "Error 153"),
//     so swap players for a thumbnail that opens the video in a new tab ---
if (location.protocol === "file:") {
  document.querySelectorAll("iframe[data-watch]").forEach((f) => {
    const a = document.createElement("a");
    a.className = "embed-fallback";
    a.href = f.dataset.watch;
    a.target = "_blank";
    a.rel = "noopener";
    a.innerHTML = `${f.dataset.thumb ? `<img src="${f.dataset.thumb}" alt="">` : ""}<span>&#9654; Watch</span>`;
    f.replaceWith(a);
  });
}
