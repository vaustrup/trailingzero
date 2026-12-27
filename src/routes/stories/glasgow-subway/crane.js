// @ts-nocheck: plain JS, like the globe
// The second game: lifting a carriage out of the tunnel with a crane, and putting it back.
import { FONT, INK, O, box, clamp, coach, game, grad, personArt, rr, shape, still } from './draw.js';

const PEN = 3,
  BAR = 58, // the wall above the crane, with room for the level buttons; look.css adds the same height
  sec = t => t.toFixed(1) + ' s';
/** medal: the times for gold, silver and bronze, in seconds. */
const JOBS = [
  {
    n: '1 of 2: clear the line',
    t: 'A broken carriage is blocking the tunnel. Hook it, lift it out through the pit and set it down on the shed track. Three bumps and it’s scrap.',
    clock: 60,
    medal: [12, 18, 27]
  },
  {
    n: '2 of 2: put it back',
    t: 'It’s mended, and trains are running again. Lower it into the pit between two trains. Watch the lamp: red means one is coming.',
    clock: 60,
    medal: [13, 19, 28]
  }
];
/** The words around the game at the start of a job. */
export const card = k => ({
  text: JOBS[k].t,
  job: JOBS[k].n,
  skip: k ? 'Back to first level' : 'Skip to next level',
  restart: 'Restart this level',
  goal: 'Gold: ' + JOBS[k].medal[0] + ' s. Silver: ' + JOBS[k].medal[1] + ' s. Bronze: ' + JOBS[k].medal[2] + ' s. Each bump adds ' + PEN + ' s.',
  say: k ? 'The mended carriage is on the right. The clock starts when you move.' : 'Bring the hook over the carriage. The clock starts when you move.'
});
export const opening = { ...card(0), bumps: 'Bumps: 0 of 3', clock: 'Time: 0.0 s', best: 'Best: none yet', where: '' };

