// @ts-nocheck: plain JS, like the globe
// The map behind the text. Scrolling drives it: `keys` says what it shows at each card (.step), in the same order.
import { DEEP, FONT, INK, O, SOFT, W, box, clamp, ease, mixn, still } from './draw.js';
import { CX, CY, PLANS, RV, ST, pt, s, spline } from './plans.js';
import { early, later } from './ridership';

/** Height of the strip in which the opening text fades out below the map, in px. */
const FADE = 40;
/** When the map stands above the cards rather than beside them: on phones and upright tablets. look.css has the same line. */
const ABOVE = '(max-width:760px),(max-width:1100px) and (orientation:portrait)';

/** The loop has 14 points per station. It opens at the bottom, between Shields Road and Kinning Park, to become the chart's curve. */
const CUT = 8.5 * 14;
const YEARS = [...early, ...later].map(([year, n]) => [year + 0.5, n, year]);
const CLOSED = [1977.39, 1980.29]; // 21 May 1977 to 16 April 1980
const SHUT = [early.at(-1)[0] + 0.5, later[0][0] + 0.5]; // no figures in between
/** The curve with as many points as the loop, `n`. They are evenly spread, but every year with a figure has one of them. */
const curve = n => {
  const from = YEARS[0][0],
    step = (YEARS.at(-1)[0] - from) / (n - 1);
  const at = Array.from({ length: n }, (_, i) => from + i * step);
  YEARS.forEach(([x]) => (at[Math.round((x - from) / step)] = x));
  return at.map(x => {
    const j = Math.max(1, YEARS.findIndex(q => q[0] >= x)),
      [a, b] = [YEARS[j - 1], YEARS[j]];
    return [x, mixn(a[1], b[1], (x - a[0]) / (b[0] - a[0]))];
  });
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {HTMLElement} main the element with the cards
 * @param {string} picture address of the map of 1896
 */
export function createMap(canvas, main, picture) {
  const steps = [...main.querySelectorAll('.step')],
    games = [...main.querySelectorAll('.play')],
    hero = steps[0].firstElementChild;
  // where the opening text starts, the line under the map at which it fades out (phones only), and the scroll positions at which a game covers the map
  let heroTop = 0,
    edge = 0,
    covers = [];
  const loop = (z = 1) => ({ x: CX, y: CY, w: 330 * z, h: 330 * z });
  const EAST = { x: 950, y: 455, w: 640, h: 420 };
  const D = s('Govan').map((v, i) => mixn(v, s('Ibrox')[i], 0.42)),
    PW = pt(55.84915, -4.27166);
  const HIT = s('St Enoch').map((v, i) => (v + s('Bridge Street')[i]) / 2); // the crash of 1896, under the Clyde
  const FULL = { ...loop(1.12), m: 1, riv: 1 };
  // the engineers' map of 1896, fitted to today's stations: where a pixel of the picture lies on ours
  const M = [(0.457574 * 743) / 1230, (0.063481 * 743) / 1230, (-0.086496 * 590) / 977, (0.480306 * 590) / 977],
    OX = 0.45757 * 392 - 0.0865 * 99 + 461.21802,
    OY = 0.06348 * 392 + 0.48031 * 99 + 151.77025;
  // the view that just holds everything written on it (its corners are empty, so it can come a little closer)
  const [ox, oy] = [0, 1].map(j => [50, 1190].flatMap(x => [145, 970].map(y => [OX, OY][j] + x * M[j] + y * M[j + 2])));
  const mid = q => (Math.min(...q) + Math.max(...q)) / 2,
    span = q => Math.max(...q) - Math.min(...q);
  const ORIGINAL = { x: mid(ox), y: mid(oy), w: span(ox) * 0.92, h: span(oy) * 0.92, m: 1, riv: 1 };
  const LOOP = span(ST.map(q => q.p[0])); // how wide the loop is
  const keys = [
    { ...loop(), m: 0 },
    { ...FULL, nm: 1 },
    { ...ORIGINAL, over: 1 },
    { ...FULL, nm: 1 },
    { ...FULL, cab: 1, pw: 1 },
    { x: HIT[0], y: HIT[1], w: 170, h: 170, m: 1, riv: 1, nm: 1, hit: 1 },
    { ...FULL },
    { ...FULL },
    { x: D[0] + 25, y: D[1], w: 120, h: 120, m: 1, riv: 1, dep: 1, nm: 1, old: 0.6 },
    { ...FULL },
    { ...FULL },
    ...[1, 2, 3, 4, 5, 6].map(p => ({ m: 1, riv: 1, gh: 1, p })),
    { ...EAST, m: 1, riv: 1, east: 'new' },
    { ...EAST, m: 1, riv: 1, east: 'gone' }, // the East End Circle, 2007
    { x: 760, y: 410, w: 1520, h: 1130, m: 1, riv: 1, all: 1 },
    { ...loop(1.12), m: 1, plot: 1 }, // passengers a year
    { ...loop(), m: 0, eyes: 1 }
  ];
  const FIRST = keys.findIndex(k => k.p === 1);
  keys.forEach(k => {
    if (!k.p) return;
    let x0 = CX - 130,
      x1 = CX + 130,
      y0 = CY - 120,
      y1 = CY + 120;
    PLANS[k.p].s.flat().forEach(([x, y]) => {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    });
    Object.assign(k, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: (x1 - x0) * 1.24 + 60, h: (y1 - y0) * 1.16 + 60 });
  });
  const old = new Image();
  old.onload = () => wake();
  old.src = picture;
  const cx = canvas.getContext('2d');
  let VW = 0,
    VH = 0,
    small = false, // the cards come up from below, not beside the map (see ABOVE)
    tiny = false, // little room: smaller names
    room = 0, // beside the cards: the zoom at which the names left and right of the loop still fit
    top = 0,
    dpr = 1,
    free,
    marks = [],
    P = 0,
    goal = 0,
    lap = 0,
    finger = null, // where the chart is pointed at, in px from the left
    gone = false;
  const above = matchMedia(ABOVE);
  function size() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    VW = r.width;
    VH = r.height;
    top = r.top;
    canvas.width = VW * dpr;
    canvas.height = VH * dpr;
    // the map keeps clear of the cards: above them on phones and upright tablets, to their right elsewhere; `top` is the height of the site's header
    const vh = innerHeight - top;
    small = above.matches;
    tiny = small || VW < 1100;
    free = small ? { x: 8, y: 14, w: VW - 16, h: vh * 0.47 } : { x: Math.min(VW * 0.05 + 420, VW * 0.5 + 12), y: 20, w: 0, h: vh - 40 };
    if (!small) free.w = VW - free.x - 24;
    room = small ? Infinity : (free.w - (tiny ? 180 : 185)) / LOOP;
    measure();
  }
  /** The scroll position at which each card is in its place: the middle of the window, or near the bottom on phones. */
  function measure() {
    const vh = innerHeight - top;
    marks = steps.map((q, i) => {
      const c = q.firstElementChild.getBoundingClientRect(),
        mid = c.top + scrollY + c.height / 2;
      return i ? mid - (small ? Math.max(innerHeight - c.height / 2 - 14, top + vh * 0.5) : top + vh * 0.5) : 0;
    });
    heroTop = hero.getBoundingClientRect().top + scrollY;
    edge = small ? Math.min(top + free.y + free.h, heroTop - FADE) : 0;
    covers = games.map(q => {
      const r = q.getBoundingClientRect();
      return [r.top + scrollY - top, r.bottom + scrollY - innerHeight];
    });
    aim();
  }
  function aim() {
    const y = scrollY,
      cut = edge - (heroTop - y); // how much of the opening text has passed the line
    hero.style.maskImage = edge && cut > -FADE ? `linear-gradient(transparent ${cut}px, #000 ${cut + FADE}px)` : '';
    let i = 0;
    while (i < marks.length - 2 && y >= marks[i + 1]) i++;
    goal = i + clamp((y - marks[i]) / (marks[i + 1] - marks[i]));
    const max = document.documentElement.scrollHeight - innerHeight;
    lap = max > 0 ? clamp(y / max) : 0;
    wake();
  }
  let busy = 0,
    last = 0,
    LP = 0;
  function wake() {
    if (!busy) {
      busy = 1;
      last = 0;
      requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    if (gone) return;
    const dt = Math.min(50, last ? now - last : 16);
    last = now;
    if (covers.some(([from, to]) => scrollY >= from && scrollY <= to)) {
      // nothing to see: be in the right place when the map comes back, and rest until the next scroll
      P = goal;
      LP = lap;
      busy = 0;
      return;
    }
    const k = still.matches ? 1 : 1 - Math.exp(-dt / 120);
    P += (goal - P) * k;
    LP += (lap - LP) * k;
    if (Math.abs(goal - P) < 0.0005) P = goal;
    if (Math.abs(lap - LP) < 0.00005) LP = lap;
    const live = draw(now);
    if (P !== goal || LP !== lap || live) requestAnimationFrame(tick);
    else busy = 0;
  }
  const val = (n, a, b, t) => mixn(a[n] || 0, b[n] || 0, t);
  function draw(now) {
    const i = Math.min(keys.length - 2, Math.floor(P)),
      a = keys[i],
      b = keys[i + 1],
      f = P - i,
      t = still.matches ? +(f > 0.5) : ease(clamp((f - 0.12) / 0.76));
    const v = n => val(n, a, b, t);
    let live = false;
    const gh = v('gh');
    const named = q => q.nm && !q.dep && !q.hit,
      tight = q => (small && q.nm && !q.dep ? 1.36 : 1),
      fit = q => Math.min(free.w / q.w / tight(q), free.h / q.h),
      sc = q => (named(q) ? Math.min(fit(q), room) : fit(q)),
      // the longest name is on the right, so the loop moves left where there is little room
      left = q => (small ? (q.nm && !q.dep ? 26 : 0) : named(q) ? clamp((LOOP * sc(q)) / 2 + (tiny ? 135 : 145) - free.w / 2 - 18, 0, 30) : 0),
      z = Math.exp(mixn(Math.log(sc(a)), Math.log(sc(b)), t)),
      px = mixn(a.x, b.x, t),
      py = mixn(a.y, b.y, t);
    const X = x => (x - px) * z + free.x + free.w / 2 - mixn(left(a), left(b), t),
      Y = y => (y - py) * z + free.y + free.h / 2,
      m = v('m');
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.globalAlpha = 1;
    cx.fillStyle = O;
    cx.fillRect(0, 0, VW, VH);
    cx.lineJoin = cx.lineCap = 'round';
    const line = (Q, w, c, al = 1, dash, off) => {
      if (al <= 0) return;
      cx.globalAlpha = al;
      cx.strokeStyle = c;
      cx.lineWidth = w;
      cx.setLineDash(dash || []);
      cx.lineDashOffset = off || 0;
      cx.beginPath();
      Q.forEach((q, j) => (j ? cx.lineTo(X(q[0]), Y(q[1])) : cx.moveTo(X(q[0]), Y(q[1]))));
      cx.stroke();
      cx.setLineDash([]);
      cx.globalAlpha = 1;
    };
    const text = (s, x, y, sz, al, align = 'center', c = INK, halo = O) => {
      if (al <= 0.02) return;
      cx.globalAlpha = al;
      cx.font = '800 ' + sz + 'px ' + FONT;
      cx.textAlign = align;
      cx.textBaseline = 'middle';
      if (halo) {
        cx.lineWidth = 5;
        cx.strokeStyle = halo;
        cx.strokeText(s, x, y);
      }
      cx.fillStyle = c;
      cx.fillText(s, x, y);
      cx.globalAlpha = 1;
    };
    line(RV, Math.max(5, 13 * z), DEEP, v('riv'));
    if (v('riv') > 0.3 && z > 0.9 && !v('dep') && v('over') < 0.1)
      text('River Clyde', X(735), Y(447), 13, (v('riv') - 0.3) * 1.4 * (1 - gh), 'center', INK, DEEP);
    // unbuilt plans
    const reveal = (Q, p) => {
        const n = Q.length - 1,
          e = n * p,
          k = Math.floor(e),
          o = Q.slice(0, k + 1);
        if (k < n) {
          const u = e - k;
          o.push([mixn(Q[k][0], Q[k + 1][0], u), mixn(Q[k][1], Q[k + 1][1], u)]);
        }
        return o;
      };
    const stop = (x, y, al, rr = 5) => {
      cx.globalAlpha = al;
      cx.fillStyle = W;
      cx.strokeStyle = INK;
      cx.lineWidth = 3;
      cx.beginPath();
      cx.arc(X(x), Y(y), rr, 0, 7);
      cx.fill();
      cx.stroke();
      cx.globalAlpha = 1;
    };
    const label = (n, x, y, al) => {
      const lx = X(x),
        w = n.length * 4.2 + 6;
      text(n, clamp(lx, free.x + w, free.x + free.w - w), Y(y) + (y < CY ? -16 : 17), 14, al);
    };
    const drawing = al => {
      if (!old.naturalWidth || al <= 0) return;
      cx.save();
      cx.globalAlpha = al * 0.9;
      cx.setTransform(dpr * z * M[0], dpr * z * M[1], dpr * z * M[2], dpr * z * M[3], dpr * X(OX), dpr * Y(OY));
      // more than once, because its lines are thin; without the last few pixels, the edge of the scan
      for (let n = small ? 3 : 2; n > 0; n--) cx.drawImage(old, 0, 0, 1222, old.height, 0, 0, 1222, old.height);
      cx.restore();
    };
    const al0 = b.plot ? clamp(1 - t * 4) : v('all'); // the plans are gone before the loop opens far
    drawing(v('old'));
    for (let j = 1; j < PLANS.length; j++) {
      const rel = P - (FIRST + j - 1);
      if (rel <= -1 && !al0) continue;
      const inn = rel >= 0 ? 1 : still.matches ? +(rel > -0.5) : ease(clamp((rel + 0.8) / 0.72)),
        out = rel <= 0 ? 0 : rel >= 1 ? 1 : t,
        pl = PLANS[j],
        vis = P < FIRST + 6 ? 1 : P < FIRST + 8 ? 0.55 : i === FIRST + 7 ? 1 : al0;
      if (inn <= 0) continue;
      const solid = Math.max(1 - out, al0),
        scar = out * (1 - al0) * vis;
      pl.s.forEach(q => {
        if (scar > 0.02) line(q, 2.5, INK, scar * 0.4, [5, 7]);
        if (solid > 0.02) {
          const e = reveal(q, inn);
          line(e, 11, W, solid);
          line(e, 6, INK, solid);
        }
      });
      if (solid > 0.02 && inn > 0.75)
        pl.l.forEach(([n, x, y]) => {
          const h = (inn - 0.75) * 4 * (al0 > 0 ? al0 : 1 - out);
          stop(x, y, h, al0 > 0 ? 3.5 : 5);
          if (!al0 || ['Duntocher', 'Paisley', 'Barrhead', 'Drumchapel', 'Castlemilk', 'Robroyston', 'Queenslie', 'Glasgow Airport'].includes(n))
            label(n, x, y, h);
        });
    }
    if (a.east || b.east) {
      // it draws itself in, then turns into a dashed line, and that fades out with the next card
      const q = PLANS[6].s[0],
        coming = b.east === 'new',
        going = a.east === 'new',
        whole = coming || (going && t < 0.4),
        al = coming ? clamp(t * 2) : going ? mixn(1, 0.35, t) : 0.35 * (1 - t),
        e = reveal(q, coming ? ease(clamp(t * 1.2 - 0.2)) : 1);
      if (whole) line(e, 11, W, al);
      line(e, 6, INK, al, whole ? null : [7, 9]);
      if (coming || going)
        [
          ['St Mungo’s', 965, 385],
          ['Onslow', 1060, 405],
          ['Duke Street', 1095, 425, 1],
          ['Celtic Park', 1135, 500],
          ['Dalmarnock', 1080, 575],
          ['Newhall', 1010, 570],
          ['Gorbals', 915, 525]
        ].forEach(([n, x, y, d]) => {
          const h = coming ? clamp(t * 3 - 2) : 1 - t;
          stop(x, y, h, 4);
          cx.globalAlpha = 1;
          const r = x > 1020;
          text(n, X(x) + (r ? 10 : 0), Y(y) + (r ? (d ? 8 : n === 'Onslow' ? -9 : 0) : y < 450 ? -15 : 16), 13, h, r ? 'left' : 'center');
        });
    }
    // the chart: where its years and numbers lie on the screen
    const p = v('plot'),
      ink = clamp(p * 3 - 2), // its axes and words come last and go first
      gw = Math.min(free.w - (small ? 56 : 90), 820),
      gh2 = Math.min(free.h - (small ? 78 : 110), gw * (small ? 0.8 : 0.62)),
      gx = free.x + (small ? 46 : 62) + Math.max(0, (free.w - (small ? 56 : 90) - gw) / 2),
      gy = free.y + (small ? 26 : (free.h - gh2) / 2 - 10),
      GX = year => gx + ((year - 1896) / (2028 - 1896)) * gw,
      GY = n => gy + gh2 * (1 - n / 40);
    // the loop: two tunnels
    const C = ST.map(q => [mixn(q.c[0], q.p[0], m), mixn(q.c[1], q.p[1], m)]),
      Q = spline(C, true),
      T = p > 0 ? curve(Q.length) : null,
      ahead = j => (j - CUT + Q.length) % Q.length, // how far along the curve a point of the loop ends up
      lw = clamp(5.2 * z, 3, 11);
    if (p > 0) {
      const x0 = X(0),
        y0 = Y(0);
      Q.forEach((q, j) => {
        const [year, n] = T[ahead(j)];
        Q[j] = [mixn(q[0], (GX(year) - x0) / z, p), mixn(q[1], (GY(n) - y0) / z, p)];
      });
      C.forEach((c, j) => (C[j] = Q[j * 14]));
    }
    const N = Q.length,
      nor = Q.map((q, j) => {
        const u = Q[(j + N - 1) % N],
          w = Q[(j + 1) % N],
          dx = w[0] - u[0],
          dy = w[1] - u[1],
          l = Math.hypot(dx, dy) || 1;
        return [dy / l, -dx / l];
      }),
      o = ((lw * 0.62) / z) * (1 - p); // the two tunnels become one line
    const ring = k => {
      const r = Q.map((q, j) => [q[0] + nor[j][0] * k * o, q[1] + nor[j][1] * k * o]);
      r.push(r[0]);
      return r;
    };
    /** One of the tunnels, or the curve with a gap where there are no figures. */
    const tunnel = (r, w, c, al = 1) => {
      if (!p) return line(r, w, c, al);
      const q = T.map((_, k) => r[(k + CUT) % N]),
        [i0, i1] = SHUT.map(year => T.findIndex(g => g[0] === year));
      line(q.slice(0, i0 + 1), w, c, al);
      line(q.slice(i0, i1 + 1), w, c, al * clamp(1 - p * 1.6));
      line(q.slice(i1), w, c, al);
    };
    if (ink > 0) chart(ink);
    const outer = ring(1),
      inner = ring(-1);
    tunnel(outer, mixn(lw, small ? 7 : 10, p), W);
    // under the drawing of 1896 the dark tunnel turns pale, so that the ink stays readable
    const over = v('over');
    line(inner, lw, SOFT, over);
    tunnel(inner, mixn(lw, small ? 3 : 4.5, p), INK, 1 - over);
    if (ink > 0) point(ink);
    const cab = v('cab');
    if (cab > 0) {
      const go = still.matches ? 0 : now / 28;
      line(outer, Math.max(2, lw * 0.32), O, cab, [8, 8], -go);
      line(inner, Math.max(2, lw * 0.32), O, cab, [8, 8], go);
      if (!still.matches) live = true;
      const x = X(PW[0]),
        y = Y(PW[1]) + 30;
      cx.globalAlpha = cab;
      cx.fillStyle = INK;
      cx.fillRect(x - 15, y - 8, 30, 18);
      cx.fillRect(x + 5, y - 26, 7, 20);
      if (!still.matches)
        for (let j = 0; j < 3; j++) {
          const u = (now / 1600 + j / 3) % 1;
          cx.globalAlpha = cab * (1 - u) * 0.7;
          cx.fillStyle = W;
          cx.beginPath();
          cx.arc(x + 8 + u * 16, y - 30 - u * 24, 3 + u * 7, 0, 7);
          cx.fill();
        }
      cx.globalAlpha = 1;
      text('Steam engines', x, y + 24, 13, cab);
    }
    const nm = v('nm');
    if (p < 1) C.forEach((c, j) => {
      cx.globalAlpha = clamp(1 - p * 2);
      const x = X(c[0]),
        y = Y(c[1]),
        rr = clamp(4 * z, 3, 8);
      cx.fillStyle = W;
      cx.strokeStyle = INK;
      cx.lineWidth = clamp(1.8 * z, 1.5, 3);
      cx.beginPath();
      cx.arc(x, y, rr, 0, 7);
      cx.fill();
      cx.stroke();
      cx.globalAlpha = 1;
      if (nm > 0) {
        const ang = Math.atan2(c[1] - CY, c[0] - CX),
          ca = Math.cos(ang),
          sa = Math.sin(ang),
          al = ca > 0.35 ? 'left' : ca < -0.35 ? 'right' : 'center',
          dep = v('dep');
        if (!dep || ['Govan', 'Ibrox'].includes(ST[j].n)) {
          const sz = tiny ? 13 : 15,
            tx = x + ca * (rr + lw + 6);
          // a name that would run under a card fades out instead
          cx.font = '800 ' + sz + 'px ' + FONT;
          const start = tx - cx.measureText(ST[j].n).width * { left: 0, center: 0.5, right: 1 }[al],
            seen = small ? 1 : clamp((start - free.x + 17) / 6);
          text(
            ST[j].n,
            tx,
            y + sa * (rr + lw + 10) + (tiny && !dep ? { 'Shields Road': 14, Kelvinhall: -9, Partick: 5 }[ST[j].n] || 0 : 0),
            sz,
            nm * seen,
            al
          );
        }
      }
    });
    const dep = v('dep');
    if (dep > 0) {
      const x = X(D[0]),
        y = Y(D[1]);
      cx.globalAlpha = dep;
      cx.fillStyle = INK;
      cx.fillRect(x - 34, y - 24, 68, 48);
      cx.fillStyle = W;
      cx.fillRect(x - 22, y - 6, 44, 12);
      cx.globalAlpha = 1;
      text('Car shed', x + 44, y, 15, dep, 'left');
    }
    const hit = v('hit');
    if (hit > 0) {
      const x = X(HIT[0]),
        y = Y(HIT[1]);
      cx.globalAlpha = hit;
      cx.strokeStyle = INK;
      cx.lineWidth = 6;
      cx.lineCap = 'round';
      cx.beginPath();
      for (const d of [-1, 1]) {
        cx.moveTo(x - 13, y - 13 * d);
        cx.lineTo(x + 13, y + 13 * d);
      }
      cx.stroke();
      cx.globalAlpha = 1;
      text('The crash', x + 30, y, 15, hit, 'left');
    }
    // train rides once round over the whole story
    if (v('dep') < 0.5 && p < 0.5) {
      const u = ((LP * 3 + 4 / 15) % 1) * N;
      for (let k = 1; k >= 0; k--) {
        const e = (u - k * N * 0.034 + N) % N,
          j = Math.floor(e),
          w = e - j,
          q = outer[j],
          r = outer[(j + 1) % N];
        const x = X(mixn(q[0], r[0], w)),
          y = Y(mixn(q[1], r[1], w));
        cx.save();
        cx.globalAlpha = 1 - p * 2;
        cx.translate(x, y);
        cx.rotate(Math.atan2(r[1] - q[1], r[0] - q[0]));
        const h = clamp(9 * z, 9, 20),
          l = h * 1.75;
        cx.fillStyle = INK;
        cx.beginPath();
        cx.roundRect(-l / 2 - 2, -h / 2 - 2, l + 4, h + 4, 4);
        cx.fill();
        cx.fillStyle = (b.eyes && t > 0.5) || a.eyes ? SOFT : O;
        cx.beginPath();
        cx.roundRect(-l / 2, -h / 2, l, h, 3);
        cx.fill();
        cx.fillStyle = INK;
        for (let g = -1; g < 2; g++) cx.fillRect(g * l * 0.28 - l * 0.08, -h * 0.22, l * 0.16, h * 0.44);
        cx.restore();
      }
    }
    drawing(over);
    return live;

    function word(s, x, y, al, align = 'center', bold = false) {
      cx.globalAlpha = al;
      cx.font = (bold ? '800 ' : '600 ') + (tiny ? 13 : 15) + 'px ' + FONT;
      cx.textAlign = align;
      cx.textBaseline = 'middle';
      cx.fillStyle = INK;
      cx.fillText(s, x, y);
      cx.globalAlpha = 1;
    }
    /** The chart around the curve: the area below it, both axes and the words. */
    function chart(al) {
      const base = GY(0),
        area = q => {
          cx.beginPath();
          cx.moveTo(GX(q[0][0]), base);
          q.forEach(([year, n]) => cx.lineTo(GX(year), GY(n)));
          cx.lineTo(GX(q.at(-1)[0]), base);
          cx.fill();
        };
      cx.globalAlpha = al * 0.28;
      cx.fillStyle = W;
      area(YEARS.slice(0, early.length));
      area(YEARS.slice(early.length));
      box(cx, INK, GX(CLOSED[0]), GY(30), GX(CLOSED[1]) - GX(CLOSED[0]), base - GY(30));
      cx.lineWidth = 1;
      cx.strokeStyle = INK;
      for (let n = 0; n <= 40; n += 10) {
        cx.globalAlpha = al * (n ? 0.22 : 0.7);
        cx.beginPath();
        cx.moveTo(gx, GY(n));
        cx.lineTo(gx + gw, GY(n));
        cx.stroke();
        word(n, gx - 9, GY(n), al, 'right');
      }
      for (let year = 1900; year <= 2020; year += gw < 420 ? 40 : 20) word(year, GX(year), base + 17, al);
      word('Year', gx + gw / 2, base + (small ? 37 : 42), al);
      cx.save();
      cx.translate(gx - (small ? 36 : 46), gy + gh2 / 2);
      cx.rotate(-Math.PI / 2);
      word('Passengers per year (millions)', 0, 0, al);
      cx.restore();
      word('37 million in 1949/50', GX(1949.5) + 12, GY(37.3) - 2, al, 'left', true);
      const h = tiny ? 16 : 19,
        ly = GY(26);
      word('Closed for the', GX(CLOSED[1]) + 8, ly, al, 'left', true);
      word('rebuild, 1977–80', GX(CLOSED[1]) + 8, ly + h, al, 'left', true);
      word('Pandemic', GX(2020.5) - 12, GY(2.5), al, 'right', true);
    }
    /** The year that is pointed at, with its figure above the chart. */
    function point(al) {
      if (finger === null || finger < gx - 10 || finger > gx + gw + 10) return;
      const [x, n, year] = YEARS.reduce((a, b) => (Math.abs(GX(b[0]) - finger) < Math.abs(GX(a[0]) - finger) ? b : a));
      cx.globalAlpha = al;
      cx.fillStyle = INK;
      cx.strokeStyle = W;
      cx.lineWidth = 3;
      cx.beginPath();
      cx.arc(GX(x), GY(n), 7, 0, 7);
      cx.fill();
      cx.stroke();
      const name = `${year}/${year % 100 === 99 ? year + 1 : String(year + 1).slice(2)}:`;
      word(`${name} ${year === 1976 ? 'about 10' : n.toFixed(1)} million passengers`, gx + gw, gy - 15, al, 'right', true);
    }
  }

  const off = new AbortController(),
    { signal } = off;
  let wide = innerWidth;
  addEventListener('scroll', aim, { passive: true, signal });
  const touch = e => {
    finger = e.type === 'pointerleave' ? null : e.clientX - canvas.getBoundingClientRect().left;
    if (keys[Math.round(P)].plot) wake();
  };
  for (const on of ['pointermove', 'pointerdown', 'pointerleave']) canvas.addEventListener(on, touch, { signal });
  // on phones the height changes all the time, as the browser's bars come and go
  addEventListener(
    'resize',
    () => {
      if (innerWidth !== wide || !small || !above.matches) {
        wide = innerWidth;
        size();
      }
    },
    { signal }
  );
  const grown = new ResizeObserver(() => measure());
  size();
  grown.observe(main);
  document.fonts.ready.then(() => {
    if (!gone) size();
  });
  return () => {
    gone = true;
    off.abort();
    grown.disconnect();
  };
}
