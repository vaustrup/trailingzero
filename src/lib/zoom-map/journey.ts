// A flight over the zoom map from place to place, over time rather than by scrolling: for the tool
// /tools/travel/zoom-map/, which plays it and saves it as a video or GIF.
import './journey.css';
import { at } from '#lib/site/at.ts';
import { bitrateMB, encode, MP4_FPS } from '#lib/video/encode.js';
import { loadLogo, type Mark } from '#lib/video/logo.ts';
import { fly, glide } from './camera.js';
import { createMap, kmWide, lonLat, mx, my } from './map.js';

export type Place = { name: string; /** Of its card in the scroll story, instead of the name. */ heading?: string; note: string; at: [number, number]; km: number };
export type View = { x: number; y: number; w: number };
export type Journey = { title: string; /** Below the title, on the scroll story's opening. */ intro: string; places: Place[]; colours: Record<string, string>; world: boolean; pace: Pace };

export const data = [at('/data/borders/world.json'), at('/data/borders/world-detailed.json')];
/** Countries that are only in the detailed borders, so that they can be listed before those are loaded. */
export const small = 'AD AG AI AQ AS AW AX BB BH BL BM CK CV CW DM FM FO GD GG GI GP GU HK HM IM IO JE KI KM KN KY LC LI MC MF MH MO MP MQ MS MT MV NF NR NU PF PM PN PW SC SG SH SM ST SX TC TO TV UM VA VC VG VI WF YT'.split(' ');
export const credit = '© OpenStreetMap contributors, Natural Earth';
export const closest = 5, widest = 20000; // km in view
export const rough = 30; // closer than this, the borders are only rough: their corners are about 2 km apart
export const longest = 600; // letters in a note
export const longestOnMap = 160; // of which the map and videos show at most this much
export const mostPlaces = 60;
export const longestIntro = 300; // and in the introduction

/** What the tool shows before anything is changed: the two countries with only landlocked countries around them (coloured yellow). */
export const example: Journey = {
  title: 'The only two doubly landlocked countries',
  intro: 'Every country around them is landlocked too. To reach the sea from here, you have to cross at least two borders.',
  places: [
    { name: 'Liechtenstein', note: 'It uses the Swiss franc, Swiss embassies speak for it in most countries, and over half its workers commute in from next door, yet it’s a country of its own.', at: [9.555, 47.16], km: 75 },
    { name: 'Uzbekistan', note: 'Until 1991, it was part of the country with the longest coastline in the world, the Soviet Union. Independence left it two borders away from the sea.', at: [64.5, 41.4], km: 1700 }
  ],
  colours: { LI: '#e8561f', UZ: '#e8561f', ...Object.fromEntries(['CH', 'AT', 'KZ', 'KG', 'TJ', 'AF', 'TM'].map((c) => [c, '#ffd02e'])) }, world: true, pace: 'normal'
};

// seconds for a flight, and to look at a place
export const paces = { fast: [1.4, 0.7], normal: [2.4, 1.3], slow: [3.8, 2.2] } as const;
export type Pace = keyof typeof paces;
const START = 0.5, END = 1.5; // standing still at the start and the end

export const viewOfPlace = (p: Place): View => ({ x: mx(p.at[0]), y: my(p.at[1]), w: kmWide(p.km, p.at[1]) });
export function placeOfView(v: View, name: string): Place {
  const [lon, lat] = lonLat(v.x, v.y);
  return { name, note: '', at: [+lon.toFixed(4), +lat.toFixed(4)], km: +(v.w / kmWide(1, lat)).toPrecision(3) };
}
/** The whole world, as large as it fits. */
export function worldView(W: number, H: number): View {
  const scale = Math.min(W / 0.98, H / 0.6);
  return { x: mx(11), y: 0.42, w: Math.min(W, H) / scale };
}

