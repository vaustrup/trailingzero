import { error, redirect } from '@sveltejs/kit';
import { chartPath, countrySlug, leagues } from '#lib/football/leagues.ts';

// /tools/sports/goalsforagainst/england/ -> that country's top flight
export const entries = () => [...new Set(leagues.map((l) => countrySlug(l.country)))].map((country) => ({ country }));

export const load = ({ params }) => {
  const l = leagues.find((x) => countrySlug(x.country) === params.country && x.tier === 1)
    ?? leagues.find((x) => countrySlug(x.country) === params.country);
  if (!l) error(404, 'Unknown country');
  redirect(307, chartPath(l));
};
