import type { ToolMeta } from '#lib/site/content.ts';
import { leagues } from '#lib/football/leagues.ts';

// The number of leagues in the summary follows leagues.json: in words up to twenty, then in figures.
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
const count = WORDS[leagues.length] ?? String(leagues.length);

export const meta: ToolMeta = {
  // also the heading on the tool's page
  title: 'Goals scored and conceded per game',
  summary: `Discover the best attacks and the tightest defences in the history of ${count} football leagues. Select a league, pick your team and see how its seasons compare with those of champions and relegated sides.`,
  featured: true,
  // screenshots: site-tools/tool-screenshots.mjs in trailingzero-dataprep
  image: '/tools/sports/goalsforagainst/card-light.jpg',
  imageDark: '/tools/sports/goalsforagainst/card-dark.jpg',
  imageAlt: 'Scatter of Premier League seasons: goals scored against conceded per game, with champions, the relegated and three title winners labelled',
  order: 10
};