/** What the map and videos show of a note: its first paragraph, or as many whole sentences of it as fit. The scroll story has all of it. */
export function shortNote({ note }: Place) {
  const first = note.trim().split('\n')[0].trim(); if (first.length <= longestOnMap) return first;
  const start = first.slice(0, longestOnMap + 1), sentences = start.match(/^.*[.!?][”’")]?(?=\s)/)?.[0] ?? '';
  return sentences.length > 40 ? sentences : `${start.slice(0, longestOnMap).replace(/\s+\S*$/, '')}…`;
}
/** Seconds to read a note, on top of the time a place gets anyway. */
const reading = (p: Place, look: number) => p.note.trim() ? Math.max(0, 0.8 + shortNote(p).split(/\s+/).length * 0.32 - look) : 0;
/** The views the flight goes through, how long it stays at each, and how long it takes in all (`reading`: the part that is for notes). */
export type Flight = { stops: View[]; holds: number[]; leg: number; seconds: number; reading: number };
export function flightOf(j: Journey, W: number, H: number): Flight {
  const [leg, look] = paces[j.pace], ends = j.world || !j.places.length, whole = worldView(W, H);
  const stops = j.places.map(viewOfPlace), extra = j.places.map(() => 0);
  if (ends) { stops.unshift(whole); stops.push(whole); }
  const last = stops.length - 1, holds = stops.map((_, i) => (i === last ? END : i ? look : START));
  j.places.forEach((p, i) => { const at = ends ? i + 1 : i; extra[i] = reading(p, holds[at]); holds[at] += extra[i]; });
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return { stops, holds, leg, seconds: sum(holds) + last * leg, reading: sum(extra) };
}
/** The same flight without its movement, for people who asked for less of that: it cuts from place to place. */
export function cuts(f: Flight): Flight {
  const holds = f.holds.map((s) => s + 1);
  return { ...f, holds, leg: 0, seconds: holds.reduce((x, y) => x + y, 0) };
}
/** Where the camera is after t seconds. */
export function viewAt({ stops, holds, leg }: Flight, t: number): View {
  for (let i = 0; i < stops.length - 1; i++) {
    if (t < holds[i]) return stops[i];
    t -= holds[i];
    if (t < leg) return fly(stops[i], stops[i + 1], glide(t / leg));
    t -= leg;
  }
  return stops[stops.length - 1];
}

export const detailed: [number, number] = [60, 56];
/** A map in `root` (which has .map, .where and .scale), with the names and notes of the places on it. Exports pass the `logo`. */
export function journeyMap(root: HTMLElement, j: () => Journey, logo?: Mark) {
  const withCredit = !!logo; // an exported picture has both
  const map = createMap(root, {
    colours: j().colours,
    detailed, // early, for wide and tall pictures too, and quick: a place may be looked at from any distance, so also from halfway through
    draw(m: { cx: CanvasRenderingContext2D; W: number; H: number; span: number; ink: string; light: boolean; x(lon: number): number; y(lat: number): number; text(s: string, x: number, y: number, px?: number, al?: number): void }) {
      const { cx } = m, taken: number[][] = [], writing: [string, number, number, number][] = [];
      for (const p of j().places) {
        const x = m.x(p.at[0]), y = m.y(p.at[1]);
        if (x < -99 || x > m.W + 99 || y < -30 || y > m.H + 30) continue;
        // further out, a dot marks the spot; at the place itself there is only its name
        const dot = Math.min(1, Math.max(0, Math.log2(m.span / p.km) - 1));
        if (dot > 0) {
          cx.globalAlpha = dot; cx.beginPath(); cx.arc(x, y, 5, 0, 7);
          cx.strokeStyle = m.light ? '#fff' : m.ink; cx.lineWidth = 4; cx.stroke(); cx.fillStyle = m.light ? m.ink : '#fff'; cx.fill(); cx.globalAlpha = 1;
          taken.push([x - 8, y - 8, x + 8, y + 8]);
        }
        if (p.name) writing.push([p.name, x, y + 21 * dot, 22 - 5 * dot]);
      }
      // a name that would cover another place's dot or name waits until there is room
      for (const [name, x, y, px] of writing) {
        cx.font = `600 ${px}px ${getComputedStyle(root).fontFamily}`;
        const w = cx.measureText(name).width / 2 + 3, h = px * 0.55, box = [x - w, y - h, x + w, y + h];
        if (taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1])) continue;
        taken.push(box); m.text(name, x, y, px);
      }
      // the note of the place in view, in a box at the bottom; it fades as the map moves on
      let best = 0, note = '';
      for (const p of j().places) {
        if (!p.note.trim()) continue;
        const off = Math.hypot(m.x(p.at[0]) - m.W / 2, m.y(p.at[1]) - m.H / 2) / Math.min(m.W, m.H), zoomed = Math.abs(Math.log2(m.span / p.km));
        const near = Math.min(1, Math.max(0, 1 - Math.max((off - 0.05) / 0.2, (zoomed - 0.1) / 0.4)));
        if (near > best) { best = near; note = shortNote(p); }
      }
      if (best) {
        const px = 16, line = 22, pad = 12, room = Math.min(m.W - 20, 460) - 2 * pad, rows = [''];
        cx.font = `500 ${px}px ${getComputedStyle(root).fontFamily}`;
        const fits = (s: string) => cx.measureText(s).width <= room;
        for (let word of note.split(/\s+/)) {
          const row = rows[rows.length - 1], longer = row ? `${row} ${word}` : word;
          if (fits(longer)) { rows[rows.length - 1] = longer; continue; }
          if (row) rows.push('');
          while (!fits(word)) { // a word wider than the box
            let n = word.length - 1; while (n > 1 && !fits(word.slice(0, n))) n--;
            rows[rows.length - 1] = word.slice(0, n); rows.push(''); word = word.slice(n);
          }
          rows[rows.length - 1] = word;
        }
        const w = Math.max(...rows.map((r) => cx.measureText(r).width)) + 2 * pad, h = rows.length * line + 2 * pad - 4, top = m.H - h - (withCredit ? 32 : 10);
        cx.globalAlpha = best; cx.fillStyle = m.light ? '#fff' : '#111113';
        cx.beginPath(); cx.roundRect((m.W - w) / 2, top, w, h, 8); cx.fill();
        cx.strokeStyle = m.light ? '#c4c4c4' : '#555'; cx.lineWidth = 1; cx.stroke();
        cx.fillStyle = m.light ? '#111113' : '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        rows.forEach((r, i) => cx.fillText(r, m.W / 2, top + pad - 2 + line * (i + 0.5)));
        cx.globalAlpha = 1;
      }
      if (logo) {
        logo.draw(cx, 14, 14);
        cx.font = `500 11px ${getComputedStyle(root).fontFamily}`; cx.textAlign = 'right'; cx.textBaseline = 'alphabetic'; cx.lineJoin = 'round';
        cx.strokeStyle = m.light ? '#fff' : m.ink; cx.lineWidth = 3; cx.strokeText(credit, m.W - 10, m.H - 10);
        cx.fillStyle = m.light ? m.ink : '#fff'; cx.fillText(credit, m.W - 10, m.H - 10);
      }
    }
  });
  return { ...map, draw: (v: View) => map.draw({ ...v, near: { in: [] }, f: 0, show: {} }) };
}

