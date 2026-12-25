// The paths of the air around the ball, worked out once and stored in two small tables: one for air that breaks away
// early and leaves a wide wake, one for air that clings on and leaves a narrow one. The scene blends between them.
//
// Units: the ball's radius is 1 and the wind blows along +x at speed 1. In front, this is the textbook solution for
// smooth flow around a sphere. Behind the point where the air breaks away, the paths are held off a wake.
// How wide the widest one is, is chosen by eye; the drag sets the rest. An illustration, not a simulation.
import { DataTexture, FloatType, HalfFloatType, DataUtils, LinearFilter, RGFormat, ClampToEdgeWrapping } from 'three';
import { leastDrag, wideDrag } from './drag';

export const flow = {
  start: -7.5,
  /** How long a path lasts, in the time the wind takes to cross one ball radius. */
  duration: 16,
  /** The widest path, as a distance from the axis far upstream. */
  widest: 2.8,
  /** Where the air breaks away (x), and the wake's radius a little further back. */
  wide: { breakaway: -0.14, wake: 1.05 },
  // its cross-section is as much smaller as the drag is (see `narrowness` in drag.ts)
  narrow: { breakaway: 0.5, wake: 1.05 * Math.sqrt(leastDrag / wideDrag) }
};

const STEPS = 256, PATHS = 96;
type State = { breakaway: number; wake: number };

/** Squared distance from the axis minus its value far upstream: how much the ball has pushed the air aside. */
function pushedAside(x: number, b: number) {
  let lo = Math.max(b, Math.sqrt(Math.max(0, 1 - x * x))), hi = b + 1.2;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2, r2 = m * m + x * x;
    if (m * m * (1 - 1 / (r2 * Math.sqrt(r2))) < b * b) lo = m; else hi = m;
  }
  return lo * lo - b * b;
}

function radiusAt(x: number, b: number, s: State) {
  let e = pushedAside(x, b);
  if (x > s.breakaway) {
    const at = pushedAside(s.breakaway, b), k = Math.min(1, (x - s.breakaway) / 1.9), ease = k * k * (3 - 2 * k);
    const body = 1 - s.breakaway * s.breakaway;
    e = Math.max(e, at * (1 + ((s.wake * s.wake) / body - 1) * ease));
  }
  return Math.sqrt(b * b + e);
}

/** Paths are closer together near the axis, where they matter most. Row v (0 to 1) holds the path starting at b(v). */
const startOf = (v: number) => flow.widest * v * v + 0.004;

/** One table: columns are time, rows are paths; each entry is (x, distance from the axis). */
export function pathTable(s: State, half: boolean): DataTexture {
  const data = new Float32Array(STEPS * PATHS * 2), dx = 0.02, n = Math.ceil((flow.duration * 1.3) / dx);
  for (let j = 0; j < PATHS; j++) {
    const b = startOf(j / (PATHS - 1)), db = 0.01 * b + 0.001;
    let t = 0, col = 0;
    for (let i = 0; i < n && col < STEPS; i++) {
      const x = flow.start + i * dx, r = radiusAt(x, b, s);
      // speed from conservation of air: where neighbouring paths squeeze together, it flows faster
      const spread = (radiusAt(x, b + db, s) ** 2 - r * r) / ((b + db) ** 2 - b * b);
      const speed = Math.min(1.6, Math.max(0.22, 1 / Math.max(spread, 0.05)));
      const next = t + dx / speed;
      while (col < STEPS && (col / (STEPS - 1)) * flow.duration <= next) {
        const o = (j * STEPS + col) * 2;
        data[o] = x + ((col / (STEPS - 1)) * flow.duration - t) * speed;
        data[o + 1] = r;
        col++;
      }
      t = next;
    }
  }
  const tex = half
    ? new DataTexture(Uint16Array.from(data, (v) => DataUtils.toHalfFloat(v)), STEPS, PATHS, RGFormat, HalfFloatType)
    : new DataTexture(data, STEPS, PATHS, RGFormat, FloatType);
  tex.minFilter = tex.magFilter = LinearFilter;
  tex.wrapS = tex.wrapT = ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
