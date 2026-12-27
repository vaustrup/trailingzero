// Builds the site as if it lived in a folder, then checks every address in its pages: it must start with that folder and
// lead to a file. Finds links and pictures written without at() (src/lib/site/at.ts), and broken links on this site.
//   npm run check-links
// Only sees what is in the built pages, not what a page adds later in the browser.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BASE = '/some-folder', OUT = '.svelte-kit/check-links';
rmSync(OUT, { recursive: true, force: true });
try {
  execFileSync('npx', ['vite', 'build', '--logLevel', 'error'], { env: { ...process.env, BASE_PATH: BASE, BUILD_DIR: OUT }, stdio: ['ignore', 'pipe', 'pipe'] });
} catch (e) {
  // SvelteKit follows the links itself and stops at the first one that leads nowhere
  console.error(`${e.stdout}${e.stderr}`.trim());
  process.exit(1);
}

const pages = readdirSync(OUT, { recursive: true }).filter((f) => f.endsWith('.html'));
const problems = new Set();
let count = 0;
for (const f of pages) {
  const html = readFileSync(join(OUT, f), 'utf8').replace(/<!--.*?-->/gs, '');
  const found = [
    ...html.matchAll(/\s(?:href|src|poster|action|data-src)\s*=\s*["']?(\/(?!\/)[^"'\s>]*)/g),
    ...html.matchAll(/url\(["']?(\/(?!\/)[^"')]*)/g),
    ...html.matchAll(/(?:location\.href\s*=\s*["']|content="\d+;\s*url=)(\/(?!\/)[^"']*)/g), // redirects
    ...[...html.matchAll(/\ssrcset="([^"]*)"/g)].flatMap((m) => [...m[1].matchAll(/(?:^|,\s*)(\/(?!\/)\S*)/g)])
  ].map((m) => m[1]);
  // pictures for link previews are written with the site's final address
  for (const [, path] of html.matchAll(/content="https:\/\/trailingzero\.net(\/[^"]*)"/g)) { count++; if (!existsSync(join(OUT, decodeURI(path)))) problems.add(`${f}: ${path} (link preview) doesn't exist`); }
  for (const url of found) {
    count++;
    const path = decodeURI(url.split(/[?#]/)[0]);
    if (path !== BASE && !path.startsWith(BASE + '/')) { problems.add(`${f}: ${url} is written without at()`); continue; }
    const file = join(OUT, path.slice(BASE.length));
    if (!existsSync(file) || (statSync(file).isDirectory() && !existsSync(join(file, 'index.html')))) problems.add(`${f}: ${url} doesn't exist`);
  }
}
rmSync(OUT, { recursive: true, force: true });
if (!count) problems.add('no addresses found: has the format of the pages changed?');
if (problems.size) { console.error([...problems].join('\n')); process.exit(1); }
console.log(`${pages.length} pages, ${count} addresses: all inside the folder, all lead somewhere`);
