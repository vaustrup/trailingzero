// copied from the trailingzero-data repository by scripts/get-data.mjs
import list from '../../../static/data/external/football/leagues.json';
import { at } from '../site/at';
import { norm } from './chart';

// id: unique across all leagues (it names the data file, static/data/external/football/league-tables/<id>.json).
// slug: the league's part of the address, unique within its country only (defaults to the id),
// so two countries can each have a "premier-league".
export type League = { id: string; name: string; country: string; fdCode: string; tier: number; slug?: string };
export const leagues: League[] = list;

export const countrySlug = (country: string) => norm(country).replace(/ /g, '-');
export const leagueSlug = (l: League) => l.slug ?? l.id;
/** The league's data file, as the site serves it. */
export const dataPath = (l: League) => at(`/data/external/football/league-tables/${l.id}.json`);
/** By the address's country and league parts, e.g. ("england", "premier-league"). */
export const leagueByPath = (country: string, slug: string) =>
  leagues.find((l) => countrySlug(l.country) === country && leagueSlug(l) === slug);

/** The goals-for/against tool's address. */
export const TOOL_PATH = at('/tools/sports/goalsforagainst/');
/** Where the chart for a league lives, e.g. /tools/sports/goalsforagainst/england/premier-league/. */
export const chartPath = (l: League) => `${TOOL_PATH}${countrySlug(l.country)}/${leagueSlug(l)}/`;
