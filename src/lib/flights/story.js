// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// The story timeline: maps a story position p to a camera view and what to draw.
// p's integer part is the step (0 = intro, 1..N = flights, N+1 = overview), its fraction the
// progress inside that step. Shared by the scrolling page and the GIF/MP4 exporter.
import { geoCentroid, geoDistance } from "./vendor/d3.js";
import { flightLabel } from "./flights.js";
import { labelSide } from "./labels.js";

// Within each flight's step:
//   [0, flyEnd]          camera flies to the departure airport
//   [flyEnd, DRAW_END]   follow-cam: the camera rides with the plane while the arc draws,
//                        zooming out mid-flight on long routes and back in at the destination
//   [DRAW_END, 1]        short hold on the destination
// flyEnd is FLY_TO_END when the camera has to travel to a different airport. When the flight
// leaves from where the last one landed it is 0: the plane sets off at once and the camera
// adjusts its zoom while following it.
export const FLY_TO_END = 0.2;
export const DRAW_END = 0.92;
// The final overview zooms out over this much of its step.
export const OVERVIEW_MOVE_END = 0.55;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeSine = (t) => (1 - Math.cos(Math.PI * t)) / 2; // gentle start/stop, low peak speed

// A flight's label fades in as its plane sets off and stays (at the destination once it lands)
// until the next flight sets off, cross-fading over LABEL_FADE of a step: no gaps, no blinking.
const LABEL_FADE = 0.12;

