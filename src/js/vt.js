// Cross-page View Transition wiring. Loaded render-blocking in <head> (tiny) because "pagereveal"
// must be listened for before the first paint. Exactly one cover carries the name "project-cover":
// the clicked card's (or next-project's) cover on the old page, the hero on the project page.
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var get = function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  var set = function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} };
  var name = function (el, n) { if (el) el.style.viewTransitionName = n; };
  var cameFromGrid = get("navFrom") === "grid";

  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest(".work-card__link, .next-project__link");
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var holder = link.closest("[data-slug]") || link;
    set("lastProject", holder.dataset.slug || link.dataset.slug);
    name(document.querySelector(".project-hero__frame"), "none");
    name(link.querySelector(".work-card__frame, .next-project__frame"), "project-cover");
  });

  addEventListener("pageswap", function () {
    set("navFrom", document.querySelector(".work-grid") ? "grid" : "page");
  });

  addEventListener("pagereveal", function (e) {
    if (!e.viewTransition) return;
    // back on the grid: the project we came from morphs back into its card
    var last = get("lastProject");
    var card = last && document.querySelector('.work-card[data-slug="' + last + '"]:not([hidden]) .work-card__frame');
    if (card) {
      name(card, "project-cover");
      e.viewTransition.finished.finally(function () { name(card, ""); });
    }
    // juice: arriving from the grid, the cover "lands" on the project page in two held 12 fps frames
    var hero = document.querySelector(".project-hero__frame");
    var paused = document.documentElement.classList.contains("motion-paused");
    if (hero && cameFromGrid && !reduce && !paused) {
      e.viewTransition.finished.then(function () {
        hero.animate([
          { transform: "translateY(-3px) rotate(.5deg)", easing: "steps(1, end)" },
          { transform: "rotate(-.2deg)", easing: "steps(1, end)" },
          { transform: "none" }
        ], { duration: 2000 / 12 });
      });
    }
  });
})();
