// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Turns the raw flights.json entries into resolved, sorted flight objects.
// Framework-agnostic so it can move into the SvelteKit site unchanged.
import { geoDistance, geoInterpolate } from "./vendor/d3.js";

export const EARTH_RADIUS_KM = 6371;
export const NOTE_MAX = 120; // characters per flight note
export const TITLE_MAX = 80;

/**
 * A journey is either a plain list of flights or an object with a title:
 *   [ {flight}, … ]   or   { "title": "Sam's travels", "flights": [ {flight}, … ], "show": {…} }
 * "show" turns parts of the display off: { "intro": false } hides the opening title card,
 * { "summary": false } the totals (intro line and closing card), { "counter": false } the running
 * km / flight count. All are on by default.
 */
export function normalizeJourney(data) {
  if (Array.isArray(data)) return { title: "", flights: data };
  if (data && typeof data === "object") {
    const title = typeof data.title === "string" ? data.title.trim() : "";
    const journey = { title, flights: Array.isArray(data.flights) ? data.flights : [] };
    if (data.show && typeof data.show === "object") journey.show = data.show;
    return journey;
  }
  return { title: "", flights: [] };
}

/** What to display: the journey's "show" settings, then `overrides` (e.g. from the page address) on top. */
export function displayOptions(show = {}, overrides = {}) {
  const pick = (key) => (overrides[key] ?? show[key]) !== false;
  return { intro: pick("intro"), summary: pick("summary"), counter: pick("counter") };
}

/**
 * data/airports.json stores  "IATA": [name, city, country, lat, lon, ICAO, size]  per airport (compact);
 * an entry may also be an object {name, city, country, lat, lon}. Returns objects keyed by IATA code.
 */
export function loadAirports(data) {
  const out = {};
  for (const [code, v] of Object.entries(data ?? {})) {
    out[code] = Array.isArray(v)
      ? { name: v[0], city: v[1], country: v[2], lat: v[3], lon: v[4], icao: v[5] || "", size: v[6] ?? 9 }
      : v;
  }
  return out;
}

export const fmtKm = (km) => Math.round(km).toLocaleString();

