# Place by place

`/tools/travel/zoom-map/`: a map that flies from the whole world to the places you choose, to play, view as a scroll story or save as a video or GIF.

The page has the controls; the map is the one of the scroll stories, [`src/lib/zoom-map/`](../../../../lib/zoom-map/README.md). Its
`journey.ts` has the flight over time, the export and the saved map. The encoding itself is in `src/lib/video/encode.js`, shared with the
flight globe.

- `story/` shows the same map as a scroll story, with each place on a card (`ZoomMap.svelte`): its heading, or else its name, and its whole text, with line breaks as paragraphs.
  Several cards can be about one place: give them the same name, and only the first gets a dot on the world map. This is for drafting stories;
  sources, routes and finer borders are only possible in a story of its own (`src/lib/zoom-map/README.md`). It shows the map the tool has saved, and has a link back to the tool at its end.
- The map is kept in the browser, in localStorage `place-by-place` (`saveDraft` and `loadDraft` in `journey.ts`): one map, saved with every
  change, for the next visit and for the scroll story. Nothing is sent anywhere, and there are no links to share. A note below the map says so, as the privacy page promises for every tool that saves something.
  Until 27 December 2026 the map was in the address; `fromOldAddress` still takes one over if nothing is saved yet.
- A note shows at the bottom of the map while its place is in view, and the flight stays there long enough to read it. It can have 600 letters,
  but the map and the videos only show the start: the first paragraph, up to 160 letters (`shortNote` in `journey.ts`).
- The page scrolls past the map: the mouse wheel zooms with Ctrl or ⌘, or after a click until the pointer leaves the map, and touch screens need two fingers.
- The detailed borders (1.9 MB) load once the map is zoomed or played or gets a place. The countries that only they have are listed as `small` in `journey.ts`.
- With reduced motion switched on, Play cuts from place to place.
- The greys are in `src/lib/zoom-map/journey.css`, for the tool, the scroll story and the videos.
- Only borders, no streets or cities. Closer than 30 km across, the corners of the detailed borders show, and the page says that they are rough. It stops at 5 km.
- Videos and GIFs carry the site's logo (top left) and the credit for the map data, which the licence of `world.json` asks for.