export function createStory(globe, flights) {
  const N = flights.length;
  const labelText = flights.map(flightLabel);
  const sides = flights.map(labelSide);

  // Unique airports in order of first visit, and how often each is used.
  const airportList = [];
  const seen = new Set();
  const visits = new Map();
  for (const f of flights) for (const ep of [f.from, f.to]) {
    visits.set(ep.code, (visits.get(ep.code) ?? 0) + 1);
    const key = `${ep.code}|${ep.coords}`;
    if (!seen.has(key)) { seen.add(key); airportList.push(ep); }
  }

  // Keyframe views: 0 = intro, 1..N = each flight's departure/arrival, N+1 = overview.
  let keyframes = [];
  // flyEnds[s]: where step s's arc starts drawing (index 0 unused). Set with the keyframes.
  let flyEnds = [];
  const flyEnd = (s) => flyEnds[s] ?? FLY_TO_END;
  function computeKeyframes() {
    const { base } = globe.layout;
    const intro = { center: [flights[0].from.coords[0] - 60, 15], scale: base * 0.55 };
    // Departure/arrival close-ups: tighter for short hops, wider for long-haul.
    // Round flights zoom in close enough for the loop to read clearly.
    const endScale = (f) => f.loop ? globe.fitScale(f.angle, 0.32) : globe.fitScale(Math.min(0.3, Math.max(0.06, f.angle * 0.5)), 0.32);
    // Round flights frame their whole loop the whole time.
    const perFlight = flights.map((f) => ({
      dep: { center: f.loop ? f.loopCenter : f.from.coords, scale: endScale(f) },
      arr: { center: f.loop ? f.loopCenter : f.to.coords, scale: endScale(f) },
    }));
    // Overview: if everything fits in one region, centre on it; otherwise centre on the most-used airport.
    const all = { type: "MultiPoint", coordinates: airportList.map((a) => a.coords) };
    let c = geoCentroid(all);
    let spread = Math.max(...airportList.map((a) => geoDistance(a.coords, c)));
    if (spread > Math.PI / 2.2) {
      const hub = airportList.reduce((a, b) => (visits.get(b.code) > visits.get(a.code) ? b : a));
      c = [hub.coords[0], Math.max(-25, Math.min(25, hub.coords[1]))];
      spread = Math.PI / 2;
    }
    const overview = { center: c, scale: Math.min(globe.fitScale(spread, 0.42), base * 3) };
    keyframes = [intro, ...perFlight, overview];
    // Leaving from where the last flight landed: no separate move, the zoom adjusts in flight.
    flyEnds = [0, FLY_TO_END, ...flights.slice(1).map((f, j) =>
      geoDistance(perFlight[j].arr.center, perFlight[j + 1].dep.center) > 1e-4 ? FLY_TO_END : 0)];
  }
  computeKeyframes();

  /**
   * Camera for position p, plus how far the current flight's arc has drawn. The plane sits at
   * the camera's pan position, so it stays centred while the camera follows it.
   * `spin` (degrees) turns the intro globe.
   */
  function camera(p, spin = 0) {
    const s = Math.floor(p);
    const t = p - s;
    const intro = { ...keyframes[0], center: [keyframes[0].center[0] + spin, keyframes[0].center[1]] };
    if (s <= 0) return { view: intro, frac: 0 };
    const prevEnd = s === 1 ? intro : keyframes[s - 1].arr;
    if (s >= N + 1) {
      return { view: globe.interpolateView(prevEnd, keyframes[N + 1], easeSine(clamp01(t / OVERVIEW_MOVE_END))), frac: 1 };
    }
    const { dep, arr } = keyframes[s];
    const fe = flyEnd(s);
    if (t < fe) return { view: globe.interpolateView(prevEnd, dep, easeSine(t / fe)), frac: 0 };
    const u = easeSine(clamp01((t - fe) / (DRAW_END - fe)));
    // With no fly-to move (same airport), start from the previous landing's zoom.
    const view = globe.interpolateView(fe > 0 ? dep : prevEnd, arr, u);
    return { view, frac: view.pan };
  }

  /**
   * For reduced motion: the same story as a series of still pictures, one per flight with its whole
   * route drawn, between the opening globe and the overview. Nothing flies; the picture changes when
   * the next flight would set off.
   */
  function still(p) {
    let s = Math.min(N + 1, Math.floor(p));
    if (s >= 1 && s <= N && p < s + flyEnd(s)) s--; // still on the way to the departure airport
    if (s <= 0) return { view: camera(0).view, state: frameState(0, 0) };
    if (s > N) return { view: camera(N + 1.99).view, state: frameState(N + 1.99, 1) };
    const fe = flyEnd(s);
    // The follow-cam's halfway point, where long routes are zoomed out the furthest; pulled back a little
    // and moved towards the destination, to leave room for the flight's label there.
    const at = (share) => camera(s + fe + (DRAW_END - fe) * share).view;
    const mid = at(0.5);
    return { view: { ...mid, center: at(0.6).center, scale: mid.scale * 0.8 }, state: frameState(s + 0.95, 1) };
  }

  /** Arcs, airports and running totals at position p (currentFrac comes from camera()). */
  function frameState(p, currentFrac) {
    const arcs = [];
    const visited = new Map();
    let km = 0, done = 0, current = null;
    const outroBoost = clamp01(p - (N + 1));
    flights.forEach((f, j) => {
      const step = j + 1;
      if (p < step + flyEnd(step)) return;
      const frac = p >= step + 1 ? 1 : currentFrac;
      const glow = p < step + 1 ? 1 : 1 - clamp01((p - step - 1) / 0.35);
      const alpha = Math.max(0.28 + 0.32 * outroBoost, glow);
      arcs.push({ flight: f, frac, alpha, glow });
      km += f.km * frac;
      if (frac >= 1) done++;
      visited.set(f.from.code, f.from);
      if (frac >= 1) visited.set(f.to.code, f.to);
    });
    const s = Math.floor(p);
    if (s >= 1 && s <= N) current = flights[s - 1];
    // Airport code labels only for the current departure: the flight label already names both ends.
    const codeLabels = current ? new Set([current.from.code]) : new Set();
    if (current) { visited.set(current.from.code, current.from); visited.set(current.to.code, current.to); }
    // ...placed on the opposite side to the flight label, which starts at the same marker.
    const codeLeft = current ? sides[flights.indexOf(current)] === "right" : false;
    const airports = [...visited.values()].map((a) => ({ ...a, showLabel: codeLabels.has(a.code), labelLeft: codeLeft }));

    const labels = [];
    flights.forEach((f, j) => {
      const start = j + 1 + flyEnd(j + 1) - LABEL_FADE / 2;                        // plane sets off
      const end = j === N - 1 ? N + 1 + 0.05 : j + 2 + flyEnd(j + 2) - LABEL_FADE / 2; // next one sets off / overview
      const alpha = clamp01((p - start) / LABEL_FADE) * (1 - clamp01((p - end) / LABEL_FADE));
      if (alpha > 0) labels.push({ flight: f, text: labelText[j], side: sides[j], alpha });
    });
    return { arcs, airports, labels, km, done, current };
  }

  // Where the first departure airport appears: the running totals show from here on.
  const firstAirportAt = 1 + flyEnd(1);

  return { N, camera, frameState, still, computeKeyframes, flyEnd, firstAirportAt };
}