/** Starts the game. The words around it (see `opening`) are written to `view`. */
export function createCrane(canvas, view) {
  // HW and HT are the carriage's half width and height exactly as drawn, so hits match what you see
  const FL = 0.6,
    ROOF = 0.24,
    P0 = 0.1,
    P1 = 0.46,
    key = {};
  let best = {};
  try {
    best = JSON.parse(localStorage.getItem('glasgow-crane-best')) || {};
  } catch (_) {}
  const medal = (k, t) => ['Gold', 'Silver', 'Bronze'].find((_, i) => t <= JOBS[k].medal[i]);

  let HW = 0.112,
    HT = 0.11,
    job = 0,
    hx,
    hy,
    vx,
    sx,
    sv,
    car,
    held,
    dents,
    time,
    state,
    cool,
    train,
    tt,
    away,
    won;
  /** Whether the lamp in the tunnel is red: a train is there, or about to come. */
  const red = () => (train > -1 && train < car.x + 0.3) || (tt < 1.7 && train < -1);
  const start = k => {
    job = k;
    hx = 0.56;
    hy = 0.16;
    vx = sx = sv = 0;
    held = false;
    dents = 0;
    time = 0;
    state = 'ready';
    cool = 0;
    train = -9;
    tt = 4.2;
    away = 0;
    won = 0;
    car = k ? { x: 0.78, y: FL } : { x: 0.28, y: 1 };
    Object.assign(view, card(k));
  };
  const fail = m => {
      state = 'fail';
      view.say = m + ' Restart to try again.';
    },
    win = m => {
      state = 'won';
      const t = Math.round((time + dents * PEN) * 10) / 10,
        was = best[job],
        md = medal(job, t),
        nb = !(was <= t);
      if (nb) {
        best[job] = t;
        try {
          localStorage.setItem('glasgow-crane-best', JSON.stringify(best));
        } catch (_) {}
      }
      const up = JOBS[job].medal[md ? ['Gold', 'Silver', 'Bronze'].indexOf(md) - 1 : 2],
        next = md === 'Gold' ? '' : ' ' + (md === 'Silver' ? 'Gold' : md === 'Bronze' ? 'Silver' : 'Bronze') + ' is ' + up + ' s.';
      view.say =
        m +
        ' ' +
        sec(t) +
        (dents ? ', bumps included' : '') +
        '. ' +
        (md ? md + ' medal!' : 'No medal yet.') +
        (nb && was ? ' New best!' : '') +
        next +
        (best[0] && best[1] ? ' Your best for both jobs: ' + sec(best[0] + best[1]) + '.' : '');
      view.restart = 'Go for a faster time';
      if (!job) view.skip = 'Go to next level';
    };
  const bump = m => {
    if (cool > 0) return;
    cool = 0.7;
    dents++;
    view.say = m;
    if (dents >= 3) fail('Three bumps. That carriage is scrap now.');
  };
  const step = dt => {
    cool -= dt;
    if (state === 'won') {
      if (job) {
        away += dt * 0.55;
      } else train = train < -1 ? -0.4 : train + dt * 0.6;
    }
    if (job && (state === 'run' || state === 'fail')) {
      tt -= dt;
      if (tt <= 0 && train < -1) train = -0.35;
      if (train > -1) {
        train += dt * 0.85;
        if (train > 1.35) {
          train = -9;
          tt = 5.6;
        }
      }
    }
    if (state === 'run') {
      time += dt;
      const ax = ((key.r ? 1 : 0) - (key.l ? 1 : 0)) * 0.42,
        want = clamp(ax - vx, -1.3 * dt, 1.3 * dt),
        old = vx;
      vx += want;
      let vy = ((key.d ? 1 : 0) - (key.u ? 1 : 0)) * (held ? 0.32 : 0.42);
      hx += vx * dt;
      if (hx < 0.12 || hx > 0.88) {
        hx = clamp(hx, 0.12, 0.88);
        vx = 0;
      }
      // pendulum: slower on a longer rope
      const w2 = 8.5 / (0.32 + hy);
      sv += (-sx * w2 - sv * 0.3) * dt - (vx - old) * 0.95;
      sx += sv * dt;
      if (still.matches) {
        sx *= 0.9;
        sv *= 0.9;
      }
      const bx = hx + sx;
      hy = clamp(hy + vy * dt, 0.12, 1);
      if (!held) {
        const over = bx > P0 + 0.01 && bx < P1 - 0.01;
        if (hy > FL - 0.02 && !over) hy = FL - 0.02;
        const near = Math.abs(bx - car.x);
        if (hy >= car.y - ROOF - 0.004) {
          if (near < 0.028 && Math.abs(sv) < 0.14) {
            held = true;
            view.say = job ? 'Hooked. Lift it, then wait for a gap between trains.' : 'Hooked. Lift it straight up.';
          } else if (near < HW) {
            hy = car.y - ROOF - 0.006;
            if (near >= 0.028) view.say = 'Not on the ring. Centre the hook.';
            else view.say = 'The hook is swinging. Let it settle.';
          }
        }
      }
      if (held) {
        car.x = hx + sx;
        car.y = hy + ROOF;
        const low = car.y > FL + 0.004;
        if (low) {
          const l = P0 + HW - car.x,
            rgt = car.x - (P1 - HW);
          if (car.x < P0 || car.x > P1) {
            hy = FL - ROOF;
            car.y = FL;
          } else if (l > 0 || rgt > 0) {
            if (car.y < FL + 0.035 && vy > 0) {
              hy = FL - ROOF;
              car.y = FL;
              bump('You caught the edge of the pit.');
            } else {
              sx += l > 0 ? l : -rgt;
              sv = -sv * 0.5;
              vx *= 0.2;
              car.x = hx + sx;
              bump('It hit the side of the pit!');
            }
          }
        }
        if (!job && car.y >= FL - 0.002 && !low && car.x > 0.62 && (vy > 0 || car.y >= FL)) {
          if (Math.abs(sv) > 0.16) bump('Too much swing. It landed with a thump.');
          else if (hy + ROOF >= FL - 0.004) {
            car.y = FL;
            held = false;
            win('The line is clear in');
          }
        }
        if (held && car.y > FL && !(car.x > P0 && car.x < P1)) {
          hy = FL - ROOF;
          car.y = FL;
        }
        if (!job && held && car.y < FL - 0.03 && car.x < 0.6) view.say = 'Clear of the pit. Take it right, over the shed track.';
        if (job && car.y > 1 - HT + 0.012 && Math.abs(train - car.x) < HW * 2 - 0.008) fail('Smash! A train came through while it was in the way.');
        if (job && state === 'run' && car.y >= 0.996) {
          car.y = 1;
          held = false;
          win('Back in service in');
        }
      }
      if (state === 'run' && time > JOBS[job].clock)
        fail(job ? 'Too slow. The Subway has closed for the night.' : 'Too slow. The trains are backed up all round the circle.');
    }
    view.bumps = 'Bumps: ' + dents + ' of 3';
    view.clock = 'Time: ' + sec(time + dents * PEN);
    view.best = 'Best: ' + (best[job] ? sec(best[job]) : 'none yet');
    // what the picture shows, in words for screen readers; the carriage is 12 m long and 4 m high
    const dx = Math.round(((hx + sx - car.x) / HW) * 6),
      pit = Math.round(((car.x - (P0 + P1) / 2) / HW) * 6),
      high = n => Math.max(0, Math.round((n / HT) * 4)) + ' m above ',
      side = (n, of) => (n ? Math.abs(n) + ' m ' + (n < 0 ? 'left' : 'right') + ' of ' : 'in line with ') + of;
    view.where = held
      ? 'Carriage on the hook, ' + side(pit, 'the middle of the pit') + ', ' + high(1 - car.y) + 'the tunnel track.'
      : state === 'won'
        ? ''
        : 'Hook: ' + side(dx, 'the ring on the carriage') + ', ' + high(car.y - ROOF - hy) + 'it.';
    if (job) view.where += red() ? ' Lamp: red.' : ' Lamp: green.';
  };
  const paint = G => {
    const c = G.x,
      w = G.w,
      h = G.h,
      top = BAR + (h - BAR) * 0.05,
      H = (h - BAR) * 0.88,
      Y = q => top + q * H,
      X = q => q * w,
      s = Math.min((ROOF * H) / 76, (w * 0.224) / 180);
    HW = (90 * s) / w;
    HT = (74 * s) / H;
    const fy = Y(FL),
      sl = H * 0.1,
      a0 = X(P0),
      a1 = X(P1);
    // the shed: brick wall, tall arched windows with the sunset behind, iron roof beams
    box(c, grad(c, 0, 0, 0, fy, '#c9785a', '#b3604c'), 0, 0, w, fy + 2);
    c.strokeStyle = '#5a263018';
    c.lineWidth = 1;
    c.beginPath();
    for (let y = 6, r = 0; y < fy; y += 9, r++) {
      c.moveTo(0, y);
      c.lineTo(w, y);
      for (let q = (r % 2) * 11; q < w; q += 22) {
        c.moveTo(q, y);
        c.lineTo(q, y + 9);
      }
    }
    c.stroke();
    const ww = w * 0.13,
      wt = Y(0.09),
      wb = fy - H * 0.13;
    for (let i = 0; i < 5; i++) {
      const m = w * (0.1 + i * 0.2),
        arch = o => {
          c.beginPath();
          c.moveTo(m - ww / 2 - o, wb + o);
          c.lineTo(m - ww / 2 - o, wt + ww / 2);
          c.arc(m, wt + ww / 2, ww / 2 + o, Math.PI, 0);
          c.lineTo(m + ww / 2 + o, wb + o);
          c.closePath();
        };
      arch(5);
      c.fillStyle = '#e8ac7c';
      c.fill();
      arch(0);
      c.fillStyle = grad(c, 0, wt, 0, wb, '#f8ad78', '#ffe6c2');
      c.fill();
      c.save();
      arch(0);
      c.clip();
      shape(c, '#e58f6a', c => {
        c.moveTo(m - ww, wb);
        for (let q = 0; q <= 6; q++) {
          const p = m - ww / 2 + (q * ww) / 6;
          c.lineTo(p, wb - H * (0.05 + ((i * 7 + q * 5) % 4) * 0.012));
          c.lineTo(p + ww / 6, wb - H * (0.05 + ((i * 7 + q * 5) % 4) * 0.012));
        }
        c.lineTo(m + ww, wb);
      });
      c.strokeStyle = '#7a4a4a';
      c.lineWidth = 1.6;
      c.beginPath();
      for (const q of [-0.17, 0.17]) {
        c.moveTo(m + q * ww, wt);
        c.lineTo(m + q * ww, wb);
      }
      for (let y = wt + ww / 2; y < wb; y += ww * 0.42) {
        c.moveTo(m - ww / 2, y);
        c.lineTo(m + ww / 2, y);
      }
      c.stroke();
      c.restore();
      box(c, '#f3c798', m - ww / 2 - 8, wb + 4, ww + 16, 5, 2);
    }
    box(c, grad(c, 0, fy - H * 0.07, 0, fy, '#7a3b3f', '#5f2c36'), 0, fy - H * 0.075, w, H * 0.075 + 2);
    box(c, '#e8ac7c88', 0, fy - H * 0.078, w, 2.5);
    // below ground: earth, and the lined tunnel running through it
    box(c, grad(c, 0, fy, 0, h, '#6b4350', '#33203a'), 0, fy, w, h - fy);
    for (let i = 0; i < 26; i++)
      shape(c, i % 2 ? '#8a5c6440' : '#26162e55', c =>
        c.ellipse((((i * 97) % 100) / 100) * w, fy + (((i * 53) % 100) / 100) * (h - fy), 5 + (i % 3), 3 + (i % 2), i, 0, 7)
      );
    const tt0 = fy + sl,
      tun = c => c.rect(0, tt0, w, Y(1) + 10 - tt0);
    shape(c, grad(c, 0, tt0, 0, Y(1), '#4d3759', '#33213f'), tun);
    c.strokeStyle = '#ffd9b81a';
    c.lineWidth = 2.5;
    c.beginPath();
    for (let q = 14; q < w; q += 30) {
      c.moveTo(q, Y(1) + 8);
      c.quadraticCurveTo(q + 9, (tt0 + Y(1)) / 2, q, tt0);
    }
    c.stroke();
    // floor slab, and the pit cut through it with stone edges
    box(c, grad(c, 0, fy, 0, fy + sl, '#4a3357', '#2a1833'), 0, fy, a0, sl);
    box(c, grad(c, 0, fy, 0, fy + sl, '#4a3357', '#2a1833'), a1, fy, w - a1, sl);
    box(c, grad(c, 0, fy, 0, Y(1), '#3a2647', '#241530'), a0, fy, a1 - a0, Y(1) - fy);
    {
      const g = c.createLinearGradient(0, fy, 0, Y(1));
      g.addColorStop(0, '#ffd9a855');
      g.addColorStop(1, '#ffd9a800');
      shape(c, g, c => {
        c.moveTo(a0 + 2, fy);
        c.lineTo(a1 - 2, fy);
        c.lineTo(a1 - 10, Y(1));
        c.lineTo(a0 + 10, Y(1));
      });
    }
    for (const [q, d] of [
      [a0, -1],
      [a1, 1]
    ]) {
      box(c, '#d9b092', d < 0 ? q - 7 : q, fy, 7, sl);
      c.strokeStyle = '#7a4a4a88';
      c.lineWidth = 1;
      c.beginPath();
      for (let y = fy + 8; y < fy + sl; y += 8) {
        c.moveTo(d < 0 ? q - 7 : q, y);
        c.lineTo(d < 0 ? q : q + 7, y);
      }
      c.stroke();
    }
    box(c, '#d9b092', 0, fy - 1, a0, 4, 2);
    box(c, '#d9b092', a1, fy - 1, w - a1, 4, 2);
    for (const [q, v] of [
      [0.045, 2],
      [0.555, 4]
    ]) {
      c.save();
      c.translate(X(q), fy - 2);
      c.scale(1.7 * s, 1.7 * s);
      personArt(c, 0, v);
      c.restore();
    }
    // rails on sleepers, the marked shed track, the crane beam
    for (let q = 6; q < w; q += 17) box(c, '#6b4a50', q, Y(1) + 3, 10, 4, 1);
    box(c, '#d9cbe0', 0, Y(1), w, 3.5, 1);
    rr(Object.assign(c, { fillStyle: O }), X(0.6), fy - 2, X(0.38), 6, 3);
    c.strokeStyle = '#33203d';
    c.lineWidth = 2;
    c.beginPath();
    for (let q = 0; q < w; q += 26) {
      c.moveTo(q, Y(0) + 7);
      c.lineTo(q + 13, Y(0) - 7);
      c.lineTo(q + 26, Y(0) + 7);
    }
    c.stroke();
    box(c, '#33203d', 0, Y(0) - 9, w, 3);
    box(c, '#33203d', 0, Y(0) + 4, w, 5);
    c.font = '800 13px ' + FONT;
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.fillStyle = '#fff';
    c.fillText('Shed track', X(0.61), Y(FL) + H * 0.055);
    if (train > -1) {
      coach(c, X(train), Y(1), s, true);
      c.fillStyle = '#ffd36b44';
      c.beginPath();
      c.moveTo(X(train) + 88 * s, Y(1) - 34 * s);
      c.lineTo(X(train) + 230 * s, Y(1) - 70 * s);
      c.lineTo(X(train) + 230 * s, Y(1));
      c.lineTo(X(train) + 88 * s, Y(1) - 16 * s);
      c.fill();
    }
    if (job) {
      const stop = red();
      c.fillStyle = INK;
      rr(c, X(P1) + 8, Y(FL) + H * 0.12, 22, 40, 5);
      c.fillStyle = stop ? '#ff4a3d' : '#5a2320';
      c.beginPath();
      c.arc(X(P1) + 19, Y(FL) + H * 0.12 + 11, 7, 0, 7);
      c.fill();
      c.fillStyle = stop ? '#1d4a30' : '#7fd1a0';
      c.beginPath();
      c.arc(X(P1) + 19, Y(FL) + H * 0.12 + 29, 7, 0, 7);
      c.fill();
    }
    const cxp = X(car.x + (job ? away : 0));
    coach(c, cxp, Y(car.y), s, job === 1 && !held && car.y === 1);
    if (!job && !held && state !== 'won' && state !== 'done') {
      c.fillStyle = '#fff';
      c.globalAlpha = 0.7;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(cxp + 60 * s + i * 7, Y(car.y) - (80 + i * 11) * s, (5 + i * 2) * s, 0, 7);
        c.fill();
      }
      c.globalAlpha = 1;
    }
    if (!held && (state === 'run' || state === 'ready')) {
      c.strokeStyle = '#fff';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(cxp, Y(car.y) - 78 * s, 5, 0, 7);
      c.stroke();
    }
    const bx = X(hx + sx),
      hk = Y(hy);
    c.fillStyle = INK;
    c.fillStyle = grad(c, 0, Y(0) - 6, 0, Y(0) + 16, '#ff9a4a', '#c95a1c');
    rr(c, X(hx) - 25, Y(0) - 5, 50, 18, 7);
    c.fillStyle = INK;
    for (const q of [-15, 15]) {
      c.beginPath();
      c.arc(X(hx) + q, Y(0) + 3, 4.5, 0, 7);
      c.fill();
    }
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(X(hx), Y(0) + 12);
    c.lineTo(bx, hk - 10);
    c.stroke();
    c.fillStyle = '#fff';
    rr(c, bx - 9, hk - 16, 18, 12, 3);
    c.lineWidth = 2;
    c.strokeRect(bx - 9, hk - 16, 18, 12);
    c.lineWidth = 3;
    if (held) {
      c.beginPath();
      c.moveTo(bx, hk - 4);
      c.lineTo(cxp - 60 * s, Y(car.y) - 73 * s);
      c.moveTo(bx, hk - 4);
      c.lineTo(cxp + 60 * s, Y(car.y) - 73 * s);
      c.stroke();
    } else {
      c.beginPath();
      c.arc(bx, hk - 1, 5, -1.2, 3);
      c.stroke();
    }
  };
  start(0);
  const destroy = game(canvas, step, paint);
  return {
    /** Press or let go of a direction: l, r, u or d. */
    press(k, o) {
      key[k] = o;
      if (o && state === 'ready') {
        state = 'run';
        tt = 4.2;
        train = -9;
      }
    },
    running: () => state === 'run',
    restart() {
      start(job);
    },
    skip() {
      start(1 - job);
    },
    destroy
  };
}
