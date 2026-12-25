// Copies the football data into static/data/external/football/ (not in this repository) from the trailingzero-data repository, which is
// expected next to this one; set DATA_DIR for another place. Runs by itself before dev, build, check and check-links.
// This season's tables are taken from current-season.json where that is newer, so a build always starts with the latest.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FROM = join(process.env.DATA_DIR || '../trailingzero-data', 'football'), TO = 'static/data/external/football';

if (!existsSync(join(FROM, 'leagues.json'))) {
  if (existsSync(join(TO, 'leagues.json'))) {
    console.warn(`No football data in ${FROM}: using the last copy in ${TO}`);
    process.exit(0);
  }
  console.error(`No football data in ${FROM}. Clone trailingzero-data next to this repository, or set DATA_DIR.`);
  process.exit(1);
}

const read = (f) => JSON.parse(readFileSync(join(FROM, f), 'utf8'));
/** Only writes what changed, so a running dev server doesn't reload for nothing. */
const write = (f, text) => { const p = join(TO, f); if (!existsSync(p) || readFileSync(p, 'utf8') !== text) writeFileSync(p, text); };

mkdirSync(join(TO, 'league-tables'), { recursive: true });
const leagues = read('leagues.json'), live = existsSync(join(FROM, 'current-season.json')) ? read('current-season.json') : null;
write('leagues.json', JSON.stringify(leagues, null, 1) + '\n');
for (const { id } of leagues) {
  const data = read(`league-tables/${id}.json`), now = live?.leagues[id];
  if (now?.rows.length && live.season === data.current.season && now.asOf >= data.current.asOf) data.current = { season: live.season, ...now };
  write(`league-tables/${id}.json`, JSON.stringify(data));
}
const files = new Set(leagues.map((l) => `${l.id}.json`));
for (const f of readdirSync(join(TO, 'league-tables'))) if (!files.has(f)) rmSync(join(TO, 'league-tables', f)); // a league that was removed
