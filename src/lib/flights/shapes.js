// @ts-nocheck: plain JS, not type-checked
// Draws coastlines, borders and grid lines on the globe, fast enough for every frame.
//
// d3's geoPath turns, clips and projects every point on Earth each time. Here each shape is prepared once
// (points as 3D vectors, in chunks that know which part of the globe they cover), and a frame only works
// through the chunks on screen. The far side isn't clipped away: its points land outside the globe's
// disc, so the caller clips to the disc (trace() assumes that).
const RAD = Math.PI / 180;
const STEP = 0.5 * RAD;      // longer lines get points in between, so they follow the globe's curve
const CHUNK = 48;            // points per chunk
const MIN_MOVE = 0.35;       // px: points closer than this to the last one drawn are left out

/** One line or ring of [lon, lat] points → { pts, cx, cy, cz, rad, chunks }, all on the unit sphere. */
function prepareLine(coords) {
  const out = [];
  let px, py, pz;
  coords.forEach(([lon, lat], i) => {
    const c = Math.cos(lat * RAD), x = c * Math.cos(lon * RAD), y = c * Math.sin(lon * RAD), z = Math.sin(lat * RAD);
    if (i) {
      const a = 2 * Math.asin(Math.min(1, Math.hypot(x - px, y - py, z - pz) / 2));
      const n = Math.ceil(a / STEP), s = Math.sin(a);
      for (let k = 1; k < n; k++) {
        const u = Math.sin((1 - k / n) * a) / s, v = Math.sin((k / n) * a) / s;
        out.push(px * u + x * v, py * u + y * v, pz * u + z * v);
      }
    }
    out.push(x, y, z);
    px = x; py = y; pz = z;
  });
  const pts = Float64Array.from(out), n = pts.length / 3;
  // the smallest-ish cap around points a..b: centre (unit vector) and angular radius
  const cap = (a, b) => {
    let x = 0, y = 0, z = 0;
    for (let i = a; i <= b; i++) { x += pts[3 * i]; y += pts[3 * i + 1]; z += pts[3 * i + 2]; }
    const l = Math.hypot(x, y, z);
    if (l < 1e-9) return { x: 0, y: 0, z: 1, rad: Math.PI };
    x /= l; y /= l; z /= l;
    let min = 1;
    for (let i = a; i <= b; i++) min = Math.min(min, x * pts[3 * i] + y * pts[3 * i + 1] + z * pts[3 * i + 2]);
    return { x, y, z, rad: Math.acos(Math.max(-1, min)) };
  };
  const chunks = [];
  // neighbouring chunks share an end point
  for (let a = 0; a < n - 1; a += CHUNK) { const b = Math.min(n - 1, a + CHUNK); chunks.push({ a, b, ...cap(a, b) }); }
  return { pts, chunks, ...cap(0, n - 1) };
}

/** GeoJSON (Multi)Polygon or (Multi)LineString → shape for trace(). Polygons' rings are filled. */
export function prepareShape(geo) {
  const filled = /Polygon$/.test(geo.type);
  const groups = geo.type === "MultiPolygon" ? geo.coordinates : geo.type === "LineString" ? [[geo.coordinates]] : [geo.coordinates];
  // a polygon's first ring is its outline, the others are holes (lakes), which run the other way round
  return { filled, lines: groups.flatMap((g) => g.map((l, i) => ({ ...prepareLine(l), hole: filled && i > 0 }))) };
}

/**
 * Adds the shape to ctx's path, seen from above `center` ([lon, lat]) with the globe's middle at cx, cy and
 * its radius `scale`; reach is the distance (px) from there to the farthest corner of the canvas.
 * Fill with the "evenodd" rule, clipped to the globe's disc.
 */
export function trace(ctx, shape, center, scale, cx, cy, reach) {
  const l = center[0] * RAD, f = center[1] * RAD;
  // screen axes on the sphere: right, up, and towards the viewer
  const rx = -Math.sin(l), ry = Math.cos(l);
  const ux = -Math.sin(f) * Math.cos(l), uy = -Math.sin(f) * Math.sin(l), uz = Math.cos(f);
  const vx = Math.cos(f) * Math.cos(l), vy = Math.cos(f) * Math.sin(l), vz = Math.sin(f);
  const visible = reach >= scale ? Math.PI / 2 : Math.asin(reach / scale); // angle from the centre to the edge of view
  const away = (c) => Math.acos(Math.max(-1, Math.min(1, c.x * vx + c.y * vy + c.z * vz)));
  const { filled } = shape;

  for (const line of shape.lines) {
    // Out of view altogether. (A shape that covers the view has a cap that covers it too.)
    const dist = away(line);
    if (line.rad < Math.PI / 2 && dist - line.rad > visible + 0.02) continue;
    const { pts } = line;
    let x0 = 0, y0 = 0, back0 = false, open = false; // the last point on the path, relative to the globe's middle
    let area = 0, sx = 0, sy = 0;

    const to = (x, y) => {
      area += x0 * y - x * y0;
      ctx.lineTo(cx + x, cy + y);
      x0 = x; y0 = y;
    };
    const add = (i, force) => {
      const X = pts[i], Y = pts[i + 1], Z = pts[i + 2];
      let x = X * rx + Y * ry, y = -(X * ux + Y * uy + Z * uz);
      const z = X * vx + Y * vy + Z * vz, back = z < 0;
      if (back) {
        // The far side continues outside the disc, farther out the farther round it is.
        const r = Math.hypot(x, y) || 1e-9, k = (1 - 3 * z) / r;
        x *= k; y *= k;
      }
      x *= scale; y *= scale;
      if (!open) { ctx.moveTo(cx + x, cy + y); x0 = sx = x; y0 = sy = y; back0 = back; open = true; return; }
      if (!filled && back && back0) { ctx.moveTo(cx + x, cy + y); x0 = x; y0 = y; return; }
      if (back && back0) {
        // Passing close to the point opposite the viewer: go round the disc, not across it.
        const r0 = Math.hypot(x0, y0), r = Math.hypot(x, y);
        if (x0 * x + y0 * y < 0.3 * r0 * r) {
          const mx = x0 / r0 + x / r, my = y0 / r0 + y / r, m = (4 * scale) / (Math.hypot(mx, my) || 1e-9);
          to(mx * m, my * m);
        }
      } else if (!force && Math.abs(x - x0) + Math.abs(y - y0) < MIN_MOVE) return;
      to(x, y);
      back0 = back;
    };

    for (const c of line.chunks) {
      const d = away(c);
      const front = d - c.rad > visible + 0.02 && d + c.rad < Math.PI / 2;
      const behind = d - c.rad > 1.75 && d + c.rad < 2.85 && c.rad < 0.17;
      if (front || behind) {
        // Nothing of this chunk is on screen: a straight line stands in for it.
        if (filled) { add(3 * c.a, true); add(3 * c.b, true); } else open = false;
        continue;
      }
      for (let i = 3 * c.a; i <= 3 * c.b; i += 3) add(i, i === 3 * c.b);
    }
    if (filled && open) {
      area += x0 * sy - sx * y0;
      ctx.closePath();
      // Land runs clockwise on screen. Turned inside out, it surrounds the point opposite the viewer:
      // what the ring encloses is then everything else, so swap inside and outside. (Only a ring that
      // reaches that point can be; the direction of a speck of an island is lost in rounding.)
      if (dist + line.rad > Math.PI - 0.02 && area < 0 !== line.hole) flip(ctx, cx, cy, scale);
    }
  }
}
const flip = (ctx, cx, cy, scale) => ctx.rect(cx - 9 * scale, cy - 9 * scale, 18 * scale, 18 * scale);
