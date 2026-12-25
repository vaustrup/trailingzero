// The airports of the tool's example journey only (about 1 KB), taken from the full list when the site is
// built, so opening the tool doesn't download all 9,500 (static/data/flights/airports.json, loaded once needed).
import { json } from '@sveltejs/kit';
import airports from '../../../../../../static/data/flights/airports.json';
import journey from '../../../../../../static/data/flights/flights.json';

export const prerender = true;
export const trailingSlash = 'never';

export const GET = () => {
  const codes = journey.flights.flatMap((f) => [f.from, f.to]).map((ep) => (typeof ep === 'string' ? ep : ep.code));
  const all: Record<string, unknown> = airports;
  return json(Object.fromEntries(codes.filter((c) => c in all).map((c) => [c, all[c]])));
};
