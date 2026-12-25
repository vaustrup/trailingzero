// Filters, highlights and zoom <-> query string, e.g.
//   ?team=arsenal&from=1992-93&to=2003-04&show=champions,relegated&pin=2003-04:arsenal&current=off&zoom=1.5,2.5,0.5,1
//   lbl=2003-04:arsenal:40:-20 moves a label: its centre this many pixels right and down from its mark.
//   season=2003-04 picks one season inside the range (dropped if outside it). Second divisions: show=promoted.
// Defaults are left out, so an unfiltered chart has a bare URL.
import { teamSlug } from './clubs';
import type { View } from './chart';

export type Settings = {
  team: string; season: string; from: string; to: string; kinds: string[]; showCur: boolean; view: View | null;
  pins: string[]; // highlighted team-seasons as "season|team"
  labels?: Record<string, [number, number]>; // label positions moved by hand, "season|team" -> centre offset in px
};

const KIND_PARAM: Record<string, string> = { champ: 'champions', up: 'promoted', rel: 'relegated' };

export function toSearch(s: Settings): string {
  const q = new URLSearchParams();
  if (s.team) q.set('team', teamSlug(s.team));
  if (s.season) q.set('season', s.season);
  if (s.from) q.set('from', s.from);
  if (s.to) q.set('to', s.to);
  if (s.kinds.length) q.set('show', ['champ', 'up', 'rel'].filter((k) => s.kinds.includes(k)).map((k) => KIND_PARAM[k]).join(','));
  if (s.pins.length) q.set('pin', s.pins.map((k) => { const [season, t] = k.split('|'); return season + ':' + teamSlug(t); }).join(','));
  const lbl = Object.entries(s.labels ?? {}).filter(([k]) => s.pins.includes(k));
  if (lbl.length) q.set('lbl', lbl.map(([k, [dx, dy]]) => { const [season, t] = k.split('|'); return `${season}:${teamSlug(t)}:${Math.round(dx)}:${Math.round(dy)}`; }).join(','));
  if (!s.showCur) q.set('current', 'off');
  if (s.view) q.set('zoom', [s.view.x0, s.view.x1, s.view.y0, s.view.y1].map((v) => +v.toFixed(3)).join(','));
  // keep commas and colons readable in the address bar
  return q.size ? '?' + q.toString().replace(/%2C/g, ',').replace(/%3A/g, ':') : '';
}

/** Read settings from a query string; anything unknown or malformed falls back to the default.
 *  `find` turns a slug into a club (clubs.ts). */
export function fromSearch(search: string, find: (slug: string, season?: string) => string, seasons: string[]): Settings {
  const q = new URLSearchParams(search);
  const kinds = (q.get('show') ?? '').split(',')
    .map((v) => (v === 'left' ? 'rel' : Object.keys(KIND_PARAM).find((k) => KIND_PARAM[k] === v))) // old links: left is now part of relegated
    .filter((k): k is string => !!k);
  let view: View | null = null;
  const z = (q.get('zoom') ?? '').split(',').map(Number);
  if (z.length === 4 && z.every(Number.isFinite) && z[1] > z[0] && z[3] > z[2]) view = { x0: z[0], x1: z[1], y0: z[2], y1: z[3] };
  const ok = (s: string | null) => (s && seasons.includes(s) ? s : '');
  let season = ok(q.get('season')), from = ok(q.get('from')), to = ok(q.get('to'));
  if (from && to && from > to) [from, to] = [to, from];
  // the full range is the default
  if (from === seasons[0]) from = '';
  if (to === seasons[seasons.length - 1]) to = '';
  if ((from && season < from) || (to && season > to)) season = '';
  const pins = (q.get('pin') ?? '').split(',').map((p) => {
    const [season, slug] = p.split(':'), t = find(slug ?? '', season);
    return t && seasons.includes(season) ? season + '|' + t : '';
  }).filter(Boolean);
  const labels: Record<string, [number, number]> = {};
  for (const l of (q.get('lbl') ?? '').split(',')) {
    const [season, slug, dx, dy] = l.split(':'), t = find(slug ?? '', season);
    if (t && seasons.includes(season) && Number.isFinite(+dx) && Number.isFinite(+dy) && dx !== '' && dy !== '') labels[season + '|' + t] = [+dx, +dy];
  }
  return {
    team: find(q.get('team') ?? ''),
    season, from, to,
    kinds: [...new Set(kinds)],
    showCur: q.get('current') !== 'off',
    view,
    pins: [...new Set(pins)],
    labels
  };
}
