// The seams of each ball as curves on a sphere of radius 1. The layouts follow the real balls: a tetrahedron underlies
// Jabulani and Trionda, a cube Tiento and Brazuca, an octahedron Teamgeist, and Telstar is the familiar 12 pentagons
// and 20 hexagons. Where the total seam length is known, the curves are stretched until it matches. The shapes in
// between are drawn by eye, and the printed graphics are left out.
import { Vector3 } from 'three';
import { balls, radius, type BallId } from './drag';

/** `from` and `to` carry one more number along the piece, for drawing: usually how far along its seam we are.
 *  One straight piece of a seam (kind 0), or of a groove or lace (kind 1). `left`/`right`: the kinds of panel on
 *  either side, which decide their colours.
 *  `width` in units of the ball's radius. */
export type Segment = { a: Vector3; b: Vector3; kind: 0 | 1; left: number; right: number; width: number; from?: number; to?: number };

const corners = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(([x, y, z]) => new Vector3(x, y, z).normalize());
const mm = (n: number) => n / 1000 / radius;

function slerp(a: Vector3, b: Vector3, t: number) {
  const w = a.angleTo(b), s = Math.sin(w);
  return a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s);
}
/** Move p by an angle towards the unit vector n. */
const push = (p: Vector3, n: Vector3, angle: number) => p.clone().multiplyScalar(Math.cos(angle)).addScaledVector(n, Math.sin(angle)).normalize();

function lineLength(pts: Vector3[]) { let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); return l; }

/** The value of x in [lo, hi] where the increasing function f reaches the target. */
function solve(f: (x: number) => number, target: number, lo: number, hi: number) {
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (f(m) < target) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

type Line = { pts: Vector3[]; left: number; right: number };

function toSegments(lines: Line[], width: number): Segment[] {
  return lines.flatMap(({ pts, left, right }) => pts.slice(1).map((b, i) => ({ a: pts[i], b, kind: 0 as const, left, right, width })));
}
type Panel = { centre: Vector3; kind: number };
/** Finds the panels either side of a line: on each side, the one whose centre is nearest to the line's middle. */
function between(pts: Vector3[], panels: Panel[]): Line {
  const m = pts.length >> 1, n = pts[m - 1].clone().cross(pts[m]), mid = pts[m - 1].clone().add(pts[m]);
  const side = (s: number) => panels.filter((p) => s * n.dot(p.centre) > 1e-6).sort((p, q) => q.centre.dot(mid) - p.centre.dot(mid))[0].kind;
  return { pts, left: side(1), right: side(-1) };
}
/** A line that swings to one side and back to the other between a and b. All seams of a ball swing the same way
 *  round, which gives Brazuca and Trionda their pinwheel look. */
function swinging(a: Vector3, b: Vector3, swing: number, steps: number) {
  const n = a.clone().cross(b).normalize(), pts: Vector3[] = [];
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    pts.push(push(slerp(a, b, t), n, swing * (Math.sin(2 * Math.PI * t) + 0.055 * Math.sin(6 * Math.PI * t))));
  }
  return pts;
}
const arc = (a: Vector3, b: Vector3, steps: number) => Array.from({ length: steps + 1 }, (_, i) => slerp(a, b, i / steps));

const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]].map(([x, y, z]) => new Vector3(x, y, z));
const cubeCorners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => new Vector3(x, y, z).normalize())));
/** Every pair of points that are this close together (the edges of a regular solid). */
function edges(points: Vector3[], angle: number) {
  return points.flatMap((a, i) => points.slice(i + 1).filter((b) => a.angleTo(b) < angle).map((b) => [a, b] as const));
}

// Tiento: a cube with each face cut into two strips. One seam is laced shut.
function tientoLines(): Line[] {
  const lines = edges(cubeCorners, 1.3).map(([a, b]) => ({ pts: arc(a, b, 10), left: 0, right: 0 }));
  axes.forEach((c, i) => {
    const across = axes[(i + 1) % 3]; // strips on neighbouring faces run at right angles
    lines.push({ pts: arc(push(c, across, -Math.PI / 4), push(c, across, Math.PI / 4), 10), left: 0, right: 0 });
  });
  return lines;
}
/** Where the Tiento is laced shut: a slit along one seam, with five eyelets on either side, as on the ball itself
 *  (it is in the National Football Museum in Manchester). */
