// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Scrollytelling for a post: a globe pinned beside (or above) the text, flown by the post's scrolling.
//
//   <section class="scrolly">
//     <canvas class="scrolly-globe"></canvas>
//     <div class="scrolly-text">
//       <div class="scrolly-step" data-flight="1">…text, images…</div>
//       <div class="scrolly-step" data-flight="9" data-to="16">…</div>   ← flights 9 to 16 in turn
//       <div class="scrolly-step" data-flight="end">…</div>              ← beside the overview of all routes
//     </div>
//   </section>
//
//   setupScrolly(section, { journey, airports, worlds })
//
// Each step plays its flights while it passes the reading line (the middle of the visible text).
// Flights without a step of their own play in the gap before the next step, which is made taller
// to give them room. The globe shows the whole Earth before the first flight (steps with
// data-flight="start" sit beside it) and the overview of all routes after the last one
// (data-flight="end").
import { createGlobe } from "./globe.js";
import { createStory } from "./story.js";
import { resolveFlights } from "./flights.js";
import { createSpin, reducedMotion } from "./motion.js";

const SCROLL_LAG = 0.88;      // how quickly the globe catches up with the scroll (per 16 ms frame)
const VH_PER_FLIGHT = 0.3;    // minimum scroll per flight, as a share of the window height
const GAP_PER_FLIGHT = 0.35;  // room for each flight that has no step of its own
const LEAD_IN = 0.9;          // scroll before the first step, for zooming in from the whole Earth
const OUTRO = 1.1;            // scroll for the final zoom out to the overview, after the last landing

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// The globe is pinned above the text on phones and small tablets, but beside it on phones held sideways, where
// there's no height to spare. The same condition is in kangaroo-post.css.
const mobile = () => window.innerWidth < 640 || (window.innerWidth < 800 && window.innerHeight > 500);
/** The share of the canvas's width the globe is centred in, beside the text (null: all of it). */
export const globeColumn = () => (mobile() ? null : { x0: 0, x1: window.innerWidth < 800 ? 0.42 : 0.55 });

