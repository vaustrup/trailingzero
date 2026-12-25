// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Canvas globe renderer: knows how to draw a camera view, arcs and airports.
// It holds no scroll logic, so it can be reused from a Svelte component later.
import {
  geoOrthographic, geoGraticule10, geoDistance, geoInterpolate, interpolateZoom,
} from "./vendor/d3.js";
import { drawFlightLabel } from "./labels.js";
import { prepareShape, trace } from "./shapes.js";

const HALF_PI = Math.PI / 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const THEMES = {
  dark: {
    bg: "#060a12",
    atmosphere: "80, 140, 255",
    atmosphereAlpha: 0.28,
    oceanLight: "#13243f",
    oceanDark: "#0a1324",
    graticule: "rgba(140, 170, 220, 0.07)",
    land: "#22324b",
    borders: "rgba(160, 185, 225, 0.2)",
    arc: "232, 86, 31", // trailingzero ember #E8561F
    head: "#ffffff",
    airport: "#ffffff",
    airportDim: "rgba(255, 255, 255, 0.75)",
    labelHalo: "rgba(6, 10, 18, 0.85)",
    labelText: "#eef3fb",
    labelMuted: "#a9b8cf",
  },
  light: {
    bg: "#eef2f7",
    atmosphere: "90, 140, 220",
    atmosphereAlpha: 0.2,
    oceanLight: "#e4edf7",
    oceanDark: "#c3d3e6",
    graticule: "rgba(50, 80, 120, 0.08)",
    land: "#fbfcfe",
    borders: "rgba(70, 95, 130, 0.28)",
    arc: "232, 86, 31", // trailingzero ember #E8561F
    head: "#ffffff",
    airport: "#16202f",
    airportDim: "rgba(22, 32, 47, 0.6)",
    labelHalo: "rgba(255, 255, 255, 0.9)",
    labelText: "#142033",
    labelMuted: "#44546b",
  },
  // trailingzero's own colours: near-white and ink, ember routes, the site's typeface (site.css).
  site: {
    bg: "#fcfcfb",
    atmosphere: "95, 105, 118",
    atmosphereAlpha: 0.16,
    oceanLight: "#e6e9eb",
    oceanDark: "#cbd0d4",
    graticule: "rgba(70, 78, 88, 0.1)",
    land: "#ffffff",
    borders: "rgba(70, 78, 88, 0.34)",
    arc: "232, 86, 31",
    head: "#ffffff",
    airport: "#111113",
    airportDim: "rgba(17, 17, 19, 0.6)",
    labelHalo: "rgba(255, 255, 255, 0.92)",
    labelText: "#111113",
    labelMuted: "#595a5c",
    font: 'Barlow, system-ui, -apple-system, "Segoe UI", sans-serif',
    airportFont: '600 12px Barlow, system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  "site-dark": {
    bg: "#121213",
    atmosphere: "185, 195, 210",
    atmosphereAlpha: 0.13,
    oceanLight: "#26272a",
    oceanDark: "#18191b",
    graticule: "rgba(238, 238, 239, 0.06)",
    land: "#3e4044",
    borders: "rgba(238, 238, 239, 0.2)",
    arc: "232, 86, 31",
    head: "#ffffff",
    airport: "#eeeeef",
    airportDim: "rgba(238, 238, 239, 0.7)",
    labelHalo: "rgba(18, 18, 19, 0.88)",
    labelText: "#eeeeef",
    labelMuted: "#a3a3a6",
    font: 'Barlow, system-ui, -apple-system, "Segoe UI", sans-serif',
    airportFont: '600 12px Barlow, system-ui, -apple-system, "Segoe UI", sans-serif',
  },
  // A printed 1930s–40s globe: paper, faded sea, ochre land, inked coastlines and a hard rim,
  // routes as dashed red lines and serif place names. Optional keys (null/absent in the modern themes):
  //   coast: coastline stroke; rim: edge of the globe; vignette: darkening towards the rim;
  //   grain: strength of a paper texture; arcDash: dashed routes, no glow; font / airportFont: label type;
  //   airportRing: stops as open circles; wobble: how far (px) routes stray, as if drawn by hand.
  vintage: {
    bg: "#efe6d2",
    atmosphere: null,
    oceanLight: "#d3ded4",
    oceanDark: "#a8bdb3",
    graticule: "rgba(110, 78, 45, 0.22)",
    land: "#eddcb2",
    borders: "rgba(110, 75, 45, 0.3)",
    coast: "rgba(85, 55, 30, 0.7)",
    rim: "rgba(70, 45, 25, 0.85)",
    vignette: "rgba(90, 60, 30, 0.3)",
    grain: 0.07,
    arc: "168, 34, 28",
    arcDash: true,
    wobble: 4,
    head: "#6e1510",
    airport: "#33241a",
    airportDim: "rgba(51, 36, 26, 0.55)",
    airportRing: true,
    labelHalo: "rgba(239, 230, 210, 0.92)",
    labelText: "#2b1d10",
    labelMuted: "#6b5640",
    font: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
    airportFont: 'italic 600 12px Georgia, "Iowan Old Style", "Times New Roman", serif',
  },
  "vintage-dark": {
    bg: "#16120d",
    atmosphere: null,
    oceanLight: "#2c3b38",
    oceanDark: "#18221f",
    graticule: "rgba(230, 210, 170, 0.09)",
    land: "#4b402c",
    borders: "rgba(230, 210, 170, 0.18)",
    coast: "rgba(235, 215, 175, 0.45)",
    rim: "rgba(235, 215, 175, 0.55)",
    vignette: "rgba(0, 0, 0, 0.4)",
    grain: 0.12,
    arc: "226, 96, 72",
    arcDash: true,
    wobble: 4,
    head: "#f3e4c4",
    airport: "#f3e4c4",
    airportDim: "rgba(243, 228, 196, 0.55)",
    airportRing: true,
    labelHalo: "rgba(22, 18, 13, 0.88)",
    labelText: "#f3e4c4",
    labelMuted: "#bba98a",
    font: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
    airportFont: 'italic 600 12px Georgia, "Iowan Old Style", "Times New Roman", serif',
  },
};