export const lacing = {
  slit: 0.3, rows: [-0.24, -0.12, 0, 0.12, 0.24], out: 0.105,
  // each strap a little different, as if done by hand: how far it slants, how far it is shifted, its width
  straps: [[0.010, -0.006, 1], [0.016, 0.003, 0.94], [0.008, -0.002, 1.04], [0.017, 0.004, 0.97], [0.011, 0.002, 1.02]]
};
/** A point near the laces: u along the slit, v across it. */
export const laceSpot = (u: number, v: number) => push(push(axes[2], axes[0], u), axes[1], v);
/** A point on strap i, from one eyelet (f = -1) to the other (f = 1). */
export const strapSpot = (i: number, f: number) => laceSpot(lacing.rows[i] + lacing.straps[i][1] + lacing.straps[i][0] * f, lacing.out * f);
function tientoOpening(): Segment[] {
  const cut = (a: Vector3, b: Vector3, width: number): Segment => ({ a, b, kind: 1, left: 0, right: 0, width });
  const out: Segment[] = [];
  for (let i = -5; i < 5; i++) out.push(cut(laceSpot((i / 5) * lacing.slit, 0), laceSpot(((i + 1) / 5) * lacing.slit, 0), 0.055));
  lacing.rows.forEach((_, i) => { for (const f of [-1, 1]) out.push(cut(strapSpot(i, f * 0.99), strapSpot(i, f * 1.01), 0.056)); });
  return out;
}
/** Notes how far along its seam each piece starts. The count starts over every `wrap`, to stay precise; the patterns
 *  that use it repeat a whole number of times in that length. With wrap 0 it starts over at every seam instead. */
function measured(lines: Line[], width: number, wrap: number): Segment[] {
  let at = 0;
  return lines.flatMap((l) => {
    if (!wrap) at = 0;
    return toSegments([l], width).map((s) => {
      if (wrap) at %= wrap;
      const from = at; at += s.a.distanceTo(s.b);
      return { ...s, from, to: at };
    });
  });
}

// Telstar: 12 black pentagons (kind 1) and 20 white hexagons (kind 0)
function telstarLines(): Line[] {
  const g = (1 + Math.sqrt(5)) / 2;
  const twelve = [-1, 1].flatMap((a) => [-g, g].flatMap((b) => [[0, a, b], [a, b, 0], [b, 0, a]])).map(([x, y, z]) => new Vector3(x, y, z).normalize());
  const long = edges(twelve, 1.2); // the 30 edges of an icosahedron; cutting its corners off makes the pentagons
  const near = (a: Vector3, b: Vector3) => a.clone().multiplyScalar(2).add(b).normalize();
  const panels: Panel[] = twelve.map((centre) => ({ centre, kind: 1 }));
  for (const [a, b] of long) for (const c of twelve) {
    if (twelve.indexOf(c) > Math.max(twelve.indexOf(a), twelve.indexOf(b)) && c.angleTo(a) < 1.2 && c.angleTo(b) < 1.2) panels.push({ centre: a.clone().add(b).add(c).normalize(), kind: 0 });
  }
  const lines = long.map(([a, b]) => arc(near(a, b), near(b, a), 3));
  for (const c of twelve) {
    const ring = twelve.filter((x) => x !== c && x.angleTo(c) < 1.2).map((x) => near(c, x));
    for (const [a, b] of edges(ring, 0.45)) lines.push(arc(a, b, 3));
  }
  return lines.map((pts) => between(pts, panels));
}

// Teamgeist: six long panels with a waist (kind 1), and eight three-armed ones between them (kind 0)
const around = 120; // points round each long Teamgeist panel, enough for a smooth outline
function teamgeistLines(waist: number): Line[] {
  const lines: Line[] = [], mean = 0.62;
  axes.forEach((c, i) => {
    const u = axes[(i + 1) % 3], w = axes[(i + 2) % 3], pts: Vector3[] = [];
    for (let s = 0; s <= around; s++) {
      const a = (2 * Math.PI * s) / around;
      pts.push(push(c, u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)), mean + waist * Math.cos(2 * a)));
    }
    const out = pts[0].clone().cross(pts[1]).dot(c) > 0;
    lines.push({ pts, left: out ? 1 : 0, right: out ? 0 : 1 });
  });
  axes.forEach((c, i) => {
    // the end of one long panel faces the waist of the next
    for (const s of [1, -1]) {
      const next = axes[(i + 1) % 3].clone().multiplyScalar(s);
      lines.push({ pts: arc(push(c, next, mean + waist), push(next, c, mean - waist), 4), left: 0, right: 0 });
    }
  });
  return lines;
}