/** "1 flight", "3 flights", "1 country", "2 countries". */
export const count = (n, one, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

export function fmtDate(d) {
  if (!d) return "";
  const date = new Date(`${d}T00:00:00`);
  return isNaN(date) ? String(d) : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/** "2023–2024", "2024" or "" from the flights' dates. */
export function yearSpan(flights) {
  const years = flights.map((f) => (f.date ? String(f.date).slice(0, 4) : "")).filter(Boolean).sort();
  if (!years.length) return "";
  return years[0] === years[years.length - 1] ? years[0] : `${years[0]}–${years[years.length - 1]}`;
}

/** Text shown next to the flight marker: codes, full airport names, details, note. */
export function flightLabel(f) {
  return {
    route: `${f.from.label} → ${f.to.label}`,
    // Full names, unless the route line already says it all (stops given by name, without codes).
    places: f.from.hasCode || f.to.hasCode || f.from.name !== f.from.label || f.to.name !== f.to.label
      ? `${f.from.name || f.from.label} → ${f.to.name || f.to.label}`
      : "",
    meta: [fmtDate(f.date), f.flight, f.km > 0 && `${fmtKm(f.km)} km`].filter(Boolean).join(", "),
    note: f.note ?? "",
  };
}

// Characters as people see them: "✈️" or a flag emoji counts once, although it is several code points.
const segmenter = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
const chars = (s) => (segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : [...s]);
export const charCount = (s) => chars(s).length;

// Notes from flights.json or a hand-edited link may be over the limit: cut them rather than fail.
function cleanNote(note) {
  if (note == null || note === "") return undefined;
  const s = String(note).trim();
  const c = chars(s);
  return c.length > NOTE_MAX ? c.slice(0, NOTE_MAX - 1).join("").trimEnd() + "…" : s;
}

/**
 * An endpoint is either an IATA code ("LHR") or an object:
 *   { "code": "LDH", "name": "Lord Howe Island", "lat": -31.54, "lon": 159.08 }
 * The code is optional when name and coordinates are given: the globe then shows the place name.
 * Explicit lat/lon always win over the airport database.
 */
// "Athens, Phaleron Bay" → "Athens", "Darwin (Parap)" → "Darwin": short enough for the globe.
const shortName = (name) => name.split(/ \(|, /)[0];

export function resolveEndpoint(ep, airports) {
  if (ep == null) return null;
  if (typeof ep === "string") ep = { code: ep };
  const code = ep.code ? String(ep.code).trim().toUpperCase() : null;
  const db = code ? airports[code] : null;
  const lat = ep.lat ?? db?.lat;
  const lon = ep.lon ?? db?.lon;
  if (lat == null || lon == null || isNaN(+lat) || isNaN(+lon)) return null;
  const name = ep.name ?? db?.name ?? code ?? "Unknown";
  return {
    // Without a code, a stop is known by its name and position (two places can share a name).
    code: code ?? `~${name}|${(+lat).toFixed(3)},${(+lon).toFixed(3)}`,
    hasCode: !!code,
    label: code ?? shortName(name), // shown on the globe and in the label's first line
    name,
    city: ep.city ?? db?.city ?? "",
    country: ep.country ?? db?.country ?? "",
    coords: [+lon, +lat],
  };
}

/**
 * A loop for a round flight from `at`: a circle north-west of the airport that starts and ends
 * there, so the flight label (to the right of the plane) stays clear of it. Its size follows
 * the distance flown, within limits that keep it visible but local: it's a sketch, not the route.
 */
function roundTrip([lon0, lat0], km) {
  const deg = Math.PI / 180;
  const r = Math.max(0.5, Math.min(2.5, km / (2 * Math.PI) / 111.2)); // radius in degrees
  const cosLat = Math.max(0.2, Math.cos(lat0 * deg));
  const center = [lon0 - (r * Math.SQRT1_2) / cosLat, lat0 + r * Math.SQRT1_2];
  // The airport is south-east of the centre (bearing 135°); go round anticlockwise back to it.
  const interp = (t) => {
    const b = (135 - 360 * t) * deg;
    return [center[0] + (r * Math.sin(b)) / cosLat, center[1] + r * Math.cos(b)];
  };
  return { center, angle: 2 * r * deg, interp };
}

const label = (ep) => (typeof ep === "string" ? ep : ep?.code ?? ep?.name ?? "?");

export function resolveFlights(raw, baseAirports) {
  // An airport defined inline with coordinates once can be used by its bare code anywhere else.
  const airports = { ...baseAirports };
  for (const f of raw) for (const ep of [f.from, f.to]) {
    if (ep && typeof ep === "object" && ep.code && ep.lat != null && ep.lon != null) {
      airports[String(ep.code).trim().toUpperCase()] = ep;
    }
  }
  const flights = [];
  const problems = [];
  raw.forEach((f, index) => {
    const from = resolveEndpoint(f.from, airports);
    const to = resolveEndpoint(f.to, airports);
    if (!from || !to) {
      const missing = [!from && label(f.from), !to && label(f.to)].filter(Boolean).join(", ");
      problems.push(`Entry ${index + 1} (${label(f.from)} → ${label(f.to)}): no coordinates for ${missing}. Add "lat" and "lon".`);
      return;
    }
    const angle = geoDistance(from.coords, to.coords);
    // "km" overrides the straight-line distance, e.g. for detours or sightseeing flights.
    const km = typeof f.km === "number" ? f.km : angle * EARTH_RADIUS_KM;
    // Departing and landing at the same airport: draw a loop out and back instead of a line.
    const loop = angle < 1e-6 ? roundTrip(from.coords, km) : null;
    flights.push({
      ...f,
      note: cleanNote(f.note),
      from,
      to,
      angle: loop ? loop.angle : angle,
      km,
      loop: !!loop,
      loopCenter: loop?.center,
      interp: loop ? loop.interp : geoInterpolate(from.coords, to.coords),
      sortKey: String(f.date ?? ""), // same-day flights keep the order they were listed in
      index,
    });
  });
  flights.sort((a, b) => a.sortKey.localeCompare(b.sortKey) || a.index - b.index);
  return { flights, problems };
}

export function summarize(flights) {
  const airports = new Set();
  let km = 0;
  for (const f of flights) {
    km += f.km;
    for (const ep of [f.from, f.to]) airports.add(ep.code);
  }
  return { count: flights.length, km, airports: airports.size };
}