// A hand-drawn wobble for one flight: a smooth, fixed sideways offset along the route (-1..1), the
// same on every frame, zero at both ends so the line still meets its stops. It is a function of the
// position along the route (t), with more waves on longer flights, so it doesn't swim while the camera moves.
const wobbleCache = new WeakMap();
function wobbleFor(f) {
  let w = wobbleCache.get(f);
  if (w) return w;
  const key = `${f.from?.code}|${f.to?.code}|${f.index}`;
  let seed = 0;
  for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296);
  // Wavelength about 400 km, between 1 and 12 waves per flight.
  const waves = Math.max(1, Math.min(12, (f.angle * 6371) / 400));
  const parts = [1, 2.3, 4.1].map((k, i) => ({ k: waves * k * (0.8 + 0.4 * rnd()), a: [0.65, 0.25, 0.1][i], ph: rnd() * 2 * Math.PI }));
  w = (t) => Math.sin(Math.PI * t) * parts.reduce((sum, p) => sum + p.a * Math.sin(2 * Math.PI * p.k * t + p.ph), 0);
  wobbleCache.set(f, w);
  return w;
}

// A small tile of random specks, repeated over the globe as paper grain.
let grainTile = null;
function getGrainTile() {
  if (grainTile || typeof document === "undefined") return grainTile;
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const g = c.getContext("2d");
  const img = g.createImageData(160, 160);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rnd();
    const dark = v < 0.5;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = dark ? 40 : 255;
    img.data[i + 3] = Math.round(Math.abs(v - 0.5) * 2 * 255 * rnd());
  }
  g.putImageData(img, 0, 0);
  return (grainTile = c);
}

// Country shapes and the grid, prepared for drawing once and shared by every globe on the page.
const prepared = new WeakMap();
function prepareWorld(w) {
  if (!w) return null;
  let p = prepared.get(w);
  if (!p) prepared.set(w, (p = { land: prepareShape(w.land), borders: prepareShape(w.borders) }));
  return p;
}
let grid = null;

/**
 * options.frame: render at a fixed pixel size instead of filling the window (used for export):
 *   { width, height, globeBox: { x, y, w, h }, ui }  the globe is centred in globeBox, line widths
 *   and labels are multiplied by ui, and the background is painted (no transparency).
 */
