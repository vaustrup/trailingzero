# World Cup balls in the wind tunnel

`/tools/sports/football-wind-tunnel/`: five World Cup balls in the same wind tunnel, with a choice of ball and wind speed
(`?ball=trionda&speed=43` opens it with these). The 1930 ball is in the story but not here, as it has no measurements.

The code, shared with the story `/stories/world-cup-balls/`, is in `src/lib/ball/`: `drag.ts` (measurements and their source), `seams.ts` (panel layouts), `flow.ts`
(the paths of the air; the area of the wake follows the drag coefficient, see `narrowness` in `drag.ts`), `shaders.ts` and `tunnel.ts` (the scene, loaded only in the browser).
The balls' colours and patterns are drawn in `shaders.ts`.
