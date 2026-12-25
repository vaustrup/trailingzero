// This season's tables, loaded in the browser from a small file outside this repository, so new results show without
// a rebuild. Without the file (or while it loads), charts show the table in the league's own data file.
// The address is set when the site is built (.github/workflows/deploy.yml); without it nothing is loaded.
import type { LeagueData, RawRow } from './data';

type Live = { season: string; leagues: Record<string, { asOf: string; rows: RawRow[] }> };

const url: string = import.meta.env.VITE_LIVE_RESULTS_URL ?? '';
let loading: Promise<Live | null> | undefined;

/** Loaded once per page; null if there is no address, or if it fails or takes too long. */
export const loadLive = () => (loading ??= url
  ? fetch(url, { signal: AbortSignal.timeout(2000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
  : Promise.resolve(null));

/** The league's data with the live table, if that is for the same season and at least as recent. */
export function withLive(data: LeagueData, live: Live | null): LeagueData {
  const now = live?.leagues?.[data.id];
  if (!now?.rows?.length || live!.season !== data.current.season || now.asOf < data.current.asOf) return data;
  return { ...data, current: { season: live!.season, ...now } };
}