export function createGlobe(canvas, options = {}) {
  // Exports that read pixels back (GIF) ask for a CPU-backed canvas, which makes getImageData fast.
  const ctx = canvas.getContext("2d", options.frame?.readback ? { willReadFrequently: true } : undefined);
  const projection = geoOrthographic();
  const graticule = (grid ??= prepareShape(geoGraticule10()));

  let coarse = null;   // { land, borders } at 1:110m
  let detailed = null; // { land, borders } at 1:50m, used when zoomed in
  let W = 0, H = 0, dpr = 1;
  const layout = { cx: 0, cy: 0, dim: 0, base: 0 };
  let center = [0, 0];
  let C = THEMES.dark;
  let ui = 1; // multiplier for line widths, dots and labels
  const frame = options.frame ?? null;

  function resize() {
    if (frame) {
      dpr = 1;
      W = frame.width;
      H = frame.height;
      ui = frame.ui ?? Math.min(W, H) / 540;
      const b = frame.globeBox ?? { x: 0, y: 0, w: W, h: H };
      layout.cx = b.x + b.w / 2;
      layout.cy = b.y + b.h / 2;
      layout.dim = Math.min(b.w, b.h * 1.05);
    } else if (options.fitElement) {
      // Sized by the page's CSS (e.g. one column of a post): the globe fills the canvas's own box,
      // or only the part of it that options.focus names, as fractions of the width ({ x0, x1 }),
      // so it can sit beside text that overlaps the rest of the canvas.
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      ui = 1;
      const f = typeof options.focus === "function" ? options.focus() : options.focus;
      const x0 = (f?.x0 ?? 0) * W, x1 = (f?.x1 ?? 1) * W;
      layout.cx = (x0 + x1) / 2;
      layout.cy = H / 2;
      layout.dim = Math.min(x1 - x0, H) * 0.92;
    } else {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      // the canvas's own size: on phones that is taller than window.innerHeight while the address bar shows
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      ui = 1;
      // On wide screens the story cards sit on the left, so the globe moves right.
      // (the same conditions as in tool.css). Phones held sideways too, below the site's header.
      const wide = W >= 900, sideways = !wide && W >= 640 && window.innerHeight <= 500;
      layout.cx = wide ? W * 0.62 : sideways ? W * 0.71 : W / 2;
      layout.cy = wide ? H / 2 : sideways ? H / 2 + 28 : H * 0.4;
      layout.dim = wide ? Math.min(W * 0.72, H) : sideways ? Math.min(W * 0.56, H - 56) : Math.min(W, H * 0.62);
    }
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    layout.base = layout.dim * 0.45; // globe radius when the whole Earth is in view
  }

  /** Scale at which a point `theta` radians from the view centre sits `frac * dim` from the screen centre. */
  function fitScale(theta, frac) {
    const s = (frac * layout.dim) / Math.sin(clamp(theta, 1e-4, HALF_PI));
    return clamp(s, layout.base, layout.base * 30);
  }

  /**
   * Camera between two views along the van Wijk & Nuij "optimal" zoom-and-pan path
   * (d3.interpolateZoom), so on-screen motion keeps a steady perceived speed:
   * long jumps zoom out, travel, then zoom in, with no sudden whip-pans.
   * Pan is measured as angle along the great circle; the "viewport width" is the
   * angle the screen spans at that scale (≈ dim / scale radians).
   */
  const pathCache = new WeakMap();
  function zoomPath(a, b) {
    let byB = pathCache.get(a);
    if (!byB) pathCache.set(a, (byB = new WeakMap()));
    let entry = byB.get(b);
    if (!entry) {
      const d = geoDistance(a.center, b.center);
      const k = layout.dim;
      entry = {
        d,
        along: geoInterpolate(a.center, b.center),
        zoom: interpolateZoom.rho(1.2)([0, 0, k / a.scale], [d, 0, k / b.scale]),
      };
      byB.set(b, entry);
    }
    return entry;
  }

  /** Returns the view at u, plus `pan`: how far along the great circle the centre has moved (0..1). */
  function interpolateView(a, b, u) {
    if (u <= 0) return { ...a, pan: 0 };
    if (u >= 1) return { ...b, pan: 1 };
    const { d, along, zoom } = zoomPath(a, b);
    const [x, , w] = zoom(u);
    // Never zoom out much past "whole globe", unless an endpoint is already further out.
    const minScale = Math.min(layout.base * 0.85, a.scale, b.scale);
    const pan = d < 1e-9 ? u : x / d;
    return {
      center: d < 1e-9 ? b.center : along(pan),
      scale: clamp(layout.dim / w, minScale, layout.base * 30),
      pan,
    };
  }

  // Projects a lon/lat lifted `h` (fraction of the radius) above the surface.
  function projectLifted(ll, h, scale) {
    const [x, y] = projection(ll);
    // The lift fades to nothing at the horizon, so an arc running over the edge of the globe
    // follows the edge down instead of shooting off into space as a straight line.
    const d = geoDistance(ll, center);
    const k = 1 + h * Math.max(0, Math.cos(d));
    const X = layout.cx + (x - layout.cx) * k;
    const Y = layout.cy + (y - layout.cy) * k;
    return [X, Y, d < HALF_PI];
  }

  // Draws an arc up to `frac`; returns the screen position of its head [x, y, visible].
  function drawArc(f, frac, alpha, glow, scale) {
    if (frac <= 0) return null;
    const n = f.loop ? 96 : clamp(Math.ceil((f.angle * 180) / Math.PI / 1.5), 24, 240);
    const lift = clamp(f.angle * 0.14, 0.006, 0.14);
    const pts = [];
    const last = Math.ceil(n * frac);
    for (let i = 0; i <= last; i++) {
      const t = Math.min(i / n, frac);
      pts.push(projectLifted(f.interp(t), lift * Math.sin(Math.PI * t), scale));
    }
    if (C.wobble && !f.loop && pts.length > 2) {
      // Push each point sideways (across the line on screen). Short lines on screen wobble less,
      // so a short hop doesn't turn into a scribble when zoomed out.
      const w = wobbleFor(f);
      const a = projectLifted(f.interp(0), 0, scale), b = projectLifted(f.interp(1), 0, scale);
      const amp = C.wobble * ui * clamp(Math.hypot(b[0] - a[0], b[1] - a[1]) / 120, 0, 1);
      const ts = pts.map((_, i) => Math.min(i / n, frac));
      const out = pts.map((p, i) => {
        const q = pts[Math.max(0, i - 1)], r = pts[Math.min(pts.length - 1, i + 1)];
        const dx = r[0] - q[0], dy = r[1] - q[1], len = Math.hypot(dx, dy) || 1;
        const o = amp * w(ts[i]);
        return [p[0] - (dy / len) * o, p[1] + (dx / len) * o, p[2]];
      });
      pts.splice(0, pts.length, ...out);
    }

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = `rgba(${C.arc}, ${alpha})`;
    ctx.lineWidth = (1.2 + glow * 1.3) * ui;
    if (C.arcDash) {
      // Dashes show less ink than a solid line, so they are drawn bolder and more opaque, and the
      // finished route stays clearly visible in the final overview.
      ctx.strokeStyle = `rgba(${C.arc}, ${Math.min(1, 0.2 + alpha * 1.25)})`;
      ctx.setLineDash([6 * ui, 3 * ui]);
      ctx.lineCap = "butt";
      ctx.lineWidth = (1.9 + glow * 0.6) * ui;
    } else if (glow > 0) {
      ctx.shadowColor = `rgba(${C.arc}, ${0.8 * glow})`;
      ctx.shadowBlur = 14 * glow * ui;
    }
    ctx.beginPath();
    let pen = false;
    for (const [x, y, vis] of pts) {
      if (!vis) { pen = false; continue; }
      if (pen) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      pen = true;
    }
    ctx.stroke();

    // The "plane": a bright head on the arc while it is being drawn.
    const head = pts[pts.length - 1];
    if (frac < 1 && glow > 0 && head[2]) {
      ctx.setLineDash([]);
      ctx.fillStyle = C.head;
      if (!C.arcDash) {
        ctx.shadowColor = `rgba(${C.arc}, 1)`;
        ctx.shadowBlur = 16 * ui;
      }
      ctx.beginPath();
      ctx.arc(head[0], head[1], 3.5 * ui, 0, 2 * Math.PI);
      ctx.fill();
    }
    ctx.restore();
    return head;
  }

  function drawAirports(list, scale) {
    ctx.save();
    ctx.font = C.airportFont ? C.airportFont.replace("12px", `${12.5 * ui}px`) : `600 ${12 * ui}px system-ui, -apple-system, sans-serif`;
    ctx.textBaseline = "middle";
    for (const a of list) {
      if (geoDistance(a.coords, center) >= HALF_PI) continue;
      const [x, y] = projection(a.coords);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      ctx.fillStyle = a.showLabel ? C.airport : C.airportDim;
      ctx.beginPath();
      if (C.airportRing) {
        // A printed map's stop: an open circle, paper inside.
        ctx.arc(x, y, (a.showLabel ? 3.4 : 2.4) * ui, 0, 2 * Math.PI);
        ctx.fillStyle = C.bg;
        ctx.fill();
        ctx.lineWidth = 1.3 * ui;
        ctx.strokeStyle = a.showLabel ? C.airport : C.airportDim;
        ctx.stroke();
        ctx.fillStyle = a.showLabel ? C.airport : C.airportDim;
      } else {
        ctx.arc(x, y, (a.showLabel ? 3.2 : 2) * ui, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (a.showLabel) {
        const lx = a.labelLeft ? x - 8 * ui : x + 8 * ui;
        ctx.textAlign = a.labelLeft ? "right" : "left";
        ctx.lineWidth = 3 * ui;
        ctx.strokeStyle = C.labelHalo;
        ctx.strokeText(a.label, lx, y);
        ctx.fillText(a.label, lx, y);
      }
    }
    ctx.restore();
  }

  /**
   * view:     { center: [lon, lat], scale }
   * arcs:     [{ flight, frac 0..1, alpha 0..1, glow 0..1 }]
   * airports: [{ code, label, coords, showLabel: boolean }]
   * labels:   [{ flight, text: { route, meta, note }, side, alpha }]  drawn at the flight's arc head
   * top:      keep labels below this y (e.g. under a title bar)
   */
  function draw(view, arcs = [], airports = [], labels = [], top = 0) {
    const { cx, cy } = layout;
    const scale = view.scale;
    center = view.center;
    projection.scale(scale).translate([cx, cy]).rotate([-center[0], -center[1]]);

    const disc = () => { ctx.beginPath(); ctx.arc(cx, cy, scale, 0, 2 * Math.PI); };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (frame) {
      ctx.fillStyle = C.bg;
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.clearRect(0, 0, W, H);
    }

    // Atmosphere glow (only worth drawing when the limb is on screen).
    if (C.atmosphere && scale < Math.hypot(W, H)) {
      const g = ctx.createRadialGradient(cx, cy, scale * 0.97, cx, cy, scale * 1.2);
      g.addColorStop(0, `rgba(${C.atmosphere}, ${C.atmosphereAlpha})`);
      g.addColorStop(1, `rgba(${C.atmosphere}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.2, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Ocean
    const og = ctx.createRadialGradient(cx - scale * 0.35, cy - scale * 0.35, scale * 0.05, cx, cy, scale);
    og.addColorStop(0, C.oceanLight);
    og.addColorStop(1, C.oceanDark);
    ctx.fillStyle = og;
    disc();
    ctx.fill();

    // The grid and the countries, kept inside the globe's disc (see shapes.js).
    const reach = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
    const add = (shape) => { ctx.beginPath(); trace(ctx, shape, center, scale, cx, cy, reach); };
    ctx.save();
    disc();
    ctx.clip();
    add(graticule);
    ctx.strokeStyle = C.graticule;
    ctx.lineWidth = 0.6 * ui;
    // Video export draws the very faint grid twice (about twice as strong): video compression
    // would otherwise smooth it away while the camera moves and bring it back on still frames.
    for (let k = 0; k < (frame?.gridStrokes ?? 1); k++) ctx.stroke();

    const world = scale > layout.base * 2.2 && detailed ? detailed : coarse;
    if (world) {
      add(world.land);
      ctx.fillStyle = C.land;
      ctx.fill("evenodd");
      if (C.coast) {
        ctx.strokeStyle = C.coast;
        ctx.lineWidth = 0.8 * ui;
        ctx.stroke();
      }
      add(world.borders);
      ctx.strokeStyle = C.borders;
      ctx.lineWidth = 0.5 * ui;
      ctx.stroke();
    }
    ctx.restore();

    if (C.vignette || C.grain || C.rim) {
      ctx.save();
      disc();
      ctx.clip();
      if (C.vignette) {
        const v = ctx.createRadialGradient(cx, cy, scale * 0.55, cx, cy, scale);
        v.addColorStop(0, "rgba(0, 0, 0, 0)");
        v.addColorStop(1, C.vignette);
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, W, H);
      }
      const tile = C.grain && getGrainTile();
      if (tile) {
        ctx.globalAlpha = C.grain;
        ctx.fillStyle = ctx.createPattern(tile, "repeat");
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      if (C.rim) {
        disc();
        ctx.strokeStyle = C.rim;
        ctx.lineWidth = 1.4 * ui;
        ctx.stroke();
      }
    }

    const heads = new Map();
    for (const a of arcs) heads.set(a.flight, drawArc(a.flight, a.frac, a.alpha, a.glow, scale));
    drawAirports(airports, scale);
    const colors = { text: C.labelText, muted: C.labelMuted, halo: C.labelHalo, font: C.font };
    for (const l of labels) {
      const head = heads.get(l.flight);
      if (!head || !head[2]) continue; // not drawn yet, or behind the globe
      drawFlightLabel(ctx, { at: head, text: l.text, side: l.side, alpha: l.alpha, colors, ui, bounds: { W, H, top } });
    }
  }

  resize();
  return {
    resize,
    draw,
    fitScale,
    interpolateView,
    get layout() { return layout; },
    get ctx() { return ctx; },
    setTheme(name) { C = THEMES[name] ?? THEMES.dark; },
    setWorld(w) { coarse = prepareWorld(w); },
    setDetailedWorld(w) { detailed = prepareWorld(w); },
  };
}
