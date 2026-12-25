// A league's data, downloaded once per page however many charts show it.
import { toRows, type LeagueData, type Row } from './data';
import { dataPath, type League } from './leagues';
import { loadLive, withLive } from './live';

const loading = new Map<string, Promise<Row[]>>();

export function loadLeague(league: League): Promise<Row[]> {
  let p = loading.get(league.id);
  if (!p) {
    p = Promise.all([fetch(dataPath(league)), loadLive()]).then(async ([res, live]) => {
      if (!res.ok) throw new Error(String(res.status));
      return toRows(withLive((await res.json()) as LeagueData, live));
    });
    loading.set(league.id, p);
    p.catch(() => loading.delete(league.id)); // so "Try again" asks for it again
  }
  return p;
}
