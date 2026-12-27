// @ts-nocheck: plain JS, like the globe
// The first game: driving a cable-hauled train. Three shifts, each harder than the last.
import { FONT, INK, O, PIT, box, clamp, coach, ease, game, grad, personArt, rnd, rr, shape, still } from './draw.js';
import { prepare, put } from './city.js';

/** len: how far to the next station; win: how far off the mark still counts; clock: seconds. */
const LEGS = [
  {
    n: '1 of 3: the smooth stop',
    t: 'Hold Grip to clamp onto the moving cable and Brake to slow down. Do either too hard and the passengers fall over. Reach Govan inside 18 seconds and line the doors up with the orange mark.',
    from: 'Ibrox',
    to: 'Govan',
    len: 1250,
    win: 24,
    clock: 18
  },
  {
    n: '2 of 3: under the Clyde',
    t: 'On opening night, one train ran into another under the Clyde. Now it’s your turn: there’s a train ahead of you in the dark, and another one behind. Match the speed of the one ahead as it slows, stops and starts. Then pull in at Partick.',
    from: 'Govan',
    to: 'Partick',
    len: 2750,
    win: 34,
    clock: 55
  },
  {
    n: '3 of 3: no brakes',
    t: 'Your brakes have failed. You can only grip and let go, then roll. The track climbs into Kelvinhall, so pick your moment. A flag marks where you last let go.',
    from: 'Partick',
    to: 'Kelvinhall',
    len: 1650,
    win: 42,
    clock: 30
  }
];
/** The words around the game at the start of a shift. */
export const card = k => ({
  text: LEGS[k].t,
  job: LEGS[k].n,
  noBrake: k === 2,
  brake: k === 2 ? 'Brakes failed' : 'Brake',
  skip: k < 2 ? 'Skip to next level' : 'Back to first level',
  say: 'Tap Grip when you’re ready.'
});
export const opening = { ...card(0), pax: 'Standing: 40 of 40', clock: 'Time left: ' + LEGS[0].clock + ' s', where: '' };
/** Where the Clyde is on the second shift. */
const RIVER = [620, 1980];

