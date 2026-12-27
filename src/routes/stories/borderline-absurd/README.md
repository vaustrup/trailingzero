# Borderline Absurd

A scroll story about ten exclaves, made with the [zoom map](../../../lib/zoom-map/README.md). The map stays in place behind the
text and flies from one place to the next.

| File | What it is |
|---|---|
| `+page.svelte` | The text, one card per `.step` |
| `map.ts` | The map's settings: stops, country colours, points, names and the story's own drawings (the 49th parallel, the school bus, sandbanks, the field in Dahala Khagrabari) |
| `routes.ts` | The routes drawn on the map: the school bus, the emergency ferry, the road to Llívia, the Vennbahn and the two roads at Sokh |
| `look.css` | The story's own colours and font, with a pale map in light mode. It also colours the site's header and footer |
| `static/stories/borderline-absurd/` | Border data of the ten places and the card picture |

Add or remove a card and its entry in `stops` together. The cards that say "yellow" or "pink" depend on the colours in `map.ts`.

Facts carry their sources: `{@render ref([4, 5])}` in the text gives [4][5], linked to the list in the `after` snippet at the end of
`+page.svelte` (`src/lib/site/Sources.svelte`). The list is in reading order, so a new source in the middle moves the numbers after it.

## Routes

The roads (routed with OSRM) and the railway (its cycle path, Aachen to Troisvierges) are from OpenStreetMap. The ferry's two ends are from
the Port of Bellingham; the way between them is a guess that stays on the water. It is the route from September 2020 on; the first weeks went
to Blaine. The way round at Sokh follows [Anhor](https://anhor.uz/news/24563-2/), which gives 80 km from Sokh to Vuadil and names Chechme and
Kadamjay on the way. On the map that road measures 68 km from the middle of Sokh.

## Border data

The world comes from `static/data/borders/world.json`. `borders.json` adds the regions and `borders-close.json` the close-ups. The format is
in the zoom map's README. Places: `pr` Point Roberts, `mg` Martín García, `lk` Likoma, `pv` Peñón de Vélez, `ll` Llívia, `vb` Vennbahn,
`sk` Sokh, `nw` Nahwa, `baarle`, `dk` Dahala Khagrabari.

Rivers and small lakes are filled in: the source cuts them out of the land, which left dark, blocky fragments at these zooms.
Large lakes and the coasts are as in the source.

Around Sokh, only Uzbekistan, Kyrgyzstan and Tajikistan are from OpenStreetMap. Their neighbours are from Natural Earth, with the shared
borders moved onto the OpenStreetMap line. Without that, both versions of the line show.

The other borders come from OpenStreetMap (ODbL), the line down Lake Malawi from Natural Earth, and the Dahala Khagrabari layers from a
Wikimedia Commons map (CC BY-SA 4.0). Those licences apply to the data files, whatever this repository's own licence says. OpenStreetMap
and the Commons map both need the visible credit line below the sources.
