# trailingzero

Data stories and visualisation tools. SvelteKit, prerendered to a static site (one `index.html` per address),
for GitHub Pages or any static host.

## Commands

```bash
npm install
npm run dev       # local dev server
npm run build     # static site in build/
npm run check     # type check
npm run check-links  # every address on the site leads somewhere
```

## Addresses

| Address | Page |
|---|---|
| `/` | Home: latest stories and featured tools |
| `/stories/`, `/stories/<category>/` | All stories / one category's, newest first (a category has a page once it has a story or tool) |
| `/stories/<slug>/` | A story (flat: the category is in its metadata, not its address) |
| `/tools/`, `/tools/<category>/` | All tools by category / one category's |
| `/tools/<category>/<tool>/` | A tool, e.g. `/tools/sports/goalsforagainst/`, `/tools/travel/flight-globe/` |
| `/embed/...` | Charts alone, for iframes on other sites (no header or footer) |

Category slugs (`src/lib/site/categories.ts`) are part of addresses: don't change them once pages are public.

## Publishing

Every push to `main` builds the site, with the data from `trailingzero-data`, and publishes it on GitHub Pages (`.github/workflows/deploy.yml`). In the repository's
Settings > Pages, set Source to "GitHub Actions". The site works at the top of a domain and in a
folder (`<account>.github.io/trailingzero/`): the workflow asks GitHub Pages for the folder and passes it to the build as
`BASE_PATH`. After adding or changing the domain, run the workflow once more (Actions > Deploy > Run workflow).

So every address on this site goes through `at()` (`src/lib/site/at.ts`), which puts the folder in front: links, pictures and data.
`npm run check-links` builds the site in a folder and stops at any address in the pages written without it, or leading
nowhere; the workflow runs it before publishing. To try a folder by hand: `BASE_PATH=/trailingzero npm run build`.

## Adding a story or a tool

A story is a folder `src/routes/stories/<slug>/` with a `+page.svelte` and a `meta.ts` (title, date, category,
summary, optional image). A tool is `src/routes/tools/<category>/<tool>/` with the same pair (title, summary,
`featured` for the home page) and a `README.md` on how it works. The lists and the home page pick them up by themselves (`src/lib/site/content.ts`).
Pictures and data files for a story go in `static/stories/<slug>/`.

Links to a story or tool show its title, summary and picture in messengers and on social networks, all from `meta.ts`
(`src/lib/site/LinkPreview.svelte`). The picture is `preview`, a JPEG of about 1200 × 630, or `image` without one. It needs
the site's full address, `https://trailingzero.net`, set in `src/lib/site/at.ts`; `check-links` looks for the files.

A story's numbered references and its list of sources come from `src/lib/site/Sources.svelte`; how to use it is at the top of the file.

Write addresses in pages with `at()`, not as plain `href="/…"`: `import { at } from '#lib/site/at.ts'`, then
`<a href={at('/tools/')}>` or `<img src={at('/stories/<slug>/img/x.webp')} …>`. The pictures in `meta.ts` stay plain paths.

## Site-wide design

| Path | What it is |
|---|---|
| `src/routes/+layout.svelte` | Header and footer on every page (except `/embed`) |
| `src/lib/site/site.css` | Site styles; colours as `--tz-*` variables (brand: ink #111113, near-white #FCFCFB, ember #E8561F) |
| `src/lib/site/Header.svelte`, `Footer.svelte`, `Logo.svelte` | The frame; the logo is `brand/trailingzero/tz-logo-two-line.svg` |
| `src/lib/site/ThemeSwitch.svelte` + `src/app.html` | Auto/Light/Dark. The choice is saved in localStorage `theme`; `<html data-theme>` always holds the theme in effect (system setting in Auto), so pages only read that attribute |

Links load pages in full (`data-sveltekit-reload` in `app.html`): the globe is plain JS that isn't built to be torn
down, and each page loads only its own stylesheet (`football.css`, `tool.css`, `kangaroo-post.css`).

## Data

The football data isn't in this repository. It comes from the public repository `trailingzero-data`, which the private
`trailingzero-dataprep` writes. Clone `trailingzero-data` next to this repository (or set `DATA_DIR`);
`npm run data` copies it into `static/data/external/football/`. Git ignores all of `static/data/external/`: it is the place for
data that a tool needs but that doesn't belong in this repository. That runs by itself before `dev`, `build`, `check` and
`check-links`. Without the data the site can't be built. In `trailingzero-data` each topic has its own folder
(`<topic>/<dataset>/`), so other subjects can sit alongside.

The flight data is in `static/data/flights/`, and the world's borders for the zoom map in `static/data/borders/`.

## Tools and stories

How each one works is described in a README next to its page:

| Page | README |
|---|---|
| Goals scored and conceded per game | [goalsforagainst](src/routes/tools/sports/goalsforagainst/README.md), with the chart for stories and embeds |
| World Cup balls in the wind tunnel | [football-wind-tunnel](src/routes/tools/sports/football-wind-tunnel/README.md) |
| Flight by flight | [flight-globe](src/routes/tools/travel/flight-globe/README.md) |
| Place by place | [zoom-map](src/routes/tools/travel/zoom-map/README.md) |
| The Football That Was Too Perfect | [world-cup-balls](src/routes/stories/world-cup-balls/README.md) |
| Borderline Absurd | [borderline-absurd](src/routes/stories/borderline-absurd/README.md) |
| The circle that never grew | [glasgow-subway](src/routes/stories/glasgow-subway/README.md) |
| Zoom map: a map for scroll stories, with your own stops and country colours | [zoom-map](src/lib/zoom-map/README.md) |
