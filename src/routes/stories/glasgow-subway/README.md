# The circle that never grew

`/stories/glasgow-subway/`: a scroll story about the Glasgow Subway. A map stays behind the text and changes with each card. In between
are two games, one about driving a cable-hauled train and one about lifting a carriage with a crane. It uses no libraries: Svelte handles the text and
buttons, and plain JS draws on canvases.

| File | What it is |
|---|---|
| `+page.svelte` | The text, one card per `.step`, and the words and buttons around the games |
| `Hold.svelte` | A button that works while it is held down. Switched off, it can still be reached with the keyboard |
| `ridership.ts` | Passengers a year. `map.js` draws them as a chart: at the card about fares, the loop opens at the bottom and becomes the curve |
| `map.js` | The map. `keys` says what it shows at each card; add or remove a card and its entry together. One step has no card, so that all the plans can be seen together. The map rests while a game covers it, and where it stands above the cards (phones and upright tablets), the opening text fades out below it |
| `plans.js` | Stations, the Clyde and the lines that were never built |
| `drive.js`, `city.js` | The first game, and the buildings above its tunnel |
| `crane.js` | The second game. It keeps the best times in localStorage `glasgow-crane-best`, and a note under the game says so |
| `draw.js` | Colours, drawing helpers and the loop that both games share. A game only runs while it is on screen, and only then listens to the arrow keys (see `Hold.svelte`) |
| `look.css` | The story's own colours and type, the same in light and dark mode. It also colours the site's header and footer, and hides the theme button |
| `static/stories/glasgow-subway/img/` | Photos, the map of 1896 (fitted to today's stations in `map.js`) and the card picture, also as a JPEG for link previews (`preview.jpg`) |

On phones held sideways, the cards have no photos. The line under each game also tells screen readers what the picture shows (`where` in the games).

With reduced motion, the map changes in one step per card, and the smoke, clouds and cable stand still.

Station positions and the river come from OpenStreetMap; the unbuilt routes are approximate, after the maps in SPT's briefing note. The credits are under "Maps and pictures" at
the end of the page, and the licences ask for them, so they have to stay. The numbers in the text are
`{@render ref([1])}`, at most one per sentence and none where a card would only repeat a number, and point to the list of sources at the end (`src/lib/site/Sources.svelte`); keep both in step.
