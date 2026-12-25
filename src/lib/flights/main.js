// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Scroll-driven story: maps scroll position to a camera, arcs, flight labels and the intro/overview cards.
import * as topojson from "./vendor/topojson.js";
import { createGlobe } from "./globe.js";
import { loadAirports, resolveFlights, summarize, normalizeJourney, displayOptions, fmtKm, yearSpan, flightLabel, count } from "./flights.js";
import { decodeJourney, journeyInUrl } from "./share.js";
import { setupEditor } from "./editor.js";
import { setupExport } from "./export-panel.js";
import { createStory } from "./story.js";
import { createSpin, reducedMotion } from "./motion.js";
import { at } from "../site/at.ts";
import { globeTheme, onThemeChange, setupStyle } from "./style.js";

const DATA = {
  flights: at("/data/flights/flights.json"),
  airports: at("/data/flights/airports.json"),                              // all of them
  exampleAirports: at("/tools/travel/flight-globe/example-airports.json"), // just the example journey's
  world110: at("/data/flights/countries-110m.json"),
  world50: at("/data/flights/countries-50m.json"),
};

// Story timing (fly-to, follow-cam, hold) lives in story.js.
// How quickly the displayed position catches up with the scroll position (per 16 ms frame).
// Lower = snappier, higher = more glide.
const SCROLL_LAG = 0.9;

const $ = (id) => document.getElementById(id);
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ramp = (a, b, v) => ease(clamp01((v - a) / (b - a)));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json();
}

function toWorld(topo, key) {
  return {
    land: topojson.merge(topo, topo.objects[key].geometries),
    borders: topojson.mesh(topo, topo.objects[key], (a, b) => a !== b),
  };
}

// ---------- story sections ----------
// Each flight gets an empty scroll section: its details are drawn next to the marker on the globe.
// A visually hidden line per flight keeps the story readable for screen readers.

function buildStory(flights, title, show) {
  const s = summarize(flights);
  const span = yearSpan(flights);
  const heading = title || (span ? `Flights ${span}` : "Flights");
  const sub = show.summary ? `${count(s.count, "flight")}, ${count(s.airports, "airport")}, ${fmtKm(s.km)} km. ` : "";
  const steps = [
    // The first step stays (the globe zooms in there); only its card is optional.
    show.intro
      ? `<div class="card hero">
       <h1>${esc(heading)}</h1>
       <p>${esc(sub)}Scroll to fly along.</p>
       <div class="hint">Scroll ↓</div>
     </div>`
      : "",
    ...flights.map((f) => {
      const l = flightLabel(f);
      return `<p class="sr-only">${esc(`${l.places || l.route}. ${l.meta}. ${l.note}`)}</p>`;
    }),
    // The last step is the overview of all routes; the totals card only if the summary is on.
    show.summary
      ? `<div class="card outro">
       <div class="stats">
         <div>Flights<b>${s.count}</b></div>
         <div>Airports<b>${s.airports}</b></div>
         <div>Distance<b>${fmtKm(s.km)} km</b></div>
         <div>Around the Earth<b>${(s.km / 40075).toFixed(1)}×</b></div>
       </div>
     </div>`
      : "",
  ];
  $("story").innerHTML = steps.map((html) => `<section class="step">${html}</section>`).join("");
  // Cards (intro and overview) with the story step each belongs to.
  return [...document.querySelectorAll("#story .step")]
    .map((section, step) => ({ el: section.querySelector(".card"), step }))
    .filter((c) => c.el);
}

/** A message in the middle of the page, with a way out. */
function showProblem(text, action, onClick) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "ed-small";
  b.textContent = action;
  b.addEventListener("click", onClick);
  $("status").replaceChildren(text, b);
}

// ---------- main ----------

