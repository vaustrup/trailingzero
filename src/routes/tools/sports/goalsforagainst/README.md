# Goals scored and conceded per game

Goals scored vs conceded per game for every team-season, one page per league: Premier League,
Championship, Bundesliga, 2. Bundesliga, La Liga, Serie A, Serie B, Ligue 1, Ligue 2, Eredivisie and
Primeira Liga (`/tools/sports/goalsforagainst/england/premier-league/`, ...).

## Data

The data comes from the public repository `trailingzero-data`; `npm run data` copies it into `static/data/external/football/`
(see the main README).

| Path in `trailingzero-data` | What it is |
|---|---|
| `football/leagues.json` | The competitions: id (names the data file), slug (the address), name, country, tier |
| `football/league-tables/<league>.json` | Every past team-season's final table row, clubs that left the league (with their stories), and this season's table so far |
| `football/current-season.json` | This season's tables, all leagues, updated through the day |

The charts load `current-season.json` in the browser (`src/lib/football/live.ts`), so new results need no build. Its address is
`VITE_LIVE_RESULTS_URL` in `.github/workflows/deploy.yml`. If it can't be loaded, or in local builds, they show the table from
the last build. Corrections to past seasons show after the next build: Actions > Deploy > Run workflow.

What the marks mean: champions are first in a top flight; promoted (second divisions) means in the league above
the next season, play-off winners included; relegated means not in the same league or the one above the next
season, so expulsions and bankruptcies count. Clubs that left a league for reasons other than results (resigned,
folded, expelled, refused a licence, demoted as punishment, merged) are marked with a cross and filtered with the
relegated; the tooltip shows the first sentence of their story. This season's positions use points, goal
difference, then goals scored; league-specific tiebreaks are not applied.

Sources: engsoccerdata, football-data.co.uk and footballcsv, with every season's final table compared against
Wikipedia's.

## Layout

| Path | What it is |
|---|---|
| `src/lib/football/GoalsScatter.svelte` | The chart: filters, team search, tooltip, zoom, URL state |
| `src/lib/football/chart.ts` | Shapes, sizes, ticks, search normalisation, formatting |
| `src/lib/football/exportPng.ts` | Download PNG: the chart as on screen (theme, filters, zoom, labels) with a legend, at 2× |
| `src/lib/football/GoalsChart.svelte` | A chart for stories: loads one league, fixed view, chosen features |
| `src/lib/football/loadLeague.ts` | Downloads a league's data once per page, however many charts show it |
| `src/lib/football/live.ts` | Loads this season's latest tables from outside the repository |
| `src/lib/football/features.ts` | The switchable features and their names |
| `src/lib/football/leagues.ts` | Leagues and the tool's addresses (`chartPath`) |
| `src/routes/tools/sports/goalsforagainst/` | Goes to the Premier League; `[country]/` redirects to the top flight; `[country]/[league]/` is the chart |
| `src/routes/embed/sports/goalsforagainst/[country]/[league]/` | The chart alone, for iframes |
| `src/lib/football/clubs.ts` | Clubs with several names: finds a club by any of them, lists its names |
| `src/lib/football/shortName.ts` | Short team names for the labels on highlighted marks (hand-picked, then rules) |
| `src/lib/football/urlState.ts` | Filters, labels and zoom ↔ query string |
| `src/lib/football/football.css` | The chart's styles (light and dark) |

The country part of the address is the country's name in lower case (`england`, `germany`). The league part is the league's
`slug` in `leagues.json`, defaulting to its `id`; it only has to be unique within its country, while `id`
(which names the data file) must be unique across all leagues.

## Settings in the URL

```
/tools/sports/goalsforagainst/england/premier-league/?team=arsenal&from=1992-93&to=2003-04&show=champions,relegated&pin=2003-04:arsenal&current=off&zoom=1.5,2.5,0.5,1
```

`from`/`to` is the range of seasons (the slider); `season` is one season inside it (the Season dropdown,
which, like the team search, only offers what the range contains). Narrowing the range clears a season or team
that falls outside it. `pin` lists the
team-seasons highlighted with a "Team Season" label (click a point to add or remove one).
Clubs go by their latest name; earlier names (`team=newton-heath`, `pin=1892-93:newton-heath`) are understood too.

Defaults are left out. Unknown or malformed values fall back to the default.
The URL is updated with `replaceState`, so filtering and zooming don't fill the Back history.

## Embedding (stories, other sites)

Every chart's view lives in its address, so a view set up on the full page can be reused. **Share** (top right of
the chart) gives a link to the full page with this view, and buttons to send it via WhatsApp, Telegram, Bluesky,
Reddit or email (plain share links, nothing loaded from those services; logos from Simple Icons, CC0). Where the
browser has a share sheet (phones, Safari, Edge), **More…** opens it.

For any page on any site there is an iframe version: `/embed/sports/goalsforagainst/<country>/<league>/?<view>&features=zoom,tooltip`.
The chart alone, filling the frame, with a plain legend and an "Open full chart" link. Add `theme=light` or
`theme=dark` to fix the colours.

Stories on this site can also use the component directly: `<GoalsChart league="england/premier-league" view="?from=1950-51&to=1990-91" />`
(`src/lib/football/GoalsChart.svelte`; optional `features` and `height`), with `view` copied from the full page's address.
Several can share a page.

`features` decides what readers may do (`src/lib/football/features.ts`): `zoom`, `tooltip`, `label`, `filters` (the legend
toggles), `download`, `share`. Embeds default to `zoom,tooltip`; the season, team and filters are those of the view,
and the embedding page's address is never changed.
