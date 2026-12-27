// @ts-nocheck: plain JS, like the globe
// What the map and the two games share: colours, small sums, drawing helpers, and the loop that runs a game while it is on screen.

// The colours are also in look.css, for the text and buttons: change both.
export const O = '#f97316',
  DEEP = '#e45f06',
  INK = '#24142b',
  PIT = '#33203c',
  W = '#fff',
  SOFT = '#ffd9b8';
export const FONT = 'Overpass,"Helvetica Neue",Arial,sans-serif';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  ease = t => t * t * (3 - 2 * t),
  mixn = (a, b, t) => a + (b - a) * t;
/** The reader's reduced-motion setting, read each time it is needed. */
export const still = typeof matchMedia === 'undefined' ? { matches: false } : matchMedia('(prefers-reduced-motion:reduce)');
/** A number between 0 and 1 that is always the same for the same n. */
export const rnd = n => {
  const q = Math.sin(n * 127.1) * 43758.5453;
  return q - Math.floor(q);
};

export const grad = (x, a, b, p, q, ...cs) => {
  const g = x.createLinearGradient(a, b, p, q);
  cs.forEach((t, i) => g.addColorStop(i / (cs.length - 1), t));
  return g;
};

export const shape = (x, f, fn) => {
  x.fillStyle = f;
  x.beginPath();
  fn(x);
  x.fill();
};

export const box = (x, f, a, b, w, h, r = 0) => {
  x.fillStyle = f;
  x.beginPath();
  r ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h);
  x.fill();
};
export const SLATE = x => grad(x, -60, 0, 90, 0, '#4a3357', '#6d4a6c');
export const rr = (x, a, b, w, h, r) => {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
  x.fill();
};

/** A carriage of 1896 from the side, its wheels at y. */
export function coach(x, cx0, y, s, lit) {
  const R = (f, a, b, w, h, r) => {
      x.fillStyle = f;
      rr(x, cx0 + a * s, y + b * s, w * s, h * s, r * s);
    },
    g = (a, b, p, q) => {
      const t = x.createLinearGradient(0, y + a * s, 0, y + b * s);
      t.addColorStop(0, p);
      t.addColorStop(1, q);
      return t;
    };
  R('#33203d', -72, -14, 144, 6, 3);
  for (const k of [-62, -44, 44, 62]) {
    x.fillStyle = '#2a1a33';
    x.beginPath();
    x.arc(cx0 + k * s, y - 7 * s, 7.5 * s, 0, 7);
    x.fill();
    x.fillStyle = '#8d7a96';
    x.beginPath();
    x.arc(cx0 + k * s, y - 7 * s, 3 * s, 0, 7);
    x.fill();
  }
  R(g(-66, -34, '#fff0d6', '#e2c79c'), -86, -66, 172, 34, 5);
  R(g(-38, -10, '#a83a45', '#6d232c'), -87, -37, 174, 27, 6);
  R('#ffc98a', -72, -26, 144, 2, 1);
  R('#ffc98a', -72, -18, 144, 1.2, 0.6);
  x.fillStyle = g(-84, -62, '#a34550', '#5c1d27');
  x.beginPath();
  x.moveTo(cx0 - 92 * s, y - 62 * s);
  x.quadraticCurveTo(cx0 - 90 * s, y - 71 * s, cx0 - 70 * s, y - 72 * s);
  x.quadraticCurveTo(cx0, y - 76 * s, cx0 + 70 * s, y - 72 * s);
  x.quadraticCurveTo(cx0 + 90 * s, y - 71 * s, cx0 + 92 * s, y - 62 * s);
  x.closePath();
  x.fill();
  R('#e2c79c', -91, -63.5, 182, 2.5, 1.2);
  for (let i = 0; i < 6; i++) {
    const a = -67 + i * 23;
    R(lit ? g(-60, -40, '#fff3c4', '#ffc261') : '#5b4a63', a, -59, 19, 20, 5);
    if (lit && i !== 2) {
      x.fillStyle = '#8a4a4a';
      x.beginPath();
      x.arc(cx0 + (a + 9 + (i % 2) * 2) * s, y - 48 * s, 3.2 * s, 0, 7);
      x.fill();
      x.beginPath();
      x.arc(cx0 + (a + 9 + (i % 2) * 2) * s, y - 39 * s, 6 * s, Math.PI, 0);
      x.fill();
      x.fillStyle = '#4a2a42';
      rr(x, cx0 + (a + 5 + (i % 2) * 2) * s, y - 51.5 * s, 8 * s, 2 * s, s);
    }
  }
  for (const a of [-85, 74]) {
    R('#7a4a3a', a, -60, 11, 48, 3);
    R(lit ? '#ffd98c' : '#5b4a63', a + 2.5, -57, 6, 17, 2.5);
    R('#ffc98a', a + (a < 0 ? 8.2 : 1.2), -34, 1.5, 5, 0.7);
  }
}

