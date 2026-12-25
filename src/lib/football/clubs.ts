// One club can appear under several names (Newton Heath, later Manchester United). A row's `team` is the club: its
// latest name, used for the filter, highlights and addresses. A row's `name` is what it was called that season.
import { fmtSeason, norm } from './chart';
import type { Row } from './data';

export const teamSlug = (t: string) => norm(t).replace(/ /g, '-');

/** Finds the club for a slug in an address: a club's name, an earlier name, or one older versions of the data used.
 *  With a season, only clubs that played in it count, by the name of the time first. */
export function clubFinder(rows: Row[]) {
  const club = new Map<string, string>(), other = new Map<string, string>(), inSeason = new Map<string, string>();
  for (const d of rows) {
    club.set(teamSlug(d.team), d.team);
    for (const n of [...(d.info?.names ?? []), ...(d.info?.was ?? [])]) other.set(teamSlug(n), d.team);
  }
  for (const d of rows) for (const n of [...(d.info?.was ?? []), ...(d.info?.names ?? [])]) inSeason.set(d.season + ':' + teamSlug(n), d.team);
  for (const d of rows) for (const n of [d.team, d.name]) inSeason.set(d.season + ':' + teamSlug(n), d.team);
  return (slug: string, season?: string) => (season ? inSeason.get(season + ':' + slug) : club.get(slug) ?? other.get(slug)) ?? '';
}

/** "Small Heath 1892/93–1904/05, Birmingham 1905/06–1938/39, …": a club's names in this league; '' if it only had one. */
export function nameHistory(rows: Row[]): string {
  const runs: [string, string, string][] = [];
  for (const d of [...rows].sort((a, b) => a.season.localeCompare(b.season))) {
    const last = runs.at(-1);
    if (last?.[0] === d.name) last[2] = d.season;
    else runs.push([d.name, d.season, d.season]);
  }
  if (runs.length < 2) return '';
  return runs.map(([n, a, b], i) => `${n} ${i === runs.length - 1 && a !== b ? `from ${fmtSeason(a)}` : a === b ? fmtSeason(a) : `${fmtSeason(a)}–${fmtSeason(b)}`}`).join(', ');
}
