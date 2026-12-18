// Progressive enhancements for the "Light table" design. Everything works without this file.
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FRAME = 1000 / 12; // stop-motion unit: one drawing at 12 fps
const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
                set: (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
const motionPaused = () => root.classList.contains("motion-paused");
const quiet = () => reduceMotion || motionPaused();

// --- header hairline once the page scrolls ---
const onScroll = () => root.classList.toggle("is-scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// --- silent looping videos (converted GIFs): play only while on screen, never while motion is paused ---
const videos = [...document.querySelectorAll("video[data-autoplay]")];
const onScreen = new Set();
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target);
      if (e.isIntersecting && !quiet()) e.target.play().catch(() => {});
      else e.target.pause();
    }
  }, { rootMargin: "200px 0px" });
  videos.forEach((v) => io.observe(v));
}
if (reduceMotion) videos.forEach((v) => (v.controls = true));

// --- "Pause animations" (WCAG 2.2.2): stops every loop and the idle nudge; remembered per browser ---
const motionToggle = document.querySelector(".motion-toggle");
if (motionToggle) {
  const sync = () => {
    const paused = motionPaused();
    motionToggle.setAttribute("aria-pressed", String(paused));
    motionToggle.textContent = paused ? "Play animations" : "Pause animations";
  };
  motionToggle.hidden = false;
  sync();
  motionToggle.addEventListener("click", () => {
    const paused = !motionPaused();
    root.classList.toggle("motion-paused", paused);
    store.set("motion", paused ? "paused" : null);
    videos.forEach((v) => (paused || !onScreen.has(v) ? v.pause() : v.play().catch(() => {})));
    sync();
  });
}

const name = (el, n) => el && (el.style.viewTransitionName = n);

// --- work index: discipline filters (URL ?kind=…), reflow animated with a same-page View Transition ---
const grid = document.querySelector(".work-grid");
const cards = [...document.querySelectorAll(".work-card")];
const filters = [...document.querySelectorAll(".filter")];
const outro = document.querySelector(".work-outro");
const status = document.querySelector("[data-filter-status]");
function layoutOutro() {
  if (!outro || !grid) return;
  const cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
  const shown = cards.filter((c) => !c.hidden);
  const lead = shown[0]?.classList.contains("is-lead") && cols > 1 ? 3 : 0;
  const rem = (shown.length + lead) % cols;
  outro.hidden = rem === 0 && cols > 1;
  outro.style.setProperty("--outro-span", rem === 0 ? cols : cols - rem);
}
function applyFilter(kind, announce = false) {
  let first = true;
  for (const c of cards) {
    const show = kind === "all" || c.dataset.kinds.split(" ").includes(kind);
    c.hidden = !show;
    c.classList.toggle("is-lead", show && first);
    if (show) first = false;
  }
  for (const f of filters) {
    const on = f.dataset.filter === kind;
    f.classList.toggle("is-active", on);
    f.setAttribute("aria-pressed", String(on));
  }
  kind === "all" ? delete root.dataset.kind : (root.dataset.kind = kind);
  layoutOutro();
  if (announce && status) {
    const n = cards.filter((c) => !c.hidden).length;
    const label = filters.find((f) => f.dataset.filter === kind)?.querySelector(".filter__label")?.textContent || "";
    status.textContent = kind === "all" ? `Showing all ${n} projects` : `Showing ${n} ${label.toLowerCase()} projects`;
  }
}
function filterTo(kind, announce) {
  if (!document.startViewTransition || quiet()) return applyFilter(kind, announce);
  cards.forEach((c) => name(c, `card-${c.dataset.slug}`));
  name(outro, "work-outro");
  const run = () => applyFilter(kind, announce);
  let vt;
  try { vt = document.startViewTransition({ update: run, types: ["filter"] }); }
  catch (e) { vt = document.startViewTransition(run); }
  vt.finished.finally(() => { cards.forEach((c) => name(c, "")); name(outro, ""); });
}
const kindFromUrl = () => {
  const k = new URLSearchParams(location.search).get("kind");
  return k && filters.some((f) => f.dataset.filter === k) ? k : "all";
};
if (grid) {
  applyFilter(kindFromUrl());
  addEventListener("resize", layoutOutro, { passive: true });
  for (const f of filters) {
    f.addEventListener("click", () => {
      const kind = f.dataset.filter;
      if (f.classList.contains("is-active")) return;
      stopLateDrops();
      const url = new URL(location.href);
      kind === "all" ? url.searchParams.delete("kind") : url.searchParams.set("kind", kind);
      history.pushState({ kind }, "", url);
      if (!quiet()) {
        f.classList.remove("boil-once");
        void f.offsetWidth;
        f.classList.add("boil-once");
      }
      filterTo(kind, true);
    });
  }
  addEventListener("popstate", () => filterTo(kindFromUrl(), true));
}

