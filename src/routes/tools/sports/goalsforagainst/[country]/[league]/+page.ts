import { error } from '@sveltejs/kit';
import { countrySlug, dataPath, leagueByPath, leagueSlug, leagues } from '#lib/football/leagues.ts';
import type { LeagueData } from '#lib/football/data.ts';

// one page per league, e.g. /tools/sports/goalsforagainst/england/premier-league/
export const entries = () => leagues.map((l) => ({ country: countrySlug(l.country), league: leagueSlug(l) }));

export const load = async ({ params, fetch }) => {
  const league = leagueByPath(params.country, params.league);
  if (!league) error(404, 'Unknown league');
  const res = await fetch(dataPath(league));
  if (!res.ok) error(500, `Could not load data for ${league.name}`);
  return { league, data: (await res.json()) as LeagueData };
};