// Brazuca: a cube whose edges swing in an S; opposite panels share a colour
const brazucaLines = (swing: number) => edges(cubeCorners, 1.3).map(([a, b]) => between(swinging(a, b, swing, 30), axes.map((centre, i) => ({ centre, kind: i % 3 }))));

// Jabulani: four rounded triangles, and four three-armed panels between them (a tetrahedron with its corners cut off)
function jabulaniLines(cut: number): Line[] {
  const lines: Line[] = [];
  const panels = [...corners.map((centre, kind) => ({ centre, kind })), ...corners.map((c) => ({ centre: c.clone().negate(), kind: 4 }))];
  const at = (i: number, j: number) => slerp(corners[i], corners[j], cut);
  for (let i = 0; i < 4; i++) {
    const o = [0, 1, 2, 3].filter((j) => j !== i);
    for (let e = 0; e < 3; e++) {
      const j = o[e], k = o[(e + 1) % 3];
      const a = at(i, j), b = at(i, k), pts: Vector3[] = [];
      for (let s = 0; s <= 22; s++) {
        const p = slerp(a, b, s / 22);
        const out = p.clone().sub(corners[i]); out.addScaledVector(p, -out.dot(p)).normalize();
        pts.push(push(p, out, 0.14 * Math.sin((Math.PI * s) / 22)));
      }
      lines.push(between(pts, panels));
    }
    for (const j of o) if (j > i) lines.push(between(arc(at(i, j), at(j, i), 6), panels));
  }
  return lines;
}

// Trionda: four identical panels whose edges swirl into each other in an S
const triondaLines = (swing: number) => edges(corners.map((c) => c.clone().negate()), 2)
  .map(([a, b]) => between(swinging(a, b, -swing, 48), corners.map((centre, kind) => ({ centre, kind }))));

// Three tapering grooves on each Trionda panel, 9 mm wide at one end and 3 mm at the other
function triondaGrooves(): Segment[] {
  const out: Segment[] = [];
  corners.forEach((c, i) => {
    for (const o of corners) if (o !== c) {
      const u = o.clone().addScaledVector(c, -o.dot(c)).normalize(), w = c.clone().cross(u);
      let prev: Vector3 | null = null;
      for (let s = 0; s <= 10; s++) {
        const t = s / 10, r = 0.2 + 0.78 * t, az = grooveStart + grooveTwist * t;
        const p = push(c, u.clone().multiplyScalar(Math.cos(az)).addScaledVector(w, Math.sin(az)), r);
        if (prev) out.push({ a: prev, b: p, kind: 1, left: i, right: i, width: mm(9.04 + (3.26 - 9.04) * (t - 0.05)) });
        prev = p;
      }
    }
  });
  return out;
}
const grooveStart = -0.02, grooveTwist = -0.8;

const total = (l: Line[]) => l.reduce((n, x) => n + lineLength(x.pts), 0);

export function seamSegments(id: BallId): Segment[] {
  const ball = balls[id], width = mm(ball.seamWidth);
  const fitted = (shape: (x: number) => Line[], lo: number, hi: number) =>
    shape(solve((x) => total(shape(x)), (ball.seamLength ?? 0) / radius, lo, hi));
  switch (id) {
    case 'tiento': return [...measured(tientoLines(), width, 0.992), ...tientoOpening()];
    case 'telstar': return measured(telstarLines(), width, 0.99);
    case 'teamgeist': {
      // here the extra number is the width of the black band: broad round the ends of the long panels, thin at the waist
      const band = (i: number) => 0.05 + 0.13 * Math.cos((2 * Math.PI * i) / around - 0.3) ** 2;
      return fitted(teamgeistLines, 0, 0.45).flatMap((l) => toSegments([l], width).map((s, i) =>
        l.left === l.right ? { ...s, from: 0.001, to: 0.001 } : { ...s, from: band(i), to: band(i + 1) }));
    }
    case 'jabulani': return measured(fitted(jabulaniLines, 0.2, 0.49), width, 1);
    case 'brazuca': return measured(fitted(brazucaLines, 0, 0.8), width, 0);
    case 'trionda': return [...toSegments(fitted(triondaLines, 0, 1.2), width), ...triondaGrooves()];
  }
}