let stopLateDrops = () => {};

// --- the one authored moment: covers drop onto the table in held 12 fps drawings ---
// first visit only; cards below the fold drop as they first scroll in, up to 6 in total
if (root.classList.contains("drop") && cards.length) {
  try { sessionStorage.setItem("dropped", "1"); } catch (e) {}
  let dropped = 0;
  const hold = (k) => ({ ...k, easing: "steps(1, end)" }); // hold each drawing, like real stop motion
  const drop = (card, slot) => {
    const size = Math.min(1, 300 / card.offsetWidth); // big cards tilt less
    const r = (dropped % 2 ? 1 : -1) * (1.5 + ((dropped * 37) % 10) / 4) * size; // deterministic "hand-placed" tilt
    const x = (((dropped * 53) % 9) - 4) * size;
    card.animate([
      hold({ opacity: 0, transform: `translate(${x}px, -26px) rotate(${r}deg)` }),
      hold({ opacity: 1, transform: `translate(${x * 0.5}px, -9px) rotate(${r * 0.55}deg)` }),
      hold({ opacity: 1, transform: `translate(0, 2px) rotate(${r * -0.2}deg)` }),
      hold({ opacity: 1, transform: `translate(0, 0) rotate(${r * 0.08}deg)` }),
      { opacity: 1, transform: "none" },
    ], { duration: FRAME * 4, delay: FRAME * (1 + slot * 2), fill: "backwards" }); // every change lands on the 12 fps grid
    dropped++;
  };
  const visible = cards.filter((c) => !c.hidden && c.getBoundingClientRect().top < innerHeight);
  visible.slice(0, 6).forEach((c, i) => drop(c, i));
  cards.forEach((c) => (c.style.opacity = "1")); // hand control back from the pre-paint hide
  root.classList.remove("drop");
  if (dropped < 6 && "IntersectionObserver" in window) {
    const later = new IntersectionObserver((entries) => {
      let slot = 0;
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        later.unobserve(e.target);
        if (dropped < 6) drop(e.target, slot++);
      }
      if (dropped >= 6) later.disconnect();
    }, { rootMargin: "0px 0px -10% 0px" });
    cards.filter((c) => !visible.includes(c)).forEach((c) => later.observe(c));
    stopLateDrops = () => later.disconnect(); // a filter reflow must not trigger drops mid-morph
  }
}

// --- occasional attention grabber: when the visitor idles on the grid, a cover gets nudged (max 3 times) ---
if (cards.length && !reduceMotion) {
  let lastInput = performance.now();
  let nudges = 0;
  ["pointermove", "scroll", "keydown", "touchstart"].forEach((t) =>
    addEventListener(t, () => (lastInput = performance.now()), { passive: true }));
  const tick = () => {
    if (performance.now() - lastInput > 5000 && !document.hidden && !motionPaused()) {
      const inView = cards.filter((c) => {
        if (c.hidden) return false;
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
    if (nudges < 3) setTimeout(tick, 8000 + Math.random() * 6000);
  };
  setTimeout(tick, 7000);
}

// --- lightbox for gallery / media items: modal (page behind is inert), focus returns to the opener ---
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
    el = document.createElement("video");
    // silent loops: no native controls (they swallow Esc/arrows for keyboard users); click or Space pauses
    Object.assign(el, { src: link.href, muted: true, loop: true, autoplay: !motionPaused(), playsInline: true, tabIndex: -1 });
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
  count.textContent = multi ? `${index + 1} / ${group.length}` : "";
}
function open(link) {
  opener = link;
  group = [...document.querySelectorAll(".project-body .lightbox-link")];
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
  setTimeout(() => {
    box.hidden = true;
    box.classList.remove("is-closing");
    stage.replaceChildren();
  }, reduceMotion ? 0 : 160);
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
    if (e.key === "Tab") { // keep focus inside the dialog
      const f = [...box.querySelectorAll("button:not([hidden])")];
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  }, true); // capture: native video controls must not swallow Esc / arrows / Tab
  let x0 = null;
  box.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  box.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
    x0 = null;
  });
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