// themes: which globe theme to use for the page's light and dark mode, e.g.
// { light: "vintage", dark: "vintage-dark" } for the 1940s look (see THEMES in globe.js).
// focus: the share of the canvas's width the globe is centred in, when the text overlaps the rest of it,
// e.g. { x0: 0, x1: 0.55 }, or a function returning that (or null for the whole width) for the current layout.
export function setupScrolly(section, { journey, airports, worlds, themes = { light: "light", dark: "dark" }, focus = null }) {
  const canvas = section.querySelector(".scrolly-globe");
  const steps = [...section.querySelectorAll(".scrolly-step")];
  const { flights, problems } = resolveFlights(journey.flights, airports);
  if (problems.length) console.warn("scrolly: skipped", problems);
  const N = flights.length;

  const globe = createGlobe(canvas, { fitElement: true, focus });
  globe.setWorld(worlds.coarse);
  worlds.detailed?.then((w) => { globe.setDetailedWorld(w); dirty = true; }).catch(() => {});
  const story = createStory(globe, flights);

  // Which flights each step plays; "start" and "end" steps play none.
  const starts = steps.filter((el) => el.dataset.flight === "start");
  const ends = steps.filter((el) => el.dataset.flight === "end");
  const ranges = steps.filter((el) => !starts.includes(el) && !ends.includes(el)).map((el) => {
    const from = clamp(+el.dataset.flight || 1, 1, N);
    return { el, from, to: clamp(+(el.dataset.to || from), from, N) };
  });

  // Give each step enough height for its flights, and each gap room for the flights it skips.
  function sizeSteps() {
    const vh = window.innerHeight;
    let prevTo = 0;
    for (const r of ranges) {
      r.el.style.minHeight = `${(r.to - r.from + 1) * VH_PER_FLIGHT * vh}px`;
      const skipped = r.from - prevTo - 1;
      // Room for the zoom to the first departure; with start steps it already happens beside them.
      const lead = prevTo === 0 ? (starts.length ? LEAD_IN / 3 : LEAD_IN) : 0;
      r.el.style.marginTop = skipped > 0 || lead ? `${(skipped * GAP_PER_FLIGHT + lead) * vh}px` : "";
      prevTo = r.to;
    }
    // The zoom out starts as the last flight lands and runs on beside the first end step, which
    // arrives part of the way through it and is tall enough to stay in view until it has finished.
    if (ends.length) {
      ends[0].style.marginTop = `${OUTRO * 0.4 * vh}px`;
      ends[0].style.minHeight = `${OUTRO * 0.7 * vh}px`;
    }
  }

  // Scroll position (of the reading line, in page coordinates) → story position p.
  // Anchors: section start → whole Earth; each step's top → its first flight sets off (the camera
  // has already flown to the departure airport in the space above it),
  // its bottom → its last flight has landed; section end → the overview.
  let anchors = [];
  function measure() {
    const top = (el) => el.getBoundingClientRect().top + window.scrollY;
    const sTop = top(section), sBottom = sTop + section.offsetHeight;
    anchors = [[sTop, 0.3]];
    // The zoom from the whole Earth to the first departure (p 1 → 1 + flyEnd) runs from a third of the
    // way through the start steps (or the lead-in, without them) to the first flight's step.
    const zoomRegionTop = starts.length ? top(starts[0]) : sTop;
    if (ranges.length) anchors.push([zoomRegionTop + (top(ranges[0].el) - zoomRegionTop) * (starts.length ? 0.35 : 0.25), 1]);
    for (const r of ranges) {
      const t = top(r.el);
      anchors.push([t, r.from + story.flyEnd(r.from) + 0.02], [t + r.el.offsetHeight, r.to + 0.97]);
    }
    // The overview: zoomed out OUTRO window heights after the last landing (end steps sit within that).
    const lastLanding = ranges.length ? top(ranges.at(-1).el) + ranges.at(-1).el.offsetHeight : sTop;
    const outroEnd = ends.length ? top(ends[0]) + OUTRO * 0.6 * window.innerHeight : sBottom - window.innerHeight * 0.6;
    anchors.push([Math.max(outroEnd, lastLanding + OUTRO * window.innerHeight * 0.5), N + 1.6]);
    anchors.sort((a, b) => a[0] - b[0]);
  }
  // The reading line: the middle of the screen, or of the text area under the globe on phones
  // (whatever height the page gives the pinned globe there, and wherever it is pinned, e.g. below a sticky header).
  const pinnedAt = () => parseFloat(getComputedStyle(canvas).top) || 0;
  const readingLine = () => window.scrollY
    + (mobile() ? (pinnedAt() + canvas.offsetHeight + window.innerHeight) / 2 : window.innerHeight * 0.5);
  function targetP() {
    const y = readingLine();
    if (y <= anchors[0][0]) return 0;
    for (let i = 1; i < anchors.length; i++) {
      const [y0, p0] = anchors[i - 1], [y1, p1] = anchors[i];
      if (y <= y1) return p0 + (p1 - p0) * ((y - y0) / Math.max(1, y1 - y0));
    }
    return anchors[anchors.length - 1][1];
  }

  // The post's text tells the story, so the globe's labels can be shorter.
  const trim = (l) => ({ ...l, text: { route: l.text.route, meta: l.text.meta, places: "", note: "" } });

  let theme = null;
  function applyTheme() {
    const t = document.documentElement.dataset.theme === "light" ? "light" : "dark";
    if (t !== theme) { theme = t; globe.setTheme(themes[t] ?? t); dirty = true; }
  }

  sizeSteps();
  measure();
  let p = targetP();
  let spin = 0, dirty = true, lastT = performance.now();
  // The opening globe turns for a few seconds, counted from when it is on screen.
  const turning = createSpin();
  let onScreen = false;
  new IntersectionObserver((es) => { onScreen = es.at(-1).isIntersecting; }, { threshold: 0.25 }).observe(canvas);
  reducedMotion.addEventListener("change", () => { dirty = true; });
  function tick(now) {
    const elapsed = now - lastT, dt = Math.min(64, elapsed);
    lastT = now;
    applyTheme();
    const target = targetP();
    const diff = target - p;
    if (reducedMotion.matches) { if (diff) { p = target; dirty = true; } }
    else if (Math.abs(diff) > 1e-4) { p += diff * (1 - Math.pow(SCROLL_LAG, dt / 16)); dirty = true; } else p = target;
    // A slow turn while the whole Earth is showing; it comes to rest by itself.
    const turn = onScreen ? turning.step(elapsed, clamp(1 - p, 0, 1)) : 0;
    if (turn) { spin += turn; dirty = true; }
    if (dirty) {
      dirty = false;
      let view, st;
      if (reducedMotion.matches) ({ view, state: st } = story.still(p));
      else {
        const cam = story.camera(p, spin);
        view = cam.view;
        st = story.frameState(p, cam.frac);
      }
      globe.draw(view, st.arcs, st.airports, st.labels.map(trim), 8);
      ranges.forEach((r) => r.el.classList.toggle("is-active", p >= r.from && p < r.to + 1));
      // Start steps stay lit while the camera zooms in beside them.
      starts.forEach((el) => el.classList.toggle("is-active", p < 1 + story.flyEnd(1)));
      ends.forEach((el) => el.classList.toggle("is-active", p >= N + 1));
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // Images load late and change the text's height, so measure again when anything resizes.
  const remeasure = () => { measure(); dirty = true; };
  new ResizeObserver(remeasure).observe(section);
  // On phones the window also "resizes" when the address bar slides away while scrolling. The steps keep their
  // heights then, or the text would jump under the reader's finger.
  let sizedFor = window.innerWidth;
  window.addEventListener("resize", () => {
    globe.resize(); story.computeKeyframes();
    if (window.innerWidth !== sizedFor || !matchMedia("(pointer: coarse)").matches) { sizedFor = window.innerWidth; sizeSteps(); }
    remeasure();
  });
  return { get p() { return p; } };
}
