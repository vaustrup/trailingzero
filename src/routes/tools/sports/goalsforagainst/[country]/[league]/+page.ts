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
  const preview = { // for links to this page, and its description
    title: `${league.name}: goals scored and conceded per game`,
    summary: `Every ${league.name} team's goals scored and conceded per game, season by season. Pick a team and compare it with champions and relegated sides.`
  };
  return { league, preview, data: (await res.json()) as LeagueData };
};
