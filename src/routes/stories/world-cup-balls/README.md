# The Football That Was Too Perfect

`/stories/world-cup-balls/`: scrolling changes the ball, the camera, the
wind speed and the charts; only the air and the balls in the last scene move by themselves, and they stand still with reduced motion. The first ball shows at
once as a picture (`src/lib/ball/first-*.webp`, taken from the scene: `-big` for large windows, `-tiny` is part of the page itself) until the 3D ball takes over; if
the Tiento or its first camera position changes, take new ones (`opening` in `tunnel.ts` makes the 3D ball match them in every window). The scenes are listed in
`keys` in its `+page.svelte`, one per text. The balls' colours and patterns are drawn in `src/lib/ball/shaders.ts`. Every ball starts at the same wind speed (`FIRST`). The card
pictures (`card-light.webp` and `card-dark.webp` in `static/stories/world-cup-balls/img/`) are taken from the scene too.

The code in `src/lib/ball/` is shared with the wind tunnel tool and described in
`src/routes/tools/sports/football-wind-tunnel/README.md`.