async function init() {
  setupStyle();
  // A share link carries the whole journey in the URL fragment; otherwise use data/flights.json.
  const shared = journeyInUrl();
  window.addEventListener("hashchange", () => { if (journeyInUrl() !== shared) location.reload(); });

  // The full airport list is only needed for shared journeys and the edit panel, which asks for it when opened.
  // It is added to the same object, so everything that uses `airports` sees it.
  const airports = {};
  let full = null;
  const loadAllAirports = () => (full ??= getJson(DATA.airports)
    .then((d) => { Object.assign(airports, loadAirports(d)); })
    .catch((err) => { full = null; throw err; }));

  let journey, world110;
  try {
    const journeyP = shared
      ? decodeJourney(shared).catch(() => { throw new Error("This share link is damaged or incomplete. Was it cut off when it was copied?"); })
      : getJson(DATA.flights).then(normalizeJourney);
    const airportsP = shared ? loadAllAirports()
      : getJson(DATA.exampleAirports).then((d) => { Object.assign(airports, loadAirports(d)); });
    [journey, , world110] = await Promise.all([journeyP, airportsP, getJson(DATA.world110)]);
  } catch (err) {
    console.error("flight globe:", err);
    if (location.protocol === "file:") $("status").textContent = "Open this page through a local web server (see README), not as a file.";
    else if (err.message.startsWith("This share link")) showProblem(err.message, "Open the example journey", () => { location.href = location.pathname; });
    else showProblem("The map data couldn't be loaded. Check your connection and try again.", "Try again", () => location.reload());
    setupEditor({ title: "", flights: [] }, airports, loadAllAirports);
    return;
  }
  const coarseWorld = toWorld(world110, "countries");
  const detailedWorld = getJson(DATA.world50).then((w) => toWorld(w, "countries"));
  // Display options: the journey's "show" settings, overridden by the address, e.g. ?intro=off&summary=off&counter=off
  // (share links only carry the flights, so that's how a shared journey is shown without them).
  const params = new URLSearchParams(location.search);
  const flag = (name) => (params.has(name) ? !/^(off|false|0|no)$/i.test(params.get(name)) : undefined);
  const show = displayOptions(journey.show, { intro: flag("intro"), summary: flag("summary"), counter: flag("counter") });
  setupEditor(journey, airports, loadAllAirports);
  setupExport(journey, { airports, show, worlds: { coarse: coarseWorld, detailed: detailedWorld } });
  if (journey.title && shared) document.title = `${journey.title} · Flight by flight · trailingzero`;

  const { flights, problems } = resolveFlights(journey.flights, airports);
  if (problems.length) {
    $("problems").hidden = false;
    $("problems").innerHTML = `Skipped ${problems.length} flight(s):<ul>${problems.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
  }
  if (!flights.length) { $("status").textContent = "No flights to show."; return; }
  $("status").remove();
  const hud = $("hud");
  hud.hidden = !show.counter;

  const N = flights.length;
  const cards = buildStory(flights, journey.title, show);
  const globe = createGlobe($("globe"));

  // Theme: the site's header switch (or the system setting) sets data-theme on <html>, and the edit panel
  // the style; follow both.
  const applyTheme = () => {
    globe.setTheme(globeTheme());
    dirty = true;
  };
  onThemeChange(applyTheme);
  document.fonts?.ready.then(() => { dirty = true; }); // labels drawn before the site's typeface had loaded
  globe.setWorld(coarseWorld);
  detailedWorld.then((w) => { globe.setDetailedWorld(w); dirty = true; }).catch(() => {});

  const story = createStory(globe, flights);

  // Scroll → story position p. Integer part = step, fraction = progress inside it.
  // Step 0 is the intro, steps 1..N the flights, N+1 the overview.
  const sections = [...document.querySelectorAll("#story .step")];
  function targetProgress() {
    const H = sections[0].offsetHeight;
    const vh = window.innerHeight;
    // A card is centred in the viewport when p = step + 0.6, i.e. mid-way through its arc.
    const p = (window.scrollY + vh / 2 - H / 2) / H + 0.6;
    return Math.max(0, Math.min(N + 1.999, p));
  }

  // Render loop: ease the displayed position toward the scroll target.
  let p = targetProgress();
  let spin = 0; // degrees the intro globe has turned
  const turning = createSpin();
  reducedMotion.addEventListener("change", () => { dirty = true; });
  let dirty = true;
  applyTheme();
  let lastHud = "";
  let introStart = performance.now(); // the zoom-in replays after "Jump to top"
  let lastT = introStart;

  // "Jump to top" restarts the story: jump straight to the intro (no gliding back through every
  // flight) and replay the zoom-in. The button shows once the intro has been scrolled past.
  const toTop = $("to-top");
  toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    p = targetProgress();
    introStart = performance.now();
    turning.restart();
    dirty = true;
  });

  function tick(now) {
    const elapsed = now - lastT, dt = Math.min(64, elapsed);
    lastT = now;
    const target = targetProgress();
    const diff = target - p;
    if (reducedMotion.matches) { if (diff) { p = target; dirty = true; } }
    else if (Math.abs(diff) > 1e-4) { p += diff * (1 - Math.pow(SCROLL_LAG, dt / 16)); dirty = true; } else p = target;

    // The intro globe turns for a few seconds and comes to rest; sooner if the visitor starts scrolling.
    const turn = turning.step(elapsed, 1 - ramp(0.5, 0.95, p));
    if (turn) { spin += turn; dirty = true; }

    // Zoom in from far away when the page first loads.
    const intro = reducedMotion.matches ? 1 : ease(clamp01((now - introStart) / 1600));
    if (intro < 1) dirty = true;

    if (dirty) {
      dirty = false;
      let view, st;
      if (reducedMotion.matches) ({ view, state: st } = story.still(p));
      else {
        const cam = story.camera(p, spin);
        view = cam.view;
        if (Math.floor(p) <= 0) view.scale *= 0.25 + 0.75 * intro;
        st = story.frameState(p, cam.frac);
      }
      globe.draw(view, st.arcs, st.airports, st.labels, 60);

      const hudText = `${fmtKm(st.km)}|${st.done}`;
      if (hudText !== lastHud) {
        lastHud = hudText;
        $("hud-km").textContent = fmtKm(st.km);
        $("hud-count").textContent = `${st.done} of ${count(N, "flight")}`;
      }
      cards.forEach((c) => c.el.classList.toggle("active", Math.abs(p - (c.step + 0.6)) < 0.55));
      toTop.classList.toggle("is-hidden", p < 1);
      // Totals appear with the first departure airport, not on the intro.
      hud.classList.toggle("is-waiting", p < story.firstAirportAt - 0.03);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  window.addEventListener("resize", () => { globe.resize(); story.computeKeyframes(); dirty = true; });
}

init();