// ---- Video and GIF. GIFs are kept small, because their files grow quickly.
export const shapes = {
  square: { mp4: [1080, 1080], gif: [440, 440] },
  portrait: { mp4: [1080, 1920], gif: [360, 640] },
  landscape: { mp4: [1920, 1080], gif: [640, 360] }
} as const;
export type Shape = keyof typeof shapes;
export type Format = 'mp4' | 'gif';
const GIF_DELAY = 80; // ms between frames

export async function exportJourney(o: { journey: Journey; format: Format; shape: Shape; look: HTMLElement; onProgress: (done: number, total: number) => void; signal: AbortSignal }): Promise<Blob> {
  const [W, H] = shapes[o.shape][o.format], ratio = Math.min(W, H) / 540, w = W / ratio, h = H / ratio;
  // a second map, out of sight, inside `look` so that it has the same colours and font
  const root = document.createElement('div');
  root.style.cssText = 'position:absolute;visibility:hidden;width:0;height:0;overflow:hidden';
  root.innerHTML = '<canvas class="map"></canvas><div class="where"></div><div class="scale"><span></span><i></i></div>';
  root.style.color = 'var(--sea)';
  o.look.append(root);
  try {
    const light = document.documentElement.dataset.theme !== 'dark';
    const logo = await loadLogo({ height: 34, ratio, ink: light ? '#111113' : '#eeeeef', halo: getComputedStyle(root).color });
    const map = journeyMap(root, () => o.journey, logo), canvas = root.querySelector('canvas')!;
    map.resize(w, h, { x: 0, y: 0, w, h }, ratio);
    for (const url of data) await map.load(url);
    const flight = flightOf(o.journey, w, h);
    return await encode({
      canvas, ctx: canvas.getContext('2d'), width: W, height: H, format: o.format, seconds: flight.seconds, endHold: flight.holds[flight.holds.length - 1],
      gifDelayMs: GIF_DELAY, render: (t: number) => map.draw(viewAt(flight, t)), onProgress: o.onProgress, signal: o.signal
    });
  } finally { root.remove(); }
}
/**
 * Rough size of the file in MB; the numbers are measured on several journeys. Dark borders on light land take more space
 * than the other way round. `mode` is how this browser makes videos (see mp4Mode in ../video/encode.js).
 */
