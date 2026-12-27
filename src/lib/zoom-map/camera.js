// @ts-nocheck: plain JS, like the globe
// How the camera moves from one view of the map to the next. A view is x, y (centre) and w (width), in Mercator 0..1.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
// the pace of a flight: speeds up and slows down gently at the ends, steady in between
const E = .25;
export const glide = t => t < E ? t * t / (2 * E * (1 - E)) : t > 1 - E ? 1 - (1 - t) * (1 - t) / (2 * E * (1 - E)) : (t - E / 2) / (1 - E);

// Smooth zoom path (van Wijk & Nuij): pull back, travel, dive
export function fly(a, b, t) {
  const R = 1.25, dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, d = Math.sqrt(d2);
  if (d < 1e-9 || d < a.w * 1e-4) return { x: a.x + dx * t, y: a.y + dy * t, w: a.w * Math.pow(b.w / a.w, t) };
  const r2 = R * R, b0 = (b.w * b.w - a.w * a.w + r2 * r2 * d2) / (2 * a.w * r2 * d), b1 = (b.w * b.w - a.w * a.w - r2 * r2 * d2) / (2 * b.w * r2 * d);
  const r0 = -Math.asinh(b0), r1 = -Math.asinh(b1), S = (r1 - r0) / R, s = S * t, c0 = Math.cosh(r0);
  const u = a.w / (r2 * d) * (c0 * Math.tanh(R * s + r0) - Math.sinh(r0));
  return { x: a.x + u * dx, y: a.y + u * dy, w: a.w * c0 / Math.cosh(R * s + r0) };
}
