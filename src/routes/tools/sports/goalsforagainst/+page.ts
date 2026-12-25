import { error, redirect } from '@sveltejs/kit';
import { chartPath, leagueByPath } from '#lib/football/leagues.ts';

// The tool opens on the English Premier League; the chart's league menu switches to the others.
const DEFAULT = leagueByPath('england', 'premier-league');

export const load = () => {
  if (!DEFAULT) error(500, 'Default league not found');
  redirect(307, chartPath(DEFAULT));
};