/** A passer-by, standing at 0,0; sd picks the clothes. */
export function personArt(x, w, sd) {
  const lady = sd % 2,
    col = ['#4a3a63', '#7a2f3b', '#2f5a60', '#5a3636'][sd % 4];
  if (lady) {
    shape(x, col, x => {
      x.moveTo(-1.6, -14);
      x.quadraticCurveTo(-2, -8, -5, 2);
      x.lineTo(5, 2);
      x.quadraticCurveTo(2, -8, 1.6, -14);
    });
    shape(x, col, x => x.ellipse(0, -13, 2.6, 3.4, 0, 0, 7));
  } else {
    box(x, '#2d1a30', -2.4, -9, 2, 11, 0.6);
    box(x, '#2d1a30', 0.5, -9, 2, 11, 0.6);
    box(x, col, -3, -17, 6, 10.5, 2.2);
  }
  shape(x, '#f0b98d', x => x.arc(0, -18.6, 2, 0, 7));
  if (lady)
    shape(x, '#33203d', x => {
      x.ellipse(0, -20, 4, 1.2, -0.1, 0, 7);
      x.ellipse(-0.4, -21, 2, 1.6, 0, 0, 7);
    });
  else {
    box(x, '#2d1a30', -3, -20.6, 6, 1.2, 0.6);
    box(x, '#2d1a30', -1.9, sd % 3 ? -22.5 : -25, 3.8, sd % 3 ? 2.5 : 5, 0.9);
  }
}

/** Runs a game on a canvas while it is on screen: step(seconds, g) moves it, paint(g) draws it. Returns a function that stops it. */
export function game(c, step, paint) {
  const g = { c, x: c.getContext('2d'), w: 0, h: 0, d: 1 };
  let on = false,
    run = false,
    last = 0;
  const draw = () => {
    g.x.setTransform(g.d, 0, 0, g.d, 0, 0);
    paint(g);
  };
  const size = () => {
    const r = c.getBoundingClientRect();
    g.d = Math.min(devicePixelRatio || 1, 2);
    g.w = r.width;
    g.h = r.height;
    c.width = r.width * g.d;
    c.height = r.height * g.d;
    if (g.w) draw();
  };
  const loop = n => {
    if (!on) {
      run = false;
      return;
    }
    const dt = Math.min(0.04, last ? (n - last) / 1000 : 0.016);
    last = n;
    step(dt, g);
    draw();
    requestAnimationFrame(loop);
  };
  const seen = new IntersectionObserver(e => {
    on = e.at(-1).isIntersecting;
    if (on && !run) {
      run = true;
      last = 0;
      requestAnimationFrame(loop);
    }
  });
  const sized = new ResizeObserver(size);
  size();
  sized.observe(c);
  seen.observe(c);
  return () => {
    on = false;
    seen.disconnect();
    sized.disconnect();
  };
}
