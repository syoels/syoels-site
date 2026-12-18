// Progressive enhancements for the "Light table" design. Everything works without this file.
const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FRAME = 1000 / 12; // stop-motion unit

// --- header hairline once the page scrolls ---
const onScroll = () => root.classList.toggle("is-scrolled", scrollY > 8);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// --- silent looping videos (converted GIFs): play only while on screen ---
const videos = document.querySelectorAll("video[data-autoplay]");
if (!reduceMotion && "IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
  }, { rootMargin: "200px 0px" });
  videos.forEach((v) => io.observe(v));
} else {
  videos.forEach((v) => (v.controls = true));
}

// --- work index: discipline filters (URL ?kind=...), reflow animated with a View Transition ---
const grid = document.querySelector(".work-grid");
const cards = [...document.querySelectorAll(".work-card")];
const filters = [...document.querySelectorAll(".filter")];
function applyFilter(kind) {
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
}
if (grid && filters.length) {
  const fromUrl = new URLSearchParams(location.search).get("kind");
  if (fromUrl && filters.some((f) => f.dataset.filter === fromUrl)) applyFilter(fromUrl);
  for (const f of filters) {
    f.addEventListener("click", () => {
      const kind = f.dataset.filter;
      const url = new URL(location.href);
      kind === "all" ? url.searchParams.delete("kind") : url.searchParams.set("kind", kind);
      history.replaceState(null, "", url);
      if (document.startViewTransition && !reduceMotion) document.startViewTransition(() => applyFilter(kind));
      else applyFilter(kind);
    });
  }
}

// --- the one authored moment: on the first visit, covers drop onto the table in held 12 fps frames ---
if (root.classList.contains("drop") && cards.length) {
  try { sessionStorage.setItem("dropped", "1"); } catch (e) {}
  const visible = cards.filter((c) => !c.hidden && c.getBoundingClientRect().top < innerHeight);
  const hold = (k) => ({ ...k, easing: "steps(1, end)" }); // hold each drawing, like real stop motion
  visible.forEach((card, i) => {
    const r = (i % 2 ? 1 : -1) * (1.5 + ((i * 37) % 10) / 4); // deterministic "hand-placed" tilt
    const x = ((i * 53) % 9) - 4;
    card.animate([
      hold({ opacity: 0, transform: `translate(${x}px, -26px) rotate(${r}deg)` }),
      hold({ opacity: 1, transform: `translate(${x * 0.5}px, -9px) rotate(${r * 0.55}deg)` }),
      hold({ opacity: 1, transform: `translate(0, 2px) rotate(${r * -0.2}deg)` }),
      hold({ opacity: 1, transform: `translate(0, 0) rotate(${r * 0.08}deg)` }),
      { opacity: 1, transform: "none" },
    ], { duration: FRAME * 4, delay: 120 + Math.min(i, 8) * 70, fill: "backwards" });
  });
  cards.forEach((c) => (c.style.opacity = "1")); // hand control back from the pre-paint hide
  root.classList.remove("drop");
}

// --- occasional attention grabber: when the visitor idles on the grid, one cover gets nudged ---
if (cards.length && !reduceMotion) {
  let lastInput = performance.now();
  ["pointermove", "scroll", "keydown", "touchstart"].forEach((t) =>
    addEventListener(t, () => (lastInput = performance.now()), { passive: true }));
  const tick = () => {
    if (performance.now() - lastInput > 5000 && !document.hidden) {
      const inView = cards.filter((c) => {
        if (c.hidden) return false;
        const r = c.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight && !c.matches(":hover");
      });
      const c = inView[Math.floor(Math.random() * inView.length)];
      if (c) {
        c.classList.add("nudge");
        c.addEventListener("animationend", () => c.classList.remove("nudge"), { once: true });
      }
    }
    setTimeout(tick, 8000 + Math.random() * 6000);
  };
  setTimeout(tick, 7000);
}

// --- lightbox for gallery / media items ---
const box = document.querySelector(".lightbox");
const stage = box?.querySelector(".lightbox__stage");
const count = box?.querySelector(".lightbox__count");
let group = [];
let index = 0;
function render(dir = 0) {
  const link = group[index];
  stage.replaceChildren();
  stage.classList.toggle("from-right", dir > 0);
  stage.classList.toggle("from-left", dir < 0);
  let el;
  if (link.dataset.type === "video") {
    el = document.createElement("video");
    Object.assign(el, { src: link.href, muted: true, loop: true, autoplay: true, playsInline: true, controls: true });
  } else {
    el = document.createElement("img");
    el.src = link.href;
    el.alt = link.querySelector("img")?.alt || "";
  }
  el.className = "media";
  stage.append(el);
  const multi = group.length > 1;
  box.querySelector(".lightbox__prev").hidden = !multi;
  box.querySelector(".lightbox__next").hidden = !multi;
  count.textContent = multi ? `${index + 1} / ${group.length}` : "";
}
function open(link) {
  group = [...document.querySelectorAll(".project-body .lightbox-link")];
  index = Math.max(0, group.indexOf(link));
  render();
  box.classList.add("is-opening");
  box.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => box.classList.remove("is-opening")));
  document.body.style.overflow = "hidden";
  box.querySelector(".lightbox__close").focus();
}
function close() {
  box.hidden = true;
  stage.replaceChildren();
  document.body.style.overflow = "";
  group[index]?.focus();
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
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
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
