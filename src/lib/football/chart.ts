// Pure helpers for the goals scatter: shapes, ticks, search normalisation, formatting.
import type { Row } from './data';

export type Kind = 'rest' | 'rel' | 'left' | 'up' | 'champ' | 'cur';
export type View = { x0: number; x1: number; y0: number; y1: number };

export const kind = (d: Row): Kind => (d.cur ? 'cur' : d.champ ? 'champ' : d.up ? 'up' : d.left ? 'left' : d.rel ? 'rel' : 'rest');

/** Marker radius per kind, and how much a hovered marker grows. */
export const SIZE: Record<Kind, number> = { rest: 2.8, rel: 3.8, left: 3.6, up: 3.8, champ: 5.2, cur: 4.4 };
export const HOVER = 1.35;
/** How much a highlighted (clicked) marker grows. */
export const PIN = 1.3;
/** Radius of the small marker beside each tooltip row. */
export const ICON: Record<Kind, number> = { champ: 6.5, rel: 4.8, left: 4.8, up: 4.8, cur: 4.6, rest: 3.6 };
/** Draw order: faded below active, and within each, rest < relegated < left or promoted, champions < this season. */
export const RANK: Record<Kind, number> = { rest: 0, rel: 1, left: 2, up: 2, champ: 2, cur: 3 };

/** Mark colour: by kind (relegated red, champions/promoted yellow, this season ink, the rest blue);
 *  'pin' = highlighted by a click (green), 'hov' = under the pointer (bright green). */
export type Sel = 'hov' | 'pin' | null;
export const KIND_COL: Record<Kind, string> = {
  rest: 'var(--mark)', rel: 'var(--rel)', left: 'var(--rel)', up: 'var(--up)', champ: 'var(--up)', cur: 'var(--now)'
};
export const fill = (k: Kind, sel: Sel = null) => (sel === 'hov' ? 'var(--hov)' : sel === 'pin' ? 'var(--pin)' : KIND_COL[k]);

/** SVG path for every shape except the plain circle. */
export function shapePath(x: number, y: number, k: Kind, r: number): string {
  if (k === 'cur') {
    const a = r * 1.3;
    return `M${x},${y - a}L${x + a},${y}L${x},${y + a}L${x - a},${y}Z`;
  }
  if (k === 'rel') {
    const a = r * 1.25;
    return `M${x - a},${y - a * 0.75}H${x + a}L${x},${y + a}Z`;
  }
  if (k === 'left') {
    // a cross: left the league for reasons other than results
    const a = r * 1.15, t = r * 0.42;
    return `M${x - a},${y - a + t}L${x - a + t},${y - a}L${x},${y - t}L${x + a - t},${y - a}L${x + a},${y - a + t}L${x + t},${y}`
      + `L${x + a},${y + a - t}L${x + a - t},${y + a}L${x},${y + t}L${x - a + t},${y + a}L${x - a},${y + a - t}L${x - t},${y}Z`;
  }
  if (k === 'up') {
    const a = r * 1.25;
    return `M${x - a},${y + a * 0.75}H${x + a}L${x},${y - a}Z`;
  }
  let d = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(2) + ',' + (y + rr * Math.sin(a)).toFixed(2);
  }
  return d + 'Z';
}

export const nice = (max: number, step: number) => Math.ceil(max / step) * step;

const niceStep = (span: number, n: number) => {
  const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p;
};
/** About n round-numbered ticks between a and b, and how many decimals they need. */
export function ticks(a: number, b: number, n: number) {
  const k = niceStep(b - a, n), out: number[] = [];
  for (let t = Math.ceil(a / k - 1e-9) * k; t <= b + 1e-9; t += k) out.push(t);
  return { out, dec: Math.max(1, -Math.floor(Math.log10(k) + 1e-9)) };
}

/** Lower-case, accents and ß folded, punctuation to spaces: "Atlético" matches "atletico". */
export const norm = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ß/g, 'ss')
    .replace(/&/g, 'and').replace(/[^a-z0-9]+/g, ' ').trim();

export const ord = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
/** Seasons display as 1999/00, 2025/26 (and 1929). */
export const fmtSeason = (s: string) => s.replace('-', '/');

/** The first sentence of a story ("St." and "1." don't end one). */
export const firstSentence = (s: string) => s.split(/(?<=[a-z0-9)]{2}\.)\s+(?=[A-Z])/)[0];
