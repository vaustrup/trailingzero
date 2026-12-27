# Zoom map

A map for scroll stories: it stays in place while cards of text scroll over it, and flies from place to place, from the
whole world down to a single field. You choose the stops, the colour of each country, the clickable points and the names.
The story [Borderline Absurd](../../routes/stories/borderline-absurd/README.md) is made with it.

| File | What it is |
|---|---|
| `ZoomMap.svelte` | The component a story uses |
| `types.ts` | All its options, each with a line on what it does |
| `scrolly.js` | Flies the map as the page scrolls, and when a point is clicked |
| `map.js` | Draws the map. Knows nothing about scrolling |
| `camera.js` | The path from one view to the next |
| `journey.ts` | The same map flying over time instead of by scrolling, with video and GIF export: for the tool [Place by place](../../routes/tools/travel/zoom-map/README.md) |
| `zoom-map.css` | Cards, points, scale, "Back to the top" button, and default colours in the site's own look |

## A small story

```svelte
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import ZoomMap from '#lib/zoom-map/ZoomMap.svelte';
  import type { ZoomMapOptions } from '#lib/zoom-map/types.ts';

  const map: ZoomMapOptions = {
    colours: { BR: '#2aa84a', JP: 'crimson', KE: 'light-dark(#2f7fd6, #7db7f5)' },
    stops: [
      {},                                        // the overview
      { at: [-52, -12], km: 5200, in: ['BR'] },  // longitude, latitude, and how many km are in view
      { at: [137, 37], km: 2200, in: ['JP'] },
      {}
    ],
    points: [
      { id: 'brazil', name: 'Brazil', at: [-52, -12] },
      { id: 'japan', name: 'Japan', at: [137, 36] }
    ]
  };
</script>

<ZoomMap {map} data={[at('/data/borders/world.json')]}>
  <section class="step"><div class="card intro"><h1>Title</h1><p>Opening.</p></div></section>
  <section class="step far" id="brazil"><div class="card"><h2>Brazil</h2><p>…</p></div></section>
  <section class="step far" id="japan"><div class="card"><h2>Japan</h2><p>…</p></div></section>
  <section class="step far"><div class="card end"><h2>The end</h2><p class="credit">Map: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p></div></section>
</ZoomMap>
```

One `.step` per stop, in the same order. A `far` step gets a longer scroll, for a long flight. Each point needs a card with its `id`.
If the numbers don't match or a card is missing, the map doesn't start and the browser's console says why; `bind:failed` tells the page.

Anything for below the last card, such as a list of sources, goes in `{#snippet after()} … {/snippet}` inside `<ZoomMap>`. It covers the map,
and the "Back to the top" button stays in view.

To find the numbers for a stop, move the map in the tool and add what it shows: `localStorage['place-by-place']` in the browser's console has each place's longitude, latitude and km.

## Colours

`colours` gives a country its colour by its two-letter code (ISO 3166-1). A country that isn't listed gets the plain colour of the land.
A colour is any CSS colour, `light-dark(…, …)` for one per theme, or a name from `palette`:

- `palette: { yellow: 'var(--host)', pink: 'var(--ex)' }` names the colours once. Later ones are drawn on top of earlier ones,
  so a piece of one country shows on top of the country around it.
- `places: { vb: { colours: { BE: 'yellow', NL: null } } }` changes colours while the map is zoomed in at one place
  (fading in from 21 to 12 degrees across, with or without borders of its own); `null` is plain.

Overseas territories have codes of their own: colouring `FR` leaves French Guiana (`GF`) plain.

The rest of the look is CSS variables, set on the story's class (`<ZoomMap class="my-story">`): `--sea`, `--land`, `--ink` (borders and
dark text), `--paper` (cards), `--over` (text straight on the map) and `--hover`. The font is the class's `font`.

## Borders

There are two maps of the world in `static/data/borders/`:

| File | Use it for | Sent to the reader |
|---|---|---|
| `world.json` | Every story. Good for the world, continents and larger countries; without the smallest ones, such as Monaco or Singapore | about 0.1 MB |
| `world-detailed.json` | Stories that zoom in closer than about 1,000 km. All countries, with small islands | 1.9 MB |

List the detailed one second, and any stop works with just its coordinates:

```svelte
const data = [at('/data/borders/world.json'), at('/data/borders/world-detailed.json')];
<ZoomMap {map} {data}>
```

The map starts with the first and fades over to the second between 21 and 12 degrees across. Until the second has arrived, close views look
coarse. It holds up down to views of about 50 km; closer in, its corners show too. Lakes under about 100 km² are left out, and so are rivers.

A place that needs more, such as single streets or fields, brings its own file, listed after the world in `data`. There its own borders are
used instead of the detailed world's.

A border file is a list of shapes: `l` layer, `c` country code (or `water`), `r` rings, `q` scale. Coordinates are whole numbers; each is
the difference from the one before, and `q` turns the sums into degrees. The layers of a place are called `<place>/<layer>`, and a stop with
that `place` uses them:

| Layer | Replaces the coarser one when the view is narrower than |
|---|---|
| `world` | (always there) |
| `detailed` | 12 to 21 degrees, at places without a `wide` layer |
| `<place>/wide` | 12 to 21 degrees |
| `<place>/mid` | 6.5 to 11.5 degrees |
| `<place>/close` | 0.75 to 1.35 degrees (`close` changes this) |
| `<place>/water`, `<place>/wide-water` | see-through water over the land, with `close` and `wide` |

All are optional. Other layers are only drawn when the page asks for them. There is no script here yet that makes the files of single places.

`world.json` comes from OpenStreetMap (ODbL) through geo-maps. That licence applies to the file, whatever this repository's own says, and
every page with the map needs a visible credit. `world-detailed.json` comes from Natural Earth (public domain, no credit needed) and is made by
`scripts/world-detailed.py`.

The two sources disagree about some disputed areas. The detailed file follows `world.json`, so that nothing changes hands as the map zooms
in: Crimea is part of Ukraine (`UA`), Somaliland of Somalia (`SO`), Northern Cyprus of Cyprus (`CY`), and Kafia Kingi of South Sudan (`SS`). Western
Sahara is `EH`; colouring Morocco (`MA`) also colours the part of it that Morocco controls. Kosovo is `XK` in both.

## Names

`names` puts names straight on the map: `['Llívia', 1.9768, 42.464, 4, 20]` is a longitude, a latitude, and between which widths of the view
(in km) it shows. A name only appears once it fits between the borders around it. If it never shows up, give it a roomier spot. Names with
`{ small: true }` have a pale edge and may lie across a border.

## Drawing your own things

`draw(m)` (at every place) and `places.<place>.draw(m)` draw on top of the map. `m` has the canvas (`m.cx`), `m.x(lon)`, `m.y(lat)` and
`m.km(km, lat)` for positions in pixels, and ready-made drawings: `m.route(points, done, { style })` (`'dashed'` or `'rail'`), `m.parallel(lat)`, `m.text(…)`, `m.layer(name)`,
`m.outlines(name, each)`.

To have something appear or move as the map flies, give stops a number: `show: { bus: 1 }` arrives in `m.show.bus`, and goes gradually
from one stop's value to the next. Stops that don't set it count as 0, or as its value in `defaults`.