/** Starts the game. The words around it (see `opening`) are written to `view`. */
export function createDrive(canvas, view) {
  const V = 150;
  let leg = 0,
    x = 0,
    v = 0,
    g = 0,
    b = 0,
    grip = false,
    brake = false,
    cable = 0,
    pax = 40,
    fall = 0,
    jolt = 0,
    time = 0,
    state = 'ready',
    hold0 = 0,
    lead = 0,
    lv = 0,
    plan = [],
    flag = null,
    wasG = false,
    mood = [];
  const L = () => LEGS[leg];
  const hill = u => {
    const e = L().len,
      f = d => (d < 170 ? 1 : d < 470 ? ease(1 - (d - 170) / 300) : 0);
    return 26 * Math.max(f(Math.abs(u)), f(Math.abs(u - e))) - (leg === 1 ? 30 * Math.sin(clamp((u - 450) / 1700) * Math.PI) : 0);
  };
  const start = (k, keep) => {
    leg = k;
    x = v = g = b = time = jolt = 0;
    state = 'ready';
    hold0 = 0;
    if (!keep || k === 0) pax = 40;
    fall = 0;
    lead = 330;
    lv = 0;
    wasG = false;
    if (!keep) flag = null;
    plan = [];
    let t = 0;
    while (t < 60) {
      const q = [
        [150, 2.2],
        [70, 1.6],
        [150, 1.4],
        [0, 1.5],
        [110, 1.8],
        [30, 1.3],
        [150, 2]
      ][Math.floor(Math.random() * 7)];
      plan.push([t, q[0]]);
      t += q[1] + Math.random() * 0.8;
    }
    plan[0] = [0, 120];
    Object.assign(view, card(leg));
  };
  const fail = m => {
      state = 'fail';
      v = 0;
      view.say = m + ' Restart to try again.';
    },
    win = m => {
      state = 'won';
      v = 0;
      hold0 = 2.6;
      view.say = m;
    };
  const step = dt => {
    cable += V * dt;
    if (state === 'won') {
      hold0 -= dt;
      if (hold0 <= 0) {
        if (leg < 2) start(leg + 1, true);
        else {
          state = 'done';
          view.say =
            'Shift over. ' +
            pax +
            ' of 40 passengers are still on their feet.' +
            (pax > 34 ? ' You’d have made a fine gripman.' : pax > 20 ? ' The rest want a word with you.' : ' It’s very quiet in the carriage.');
        }
      }
    }
    if (state !== 'run') {
      g = b = jolt = 0;
      meters();
      return;
    }
    time += dt;
    g = grip ? Math.min(1, g + dt / 0.85) : 0;
    b = brake && leg !== 2 ? Math.min(1, b + dt / 0.8) : 0;
    const pull = g * (V - v) * 2.4,
      stopf = v > 0 ? b * 165 : 0,
      slope = (hill(x + 20) - hill(x - 20)) / 40;
    jolt = Math.max(Math.abs(pull), stopf);
    if (jolt > 105 && pax > 0) {
      fall += (jolt - 105) * dt * 0.16;
      while (fall >= 1 && pax > 0) {
        fall--;
        pax--;
        mood.push({ t: 0, x: Math.random() * 130 - 65 });
      }
    }
    v += (pull - stopf - (v > 0 ? 12 : 0) - slope * 260) * dt;
    if (v < 0) v = 0;
    x += v * dt;
    if (wasG && !grip) flag = x;
    wasG = grip;
    let near = true;
    if (leg === 1) {
      const e = L().len;
      let q = 0;
      for (const [t, u] of plan) if (time >= t) q = u;
      if (lead > e - 900) q = 150;
      lv += clamp(q - lv, -120 * dt, 80 * dt);
      lead += lv * dt;
      const gap = lead - x - 190;
      near = x > e - 800;
      if (gap <= 0) fail('Crash! You ran into the train ahead.');
      else if (!near && lead < e - 500 && gap > 470) fail('Too slow. The train behind has caught you.');
      else if (!near)
        view.say =
          lead > e - 500
            ? 'The line ahead is clear. Partick is next.'
            : gap < 80
              ? 'Too close! Ease off.'
              : gap > 330
                ? 'Falling behind. Get moving.'
                : 'Good distance. Keep watching.';
      else if (v > 0) view.say = 'Here’s Partick. Stop at the orange mark.';
    }
    if (near && state === 'run') {
      const d = x - L().len;
      if (d > L().win + 90) fail('Straight past ' + L().to + '! The cable only goes one way, so there’s no backing up.');
      else if (time > L().clock) fail('Out of time. The next train is right behind you.');
      else if (v === 0 && !grip && x > 60) {
        if (Math.abs(d) <= L().win) win(Math.abs(d) < 9 ? 'Perfect. Right on the mark at ' + L().to + '.' : 'Doors lined up at ' + L().to + '.');
        else
          view.say =
            d > 0 ? 'A little too far. The doors don’t line up.' : d > -200 ? 'Not quite there. Creep forward.' : 'You’ve stopped in the tunnel. Grip again.';
        if (d > L().win && state === 'run') fail('Stopped too far along, so the doors don’t line up.');
      } else if (state === 'run' && jolt > 105) view.say = 'Too rough! Passengers are falling over.';
      else if (state === 'run' && jolt < 30 && view.say.startsWith('Too rough')) view.say = 'Smoother. Keep it like that.';
    }
    meters();
  };
  function meters() {
    view.pax = 'Standing: ' + pax + ' of 40';
    view.clock = 'Time left: ' + Math.max(0, Math.ceil(L().clock - time)) + ' s';
    // what the picture shows, in words for screen readers; in steps of 5 m, so that it changes less often
    const m = u => Math.round(Math.abs(u) / 10) * 5 + ' m',
      d = L().len - x;
    view.where =
      'Speed: ' + Math.round((v / V) * 20) + ' km/h. ' + L().to + (d < 0 ? ': ' + m(d) + ' too far.' : ' in ' + m(d) + '.') +
      (leg === 1 && d > 800 ? ' Train ahead: ' + m(Math.max(0, lead - x - 190)) + ' away.' : '');
  }
  function puffs(c, a, b, k, n) {
    for (let i = 0; i < n; i++) {
      const t = still.matches ? (i + 0.5) / n : (cable / 520 + i / n) % 1;
      c.globalAlpha = (1 - t) * Math.min(1, t * 6) * 0.6;
      c.fillStyle = '#fff6ea';
      c.beginPath();
      c.arc(a - t * 46 * k, b - (t * 30 + Math.sin(t * 7 + i) * 2) * k, (4 + t * 11) * k, 0, 7);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  function city(c, G, X, s, gy, k) {
    const w = G.w,
      tenement = (150 * s) / k + 0.8,
      P = (name, cx) => put(G, k, gy, name, cx, tenement);
    c.fillStyle = grad(c, 0, 0, 0, gy, '#f29a6c', '#fbbd86', '#ffe0bb');
    c.fillRect(0, 0, w, gy + 2);
    const sx = w * 0.8,
      sy = gy * 0.36,
      gl = c.createRadialGradient(sx, sy, 4, sx, sy, gy * 0.75);
    gl.addColorStop(0, '#fff6dcee');
    gl.addColorStop(0.17, '#fff0cc88');
    gl.addColorStop(1, '#fff0cc00');
    c.fillStyle = gl;
    c.fillRect(0, 0, w, gy);
    shape(c, '#fffaf0', c => c.arc(sx, sy, 15, 0, 7));
    for (let i = 0; i < 5; i++) {
      const cw = w + 260,
        a = ((((i * 233 + rnd(i) * 90 - x * s * 0.06) % cw) + cw) % cw) - 130,
        y = gy * (0.12 + rnd(i + 4) * 0.32);
      shape(c, '#fff3e25c', c => {
        c.ellipse(a, y, 52, 4.5, 0, 0, 7);
        c.ellipse(a - 16, y - 4, 20, 5.5, 0, 0, 7);
        c.ellipse(a + 14, y - 5, 26, 7, 0, 0, 7);
      });
    }
    // fells, then the hazy town, each drifting at its own pace
    shape(c, '#f3a87c', c => {
      c.moveTo(0, gy);
      for (let p = 0; p <= w + 12; p += 12) {
        const u = (p + x * s * 0.1) / 90;
        c.lineTo(p, gy - (58 + Math.sin(u) * 13 + Math.sin(u * 2.3 + 1) * 6) * k);
      }
      c.lineTo(w + 12, gy);
    });
    for (const [rate, step, col, hh, sd] of [
      [0.18, 30, '#ec9a72', 30, 3],
      [0.32, 42, '#dd8566', 20, 50]
    ]) {
      const off = x * s * rate;
      c.fillStyle = col;
      c.beginPath();
      for (let i = Math.floor(off / step) - 1; i * step - off < w + step; i++) {
        const a = i * step - off,
          h = (hh + rnd(i + sd) * 28) * k,
          t = rnd(i * 3 + sd),
          q = step + 1;
        c.moveTo(a, gy + 2);
        c.lineTo(a, gy - h);
        if (t < 0.5) {
          c.lineTo(a + 5 * k, gy - h - 9 * k);
          c.lineTo(a + q - 5 * k, gy - h - 9 * k);
        } else if (t < 0.72) c.lineTo(a + q / 2, gy - h - 14 * k);
        else if (t < 0.82) {
          c.lineTo(a + q * 0.35, gy - h);
          c.quadraticCurveTo(a + q * 0.47, gy - h - 16 * k, a + q * 0.5, gy - h - 56 * k);
          c.quadraticCurveTo(a + q * 0.53, gy - h - 16 * k, a + q * 0.65, gy - h);
        } else if (t < 0.9) {
          c.lineTo(a + q * 0.4, gy - h);
          c.lineTo(a + q * 0.44, gy - h - 50 * k);
          c.lineTo(a + q * 0.58, gy - h - 50 * k);
          c.lineTo(a + q * 0.62, gy - h);
        } else c.quadraticCurveTo(a + q / 2, gy - h - 24 * k, a + q, gy - h);
        c.lineTo(a + q, gy - h);
        c.lineTo(a + q, gy + 2);
      }
      c.fill();
    }
    c.fillStyle = grad(c, 0, gy - 60 * k, 0, gy, '#ffe0bb00', '#ffe0bb99');
    c.fillRect(0, gy - 60 * k, w, 60 * k + 2);
    // what stands where: [from, to, middle, thing]
    const e = L().len,
      ship = m => P('ship', X(m)),
      mill = m => {
        P('mill', X(m));
        const a = X(m) + 102 * k;
        if (a > -80 && a < w + 80) puffs(c, a, gy - 184 * k, k, 6);
      },
      kirk = m => P('kirk', X(m) - 14 * k),
      uni = m => P('uni', X(m));
    const plan = [
      [
        [e + 240, e + 780, () => ship(e + 510)],
        [-470, -310, () => kirk(-390)],
        [
          560,
          730,
          () => {
            for (const u of [590, 645, 700]) P('tree' + (u % 3), X(u));
          }
        ]
      ],
      [
        [-820, -250, () => ship(-540)],
        [RIVER[0] - 40, RIVER[1] + 40, () => {}],
        [e - 560, e - 250, () => mill(e - 405)],
        [e + 400, e + 580, () => kirk(e + 490)]
      ],
      [
        [-560, -250, () => mill(-405)],
        [630, 800, () => kirk(715)],
        [e - 800, e - 230, () => uni(e - 515)]
      ]
    ][leg];
    const st = [0, e],
      hits = (l, a, b) => l.some(([p, q]) => a < q && b > p),
      gate = (a, b) => st.some(q => a < q + 62 && b > q - 62),
      i0 = Math.floor((x - X(x) / s) / 150) - 1;
    const each = f => {
      for (let i = i0; X(i * 150) < w + 20; i++) f(i, i * 150);
    };
    each((i, u) => {
      if (hits(plan, u, u + 150)) return;
      if (gate(u, u + 150)) {
        const q = Math.abs(u + 75) < Math.abs(u + 75 - e) ? 0 : e;
        for (const o of [30, 75, 120]) if (Math.abs(u + o - q) > 74) P('tree' + ((((i + o) % 3) + 3) % 3), X(u + o));
        return;
      }
      const v = (((i + leg * 5) % 9) + 9) % 9;
      P('ten' + v, X(u + 75));
    });
    plan.forEach(q => q[2]());
    st.forEach(q => P('kiosk', X(q)));
    const wet = u => leg === 1 && u > RIVER[0] - 30 && u < RIVER[1] + 30;
    each((i, u) => {
      if (i % 2 && !wet(u + 4) && !gate(u - 20, u + 30)) P('lamp', X(u + 4));
    });
    if (leg !== 1) P('tram', X(260 + (still.matches ? 0 : (cable * 0.35) % 1700)));
    each((i, u) => {
      for (let j = 0; j < 2; j++) {
        const p = u + 20 + rnd(i * 5 + j) * 110;
        if (!wet(p)) {
          const v = Math.floor(rnd(i * 7 + j * 3) * 8);
          P('per' + v, X(p));
        }
      }
    });
    prepare(G, k, tenement);
    // street, then earth with layers and stones
    c.fillStyle = grad(c, 0, gy, 0, G.h, '#6b4350', '#4d2d42', '#33203a');
    c.fillRect(0, gy, w, G.h - gy);
    for (const [y, f] of [
      [0.14, '#5d3a4a'],
      [0.4, '#452840'],
      [0.72, '#38223b']
    ])
      shape(c, f, c => {
        const b = gy + (G.h - gy) * y;
        c.moveTo(0, G.h);
        for (let p = 0; p <= w + 14; p += 14) {
          const u = (p + x * s) / 130;
          c.lineTo(p, b + Math.sin(u + y * 9) * 5 + Math.sin(u * 2.1) * 3);
        }
        c.lineTo(w + 14, G.h);
      });
    const n0 = Math.floor((x - X(x) / s) / 46);
    for (let i = n0; X(i * 46) < w + 20; i++)
      for (let r = 0; r < 3; r++) {
        const z = rnd(i * 3 + r * 17);
        if (z < 0.45) continue;
        shape(c, z > 0.75 ? '#8a5c6440' : '#26162e55', c =>
          c.ellipse(X(i * 46 + z * 40), gy + 16 + ((r + rnd(i + r * 5)) * (G.h - gy - 20)) / 3, (3 + z * 5) * k * 1.3, (2 + z * 3) * k * 1.3, z * 3, 0, 7)
        );
      }
    box(c, '#b98a80', 0, gy - 1.5, w, 4);
    box(c, '#4a2b3d', 0, gy + 2.5, w, 2.5);
    if (leg === 1) {
      const a = X(RIVER[0]),
        b = X(RIVER[1]),
        d = 46 * k;
      if (b > 0 && a < w) {
        const m = X(1250 + Math.sin(cable / 900) * 60);
        put(G, k, gy + 4 * k + (still.matches ? 0 : Math.sin(cable / 110) * 1.2), 'steamer', m, tenement);
        puffs(c, m - 8 * k, gy - 76 * k, k, 5);
        shape(c, grad(c, 0, gy, 0, gy + d, '#5fa3a3', '#2f6a78', '#1f4a5e'), c => {
          c.moveTo(a, gy - 1.5);
          c.bezierCurveTo(a + 30 * s, gy + d * 0.9, a + 80 * s, gy + d, a + 190 * s, gy + d);
          c.lineTo(b - 190 * s, gy + d);
          c.bezierCurveTo(b - 80 * s, gy + d, b - 30 * s, gy + d * 0.9, b, gy - 1.5);
        });
        c.lineCap = 'round';
        for (let i = 0; i < 34; i++) {
          const q = RIVER[0] + 90 + i * 35,
            p = X(q),
            r = i % 4;
          if (p < -20 || p > w + 20) continue;
          const wob = still.matches ? 0 : Math.sin(cable / 60 + i * 2) * 3;
          c.strokeStyle = Math.abs(p - sx) < 46 ? '#fff0ccb0' : '#b9e0dc55';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(p + wob, gy + 5 + r * 6 * k);
          c.quadraticCurveTo(p + 8 * s + wob, gy + 3 + r * 6 * k, p + (16 + r * 3) * s + wob, gy + 5 + r * 6 * k);
          c.stroke();
        }
        c.fillStyle = '#fff';
        c.font = '800 13px ' + FONT;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('River Clyde', clamp(w / 2, a + 90, b - 90), gy + d * 0.68);
      }
    }
  }
  // a shaft with flights of stairs, down to the platform
  function entrance(c, X, Y, s, gy, k, u, G) {
    const a = X(u);
    if (a < -120 || a > G.w + 120) return;
    const top = Y(u) - 116 * s,
      r = 17 * k;
    box(c, grad(c, a - r, 0, a + r, 0, '#55405f', '#7d6684'), a - r, gy + 1, 2 * r, top - gy + 6);
    const H = top - gy - 2,
      n = Math.max(1, Math.round(H / (24 * k))),
      f = H / n;
    c.save();
    c.beginPath();
    c.rect(a - r, gy, 2 * r, H + 6);
    c.clip();
    for (let i = 0; i < n; i++) {
      const d = i % 2 ? -1 : 1,
        y = gy + 3 + i * f;
      c.strokeStyle = '#d9c5d6';
      c.lineWidth = 2;
      c.lineJoin = 'miter';
      c.beginPath();
      const m = 6;
      for (let j = 0; j <= m; j++) {
        const p = a - d * (r - 3 * k) + (d * 2 * (r - 3 * k) * j) / m,
          q = y + (f * j) / m;
        j ? c.lineTo(p, q) : c.moveTo(p, q);
        if (j < m) c.lineTo(p, q + f / m);
      }
      c.stroke();
    }
    c.restore();
  }
  function paint1(G) {
    const c = G.x,
      s = clamp(G.w / 760, 0.56, 1),
      mid = G.w * (leg === 1 ? 0.27 : G.w < 600 ? 0.34 : 0.3),
      base = G.h * 0.76,
      gy = G.h * 0.36,
      k = gy / 232,
      X = u => mid + (u - x) * s,
      Y = u => base - hill(u) * s;
    city(c, G, X, s, gy, k);
    // the tunnel, cut through the ground
    entrance(c, X, Y, s, gy, k, 0, G);
    entrance(c, X, Y, s, gy, k, L().len, G);
    c.save();
    c.beginPath();
    for (let p = -10; p <= G.w + 10; p += 10) {
      const y = Y(x + (p - mid) / s) - 88 * s;
      p < 0 ? c.moveTo(p, y) : c.lineTo(p, y);
    }
    for (let p = G.w + 10; p >= -10; p -= 10) c.lineTo(p, Y(x + (p - mid) / s) + 32 * s);
    c.closePath();
    c.fillStyle = PIT;
    c.fill();
    c.lineJoin = 'round';
    c.strokeStyle = '#7d5a6a';
    c.lineWidth = 9;
    c.stroke();
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
    c.clip();
    {
      const g = c.createRadialGradient(mid, Y(x) - 46 * s, 10, mid, Y(x) - 46 * s, 250 * s);
      g.addColorStop(0, '#ffb86a55');
      g.addColorStop(1, '#ffb86a00');
      c.fillStyle = g;
      c.fillRect(0, 0, G.w, G.h);
    }
    c.strokeStyle = '#ffd9b81c';
    c.lineWidth = 2.5;
    for (let u = Math.floor((x - mid / s) / 50) * 50 - 50; X(u) < G.w + 30; u += 50) {
      const a = X(u),
        y = Y(u);
      c.beginPath();
      c.moveTo(a, y + 34 * s);
      c.quadraticCurveTo(a + 13 * s, y - 28 * s, a, y - 90 * s);
      c.stroke();
    }
    c.restore();
    const plat = (u, n, t) => {
      const a = X(u);
      if (a < -420 || a > G.w + 420) return;
      const y = Y(u),
        w = 230 * s;
      const vault = () => {
        c.beginPath();
        c.moveTo(a - w, y - 14 * s);
        c.lineTo(a - w, y - 84 * s);
        c.quadraticCurveTo(a - w, y - 118 * s, a - w + 40 * s, y - 118 * s);
        c.lineTo(a + w - 40 * s, y - 118 * s);
        c.quadraticCurveTo(a + w, y - 118 * s, a + w, y - 84 * s);
        c.lineTo(a + w, y - 14 * s);
        c.closePath();
      };
      vault();
      c.fillStyle = grad(c, 0, y - 118 * s, 0, y - 14 * s, '#8a6f8e', '#67506f');
      c.fill();
      c.strokeStyle = '#7d5a6a';
      c.lineWidth = 3;
      c.stroke();
      c.save();
      vault();
      c.clip();
      c.strokeStyle = '#ffffff12';
      c.lineWidth = 1;
      c.beginPath();
      for (let q = 0; q < 7; q++) {
        const v = y - (26 + q * 11) * s;
        c.moveTo(a - w, v);
        c.lineTo(a + w, v);
        for (let z = 0; z < 21; z++) {
          const h = a - w + (z + (q % 2) / 2) * 22 * s;
          c.moveTo(h, v);
          c.lineTo(h, v - 11 * s);
        }
      }
      c.stroke();
      box(c, '#8c2f39', a - w, y - 36 * s, w * 2, 4 * s);
      for (const o of [-165, -105, 105, 165]) {
        const g = c.createRadialGradient(a + o * s, y - 88 * s, 1, a + o * s, y - 88 * s, 34 * s);
        g.addColorStop(0, '#fff0bdcc');
        g.addColorStop(1, '#fff0bd00');
        shape(c, g, c => c.arc(a + o * s, y - 88 * s, 34 * s, 0, 7));
        box(c, '#33203d', a + o * s - 0.7, y - 118 * s, 1.4, 24 * s);
        shape(c, '#fff6dc', c => c.arc(a + o * s, y - 90 * s, 5 * s, 0, 7));
      }
      c.restore();
      for (const [o, v] of [
        [-196, 2],
        [-180, 1],
        [-128, 5],
        [122, 3],
        [141, 4],
        [186, 7],
        [200, 6]
      ]) {
        c.save();
        c.translate(a + o * s, y - 23 * s);
        c.scale(1.75 * s, 1.75 * s);
        personArt(c, 0, v);
        c.restore();
      }
      box(c, '#c9b4cc', a - w, y - 22 * s, w * 2, 8 * s, 2);
      if (t) {
        c.fillStyle = O;
        rr(c, a - (L().win + 86) * s, y - 24 * s, (L().win * 2 + 172) * s, 11 * s, 4);
      }
      c.fillStyle = '#fff';
      rr(c, a - 74 * s, y - 114 * s, 148 * s, 24 * s, 12 * s);
      c.fillStyle = INK;
      c.font = '800 ' + Math.max(12, 15 * s) + 'px ' + FONT;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(n, a, y - 101.5 * s);
    };
    plat(0, L().from);
    plat(L().len, L().to, 1);
    const path = o => {
      c.beginPath();
      for (let p = -10; p <= G.w + 10; p += 8) {
        const u = x + (p - mid) / s;
        p < 0 ? c.moveTo(p, Y(u) + o) : c.lineTo(p, Y(u) + o);
      }
      c.stroke();
    };
    c.strokeStyle = '#cbbdd3';
    c.lineWidth = 4;
    path(2);
    c.strokeStyle = '#fff';
    c.lineWidth = 5;
    path(20 * s);
    c.strokeStyle = O;
    c.setLineDash([16, 14]);
    c.lineDashOffset = -(still.matches ? 0 : (cable - x) * s);
    path(20 * s);
    c.setLineDash([]);
    if (flag !== null && leg === 2) {
      const a = X(flag),
        y = Y(flag);
      c.fillStyle = '#fff';
      c.fillRect(a - 1.5, y - 60 * s, 3, 60 * s);
      c.fillStyle = '#ffd36b';
      c.beginPath();
      c.moveTo(a, y - 60 * s);
      c.lineTo(a + 22 * s, y - 50 * s);
      c.lineTo(a, y - 40 * s);
      c.fill();
    }
    const tilt = (u, f) => {
      const y = Y(u),
        k = -Math.atan((hill(u + 60) - hill(u - 60)) / 120);
      c.save();
      c.translate(X(u), y);
      c.rotate(k);
      f();
      c.restore();
    };
    if (leg === 1) {
      tilt(lead, () => {
        c.globalAlpha = clamp(1.25 - (lead - x - 190) / 420, 0.12, 1);
        coach(c, 0, 0, s, true);
        c.globalAlpha = 1;
        c.fillStyle = '#ff4a3d';
        c.beginPath();
        c.arc(-92 * s, -20 * s, 6 * s, 0, 7);
        c.fill();
        c.globalAlpha = 0.25;
        c.beginPath();
        c.arc(-92 * s, -20 * s, 16 * s, 0, 7);
        c.fill();
        c.globalAlpha = 1;
      });
      const gr = c.createLinearGradient(mid + 90 * s, 0, mid + 430 * s, 0);
      gr.addColorStop(0, '#ffd36b88');
      gr.addColorStop(1, '#ffd36b00');
      c.fillStyle = gr;
      const y = Y(x);
      c.beginPath();
      c.moveTo(mid + 90 * s, y - 30 * s);
      c.lineTo(mid + 430 * s, y - 80 * s);
      c.lineTo(mid + 430 * s, y + 6 * s);
      c.lineTo(mid + 90 * s, y - 16 * s);
      c.fill();
      if (X(lead) - 90 * s > G.w) {
        c.fillStyle = '#ff4a3d';
        c.beginPath();
        c.moveTo(G.w - 10, y - 30 * s);
        c.lineTo(G.w - 26, y - 42 * s);
        c.lineTo(G.w - 26, y - 18 * s);
        c.fill();
      }
    }
    const shake = still.matches || jolt < 105 ? 0 : Math.sin(cable * 0.6) * 3;
    tilt(x, () => {
      coach(c, shake, 0, s, true);
      const on = grip && state === 'run';
      c.fillStyle = on ? '#ffd36b' : '#cbbdd3';
      c.fillRect(-4 * s, -10 * s, 8 * s, (on ? 22 : 14) * s);
      c.fillRect(-14 * s, (on ? 9 : 3) * s, 28 * s, 6 * s);
      c.fillRect(-14 * s, (on ? 25 : 27) * s, 28 * s, 6 * s);
    });
    mood = mood.filter(m => (m.t += 0.02) < 1);
    mood.forEach(m => {
      c.globalAlpha = 1 - m.t;
      c.fillStyle = '#fff';
      c.font = '800 15px ' + FONT;
      c.textAlign = 'center';
      c.fillText('oof!', mid + m.x * s, Y(x) - (80 + m.t * 40) * s);
    });
    c.globalAlpha = 1;
    // comfort gauge
    const w = Math.min(190, G.w * 0.42),
      gx = 14,
      qy = G.h - 22,
      q = clamp(jolt / 210);
    c.fillStyle = '#1c1023';
    rr(c, gx, qy, w, 12, 6);
    c.fillStyle = jolt > 105 ? '#ff4a3d' : jolt > 80 ? '#ffd36b' : '#7fd1a0';
    if (q > 0.03) rr(c, gx, qy, w * q, 12, 6);
    c.fillStyle = '#fff';
    c.fillRect(gx + w * 0.5, qy - 4, 2, 20);
    c.font = '600 13px ' + FONT;
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('Jolt', gx, qy - 12);
    c.textAlign = 'right';
    c.font = '800 14px ' + FONT;
    c.fillText(Math.round((v / V) * 20) + ' km/h', G.w - 14, qy + 6);
    if (X(L().len) - 230 * s > G.w) {
      const t = L().to + ' ' + Math.round((L().len - x) / 2) + ' m →';
      c.fillText(t, G.w - 14, qy - 14);
    }
  }
  start(0);
  meters();
  const destroy = game(canvas, step, paint1);
  return {
    grip(q) {
      grip = q;
      if (q && state === 'ready') {
        state = 'run';
        view.say = '';
      }
    },
    brake(q) {
      brake = q;
    },
    restart() {
      const f = flag;
      start(leg);
      flag = f;
    },
    skip() {
      start((leg + 1) % 3, true);
    },
    destroy
  };
}