export function sizeOf(flight: Flight, format: Format, shape: Shape, light: boolean, mode: 'quality' | 'bitrate' | null) {
  const [W, H] = shapes[shape][format], area = W * H / 1e6, moving = flight.seconds - flight.reading; // while a note is read, nothing moves
  if (format === 'gif') return moving * area * (light ? 0.95 : 0.76);
  if (mode === 'bitrate') return (moving + flight.reading / 2) * bitrateMB(W, H); // and yet the picture is refreshed every second
  return moving * Math.sqrt(area) * (light ? 0.33 : 0.14);
}
export { MP4_FPS };

// ---- The map someone is working on: kept in this browser (localStorage), where the scroll story reads it too.
const KEY = 'place-by-place';
/** Whether a change of the storage in another tab was about the map. */
export const isDraft = (e: StorageEvent) => e.key === KEY;
/** False if the browser doesn't allow it, or has no room left. */
export function saveDraft(text: string) {
  try { localStorage.setItem(KEY, text); return true; } catch { return false; }
}
export function loadDraft(): Journey | null {
  let text: string | null = null, o;
  try { text = localStorage.getItem(KEY); } catch { /* not allowed */ }
  if (!text) return fromOldAddress(new URLSearchParams(location.hash.slice(1) || location.search));
  try { o = JSON.parse(text); } catch { return null; }
  return o && typeof o === 'object' ? checked(o) : null;
}
/** Only what the tool itself could have made, whatever is in the storage. */
function checked(o: any): Journey {
  const words = (v: unknown, most: number) => typeof v === 'string' ? v.slice(0, most) : '';
  const places = (Array.isArray(o.places) ? o.places : []).slice(0, mostPlaces).flatMap((p: any): Place[] => {
    const [lon, lat] = Array.isArray(p?.at) ? p.at : [], km = p?.km;
    if (![lon, lat, km].every(Number.isFinite) || Math.abs(lon) > 180 || Math.abs(lat) > 85 || km <= 0) return [];
    return [{ name: words(p.name, 40), heading: words(p.heading, 80), note: words(p.note, longest), at: [lon, lat], km: Math.min(widest, Math.max(closest, km)) }];
  });
  const colours = Object.fromEntries(Object.entries(o.colours ?? {}).filter(([c, v]) => /^[A-Z]{2}$/.test(c) && /^#[0-9a-f]{6}$/i.test(String(v)))) as Record<string, string>;
  return { title: words(o.title, 60), intro: words(o.intro, longestIntro), places, colours, world: o.world !== false, pace: o.pace in paces ? o.pace as Pace : 'normal' };
}
/** Before the map was kept in the browser it was in the address: takes one over from there if nothing is saved yet. */
function fromOldAddress(q: URLSearchParams): Journey | null {
  if (!q.has('place')) return null;
  const headings = new Map(q.getAll('heading').map((s) => [+s.split(',')[0], s.split(',').slice(1).join(',')]));
  return checked({
    title: q.get('title'), intro: q.get('intro'), world: q.get('world') !== 'off', pace: q.get('pace') ?? 'normal',
    places: q.getAll('place').map((s, i) => { const [name, lon, lat, km, ...note] = s.split(','); return { name, heading: headings.get(i + 1), at: [+lon, +lat], km: +km, note: note.join(',') }; }),
    colours: Object.fromEntries((q.get('colour') ?? '').split(',').map((s) => [s.slice(0, 2), '#' + s.slice(3)]))
  });
}
