# Flight by flight

`/tools/travel/flight-globe/`: flights on a globe, one after the other as you scroll, to share or save as a video.

Plain JS from the flight-globe project, in `src/lib/flights/` (libraries in `vendor/`), not type-checked.
The tool page loads `main.js` with the markup in `tool.html`; stories use `scrolly.js` (see the Kangaroo Route
story). Shared data: `static/data/flights/` (airports, country shapes, the tool's example journey).
`shapes.js` prepares and draws the coastlines, skipping what is off screen. The full airport list is only loaded for
shared journeys and the edit panel; the example journey's airports come from `example-airports.json`, made at build time.

The edit panel's Style menu switches between the site's own colours (the default), a modern
blue look and the story's vintage one (`style.js`); the choice is in the address (`?style=vintage`), so share links keep it.

Videos and GIFs have the site's logo in the bottom right corner (`src/lib/video/logo.ts`). The logo and the encoding
(`src/lib/video/encode.js`) are shared with the map tool, Place by place.
