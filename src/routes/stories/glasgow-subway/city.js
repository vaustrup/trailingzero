// @ts-nocheck: plain JS, like the globe
// Glasgow in the 1890s, above the tunnel of the first game (drive.js). Each function draws one building or thing at 0,0, with its
// foundations just below street level. `put` keeps it as a picture and reuses that as it scrolls by; `prepare` makes the pictures early.
import { FONT, SLATE, box, grad, personArt, rnd, shape } from './draw.js';

const STONES = [
  ['#e0a068', '#b9743f'],
  ['#c96a4c', '#96432f'],
  ['#d98b55', '#a75b35'],
  ['#b9574a', '#86372f'],
  ['#e6b27c', '#bd8250']
];
// a sash window with a stone surround, glazing bars, a blind and a sill
function sash(x, a, b, w, h, lit, arch) {
  const p = o => {
    x.beginPath();
    if (arch) {
      x.moveTo(a - o, b + h + o);
      x.lineTo(a - o, b + w / 2);
      x.arc(a + w / 2, b + w / 2, w / 2 + o, Math.PI, 0);
      x.lineTo(a + w + o, b + h + o);
    } else x.roundRect(a - o, b - o, w + 2 * o, h + 2 * o, o ? 1.5 : 0.8);
  };
  x.fillStyle = '#fff0d61f';
  p(1.8);
  x.fill();
  x.fillStyle = lit ? grad(x, 0, b, 0, b + h, '#fff0bd', '#ffc56b') : grad(x, 0, b, w, b + h, '#8d6c88', '#4c3355');
  p(0);
  x.fill();
  x.save();
  p(0);
  x.clip();
  if (lit) {
    x.fillStyle = '#d9824766';
    x.fillRect(a, b, w, h * 0.2);
  } else {
    x.fillStyle = '#ffd9b833';
    x.beginPath();
    x.moveTo(a + w * 0.55, b);
    x.lineTo(a + w, b);
    x.lineTo(a + w * 0.45, b + h);
    x.lineTo(a, b + h);
    x.fill();
  }
  x.restore();
  x.fillStyle = lit ? '#8a4a34aa' : '#2f1d38aa';
  x.fillRect(a, b + h * 0.48, w, 1.1);
  x.fillRect(a + w / 2 - 0.45, b, 0.9, h);
  box(x, '#ffe9c866', a - 2.4, b + h + 0.8, w + 4.8, 1.7, 0.8);
}
const stack = (x, a, b, w, h, st) => {
  box(x, grad(x, a, 0, a + w, 0, st[1], st[0]), a, b - h, w, h + 6);
  box(x, st[1], a - 1.5, b - h - 1.5, w + 3, 3.4, 1.2);
  const n = Math.max(2, Math.round(w / 5.5));
  for (let i = 0; i < n; i++)
    shape(x, i % 2 ? '#c97a52' : '#a85f45', x => {
      const q = a + ((i + 0.5) * w) / n;
      x.moveTo(q - 1.8, b - h - 1);
      x.lineTo(q - 1.3, b - h - 8);
      x.lineTo(q + 1.3, b - h - 8);
      x.lineTo(q + 1.8, b - h - 1);
    });
};
function tenementArt(x, w, sd) {
  const st = STONES[Math.floor(rnd(sd + 2) * 5)],
    fl = 3 + (rnd(sd) > 0.45 ? 1 : 0),
    fh = 31,
    gf = 35,
    h = gf + (fl - 1) * fh + 7,
    l = -w / 2;
  stack(x, l + 8, -h - 12, 18, 15, st);
  stack(x, l + w * 0.62, -h - 12, 22, 17, st);
  shape(x, SLATE(x), x => {
    x.moveTo(l, -h + 1);
    x.lineTo(l + 3, -h - 13);
    x.quadraticCurveTo(l + 4, -h - 16, l + 8, -h - 16);
    x.lineTo(l + w - 8, -h - 16);
    x.quadraticCurveTo(l + w - 4, -h - 16, l + w - 3, -h - 13);
    x.lineTo(l + w, -h + 1);
  });
  box(x, grad(x, l, 0, l + w, 0, st[1], st[0], st[0]), l, -h, w, h + 4);
  x.fillStyle = '#5a26300d';
  for (let y = -h + 6; y < -gf; y += 5.2) x.fillRect(l, y, w, 1);
  const n = Math.max(2, Math.round(w / 52)),
    cw = w / n;
  for (let i = 0; i < n; i++) {
    const m = l + cw * (i + 0.5);
    if ((i + Math.floor(sd)) % 2) {
      // projecting bay, the Glasgow signature
      const bw = 17,
        e = 11.5,
        t = -h - 3;
      shape(x, '#4a203033', x => {
        x.moveTo(m - bw - 3, t + 6);
        x.lineTo(m - bw, -gf);
        x.lineTo(m - bw - 3, -gf);
      });
      shape(x, st[1], x => {
        x.moveTo(m - bw, t);
        x.lineTo(m - e, t);
        x.lineTo(m - e, -gf + 1);
        x.lineTo(m - bw, -gf - 2);
      });
      box(x, st[0], m - e, t, 2 * e, -gf + 1 - t);
      shape(x, '#ffe2b055', x => x.rect(m - e, t, 2 * e, -gf + 1 - t));
      shape(x, grad(x, m + e, 0, m + bw, 0, st[0], '#f6c78e'), x => {
        x.moveTo(m + bw, t);
        x.lineTo(m + e, t);
        x.lineTo(m + e, -gf + 1);
        x.lineTo(m + bw, -gf - 2);
      });
      shape(x, SLATE(x), x => {
        x.moveTo(m - bw - 1.5, t + 1);
        x.quadraticCurveTo(m - 7, t - 4, m, t - 19);
        x.quadraticCurveTo(m + 7, t - 4, m + bw + 1.5, t + 1);
      });
      box(x, '#ffe2b0aa', m - bw - 1.5, t - 0.5, 2 * bw + 3, 2.4, 1.2);
      for (let r = 0; r < fl - 1; r++) {
        const y = -h + 6 + r * fh,
          li = rnd(sd * 3 + r * 5 + i * 11) > 0.4;
        sash(x, m - 6.8, y, 13.6, 19, li);
        box(x, li ? '#f4bd70' : '#5c4263', m - bw + 1.4, y + 1, 3, 17.5, 0.8);
        box(x, li ? '#ffd88c' : '#6d5074', m + e + 1.2, y + 1, 3, 17.5, 0.8);
        if (r) box(x, '#ffe2b055', m - bw, y - 7, 2 * bw, 1.6);
      }
    } else for (let r = 0; r < fl - 1; r++) for (const o of [-11.5, 2.5]) sash(x, m + o, -h + 7 + r * fh, 9, 18, rnd(sd + r * 7 + i * 3 + o) > 0.45);
  }
  box(x, '#ffe2b088', l, -h - 1.5, w, 3, 1);
  box(x, '#5a263022', l, -h + 1.5, w, 2.5);
  // shops
  const sc = [
    ['#3f6f73', '#f6e3c0'],
    ['#8c2f39', '#f6e3c0'],
    ['#4a3a63', '#ffcf7d']
  ][Math.floor(rnd(sd + 6) * 3)];
  box(x, grad(x, 0, -gf, 0, 0, '#40263f', '#2d1a30'), l, -gf + 1, w, gf + 3);
  box(x, sc[0], l + 2, -gf + 2, w - 4, 6.5, 1.5);
  box(x, '#ffe2b099', l, -gf - 1, w, 2.4, 1);
  const sw = (w - 20) / 2;
  for (const a of [l + 4, l + w - 4 - sw + 4]) {
    const ww = sw - 5;
    box(x, grad(x, 0, -24, 0, -4, '#fff0bd', '#f9b45c'), a, -24, ww, 20, 1.8);
    x.fillStyle = '#7a3f3a';
    for (let q = 1; q < 3; q++) x.fillRect(a + (ww * q) / 3 - 0.5, -24, 1, 20);
    for (let q = 0; q < 5; q++) {
      x.fillStyle = ['#b9574a', '#3f6f73', '#8c5a6b'][(q + Math.floor(sd)) % 3];
      x.beginPath();
      x.arc(a + (ww * (q + 0.5)) / 5, -6, 2.6 + rnd(sd + q) * 1.6, Math.PI, 0);
      x.fill();
    }
    const ns = Math.round(ww / 6),
      aw = (ww + 4) / ns;
    for (let q = 0; q < ns; q++) {
      x.fillStyle = q % 2 ? sc[1] : sc[0];
      x.beginPath();
      x.moveTo(a - 1 + q * aw * 0.98, -27);
      x.lineTo(a - 2 + q * aw, -19);
      x.arc(a - 2 + (q + 0.5) * aw, -19, aw / 2, Math.PI, 0, true);
      x.lineTo(a - 1 + (q + 1) * aw * 0.98, -27);
      x.fill();
    }
  }
  shape(x, '#1f1226', x => {
    x.moveTo(-5, 4);
    x.lineTo(-5, -17);
    x.arc(0, -17, 5, Math.PI, 0);
    x.lineTo(5, 4);
  });
  box(x, '#ffcf7d', -1.6, -21, 3.2, 3.2, 1.6);
}
function treeArt(x, w, sd) {
  shape(x, '#5a3636', x => {
    x.moveTo(-3.5, 4);
    x.quadraticCurveTo(-1.5, -10, -2, -26);
    x.lineTo(2, -26);
    x.quadraticCurveTo(1.5, -10, 3.5, 4);
  });
  for (const [f, o] of [
    ['#6b6a3c', 0],
    ['#87803f', 3],
    ['#a8954a', 6]
  ])
    shape(x, f, x => {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + sd,
          r = (13 - o * 0.9) * (1 - (i % 3) * 0.12);
        x.moveTo(99, 0);
        x.moveTo(Math.cos(a) * (11 - o) + o * 0.9 + r, -37 + Math.sin(a) * (9 - o * 0.8) - o * 0.9);
        x.arc(Math.cos(a) * (11 - o) + o * 0.9, -37 + Math.sin(a) * (9 - o * 0.8) - o * 0.9, r * 0.8, 0, 7);
      }
    });
}
function lampArt(x) {
  const g = x.createRadialGradient(0, -42, 1, 0, -42, 15);
  g.addColorStop(0, '#fff0bdcc');
  g.addColorStop(1, '#fff0bd00');
  shape(x, g, x => x.arc(0, -42, 15, 0, 7));
  shape(x, '#33203d', x => {
    x.moveTo(-3, 4);
    x.lineTo(-2.4, -5);
    x.lineTo(-1, -8);
    x.lineTo(-0.8, -37);
    x.lineTo(0.8, -37);
    x.lineTo(1, -8);
    x.lineTo(2.4, -5);
    x.lineTo(3, 4);
  });
  box(x, '#33203d', -4.5, -34, 9, 1.3, 0.6);
  shape(x, '#fff0bd', x => {
    x.moveTo(-2.4, -37);
    x.lineTo(-3.6, -45);
    x.lineTo(3.6, -45);
    x.lineTo(2.4, -37);
  });
  shape(x, '#33203d', x => {
    x.moveTo(-4.4, -44.6);
    x.quadraticCurveTo(0, -47, 0, -51);
    x.quadraticCurveTo(0, -47, 4.4, -44.6);
  });
}
function shipyardArt(x, w) {
  // saw-tooth shed
  const l = -w / 2;
  for (let i = 0; i < 3; i++) {
    const a = l + i * 25;
    shape(x, SLATE(x), x => {
      x.moveTo(a, -44);
      x.quadraticCurveTo(a + 12, -50, a + 21, -62);
      x.lineTo(a + 25, -62);
      x.lineTo(a + 25, -44);
    });
    box(x, '#ffd88c', a + 20.5, -59, 3, 13, 1);
  }
  box(x, grad(x, l, 0, l + 75, 0, '#7c3b37', '#b0614a'), l, -45, 75, 49);
  for (let i = 0; i < 5; i++) sash(x, l + 6 + i * 14, -37, 7, 13, i % 3 !== 1, 1);
  shape(x, '#2d1a30', x => {
    x.moveTo(l + 26, 4);
    x.lineTo(l + 26, -14);
    x.quadraticCurveTo(l + 38, -21, l + 50, -14);
    x.lineTo(l + 50, 4);
  });
  const a = l + 118,
    b = w / 2 - 14;
  const hull = x => {
    x.moveTo(a - 20, -74);
    x.quadraticCurveTo((a + b) / 2, -60, b + 16, -84);
    x.bezierCurveTo(b + 8, -50, b - 6, -22, b - 22, -13);
    x.lineTo(a + 18, -13);
    x.bezierCurveTo(a - 6, -18, a - 4, -46, a - 20, -74);
  };
  // staging behind, props and keel blocks that carry the weight down to the slip
  x.strokeStyle = '#8a5a4a';
  x.lineWidth = 2;
  x.beginPath();
  for (let q = a - 14; q < b + 22; q += 26) {
    x.moveTo(q, 4);
    x.lineTo(q, -100);
  }
  x.stroke();
  x.lineWidth = 1.6;
  x.beginPath();
  for (const y of [-94, -66, -38]) {
    x.moveTo(a - 20, y);
    x.lineTo(b + 20, y);
  }
  x.stroke();
  for (let q = a + 22; q < b - 22; q += 17) box(x, '#6b4038', q, -14, 9, 18, 1);
  shape(x, grad(x, 0, -80, 0, -12, '#5c4263', '#33203d'), hull);
  x.save();
  x.beginPath();
  hull(x);
  x.clip();
  shape(x, '#a8483f', x => {
    x.moveTo(a - 30, -27);
    x.quadraticCurveTo((a + b) / 2, -24, b + 30, -30);
    x.lineTo(b + 30, 0);
    x.lineTo(a - 30, 0);
  });
  x.strokeStyle = '#ffe2b022';
  x.lineWidth = 1;
  x.beginPath();
  for (let y = -70; y < -14; y += 9) {
    x.moveTo(a - 30, y + 3);
    x.quadraticCurveTo((a + b) / 2, y + 9, b + 30, y - 3);
  }
  for (let q = a - 20; q < b + 20; q += 22) {
    x.moveTo(q, -90);
    x.lineTo(q, -10);
  }
  x.stroke();
  x.fillStyle = '#ffcf9a30';
  x.beginPath();
  x.moveTo(b + 30, -95);
  x.lineTo(b - 30, -95);
  x.quadraticCurveTo(b - 10, -50, b - 45, -10);
  x.lineTo(b + 30, -10);
  x.fill();
  x.restore();
  x.strokeStyle = '#6b4038';
  x.lineWidth = 2.2;
  x.beginPath();
  for (const [q, d] of [
    [a + 8, -24],
    [a + 60, -20],
    [b - 60, 20],
    [b - 14, 26]
  ]) {
    x.moveTo(q, -34);
    x.lineTo(q + d, 4);
  }
  x.stroke();
  x.strokeStyle = '#33203d';
  for (const [q, d] of [
    [a + 40, 1],
    [b - 50, -1]
  ]) {
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(q, 4);
    x.lineTo(q, -150);
    x.stroke();
    x.lineWidth = 2.2;
    x.beginPath();
    x.moveTo(q, -96);
    x.lineTo(q + d * 66, -168);
    x.lineTo(q, -150);
    x.moveTo(q, -96);
    x.lineTo(q - d * 16, -120);
    x.lineTo(q, -150);
    x.stroke();
    x.lineWidth = 1.1;
    x.beginPath();
    for (let i = 1; i < 6; i++) {
      x.moveTo(q + (d * 66 * i) / 6, -96 - (72 * i) / 6);
      x.lineTo(q + (d * 66 * (i - 0.4)) / 6, -150 - (18 * (i - 0.4)) / 6);
    }
    x.moveTo(q + d * 66, -168);
    x.lineTo(q + d * 66, -112);
    x.stroke();
    box(x, '#a8483f', q + d * 66 - 9, -113, 18, 4, 1);
    shape(x, '#33203d', x => x.arc(q + d * 66, -168, 3, 0, 7));
  }
}
function millArt(x, w) {
  const l = -w / 2,
    p = 186;
  shape(x, SLATE(x), x => {
    x.moveTo(l - 2, -121);
    x.lineTo(l + 16, -139);
    x.quadraticCurveTo(l + 18, -141, l + 22, -141);
    x.lineTo(l + p - 22, -141);
    x.quadraticCurveTo(l + p - 18, -141, l + p - 16, -139);
    x.lineTo(l + p + 2, -121);
  });
  box(x, grad(x, l, 0, l + p, 0, '#8f3f38', '#c0614a'), l, -122, p, 126);
  x.fillStyle = '#4a203012';
  for (let y = -118; y < 0; y += 4) x.fillRect(l, y, p, 1);
  for (let r = 0; r < 5; r++) {
    for (let i = 0; i < 8; i++) if (i !== 4) sash(x, l + 8 + i * 22.5, -115 + r * 23, 11, 16, rnd(r * 7 + i * 3 + 41) > 0.38, 1);
    box(x, '#ffd9a633', l, -94 + r * 23, p, 1.4);
  }
  const t = l + 4 * 22.5 + 13.5;
  box(x, grad(x, t - 15, 0, t + 15, 0, '#9c463c', '#d17a58'), t - 15, -150, 30, 154, 1);
  for (let r = 0; r < 5; r++) sash(x, t - 4, -132 + r * 24, 8, 14, r % 2, 1);
  box(x, '#ffe2b088', t - 17, -151, 34, 3, 1);
  shape(x, SLATE(x), x => {
    x.moveTo(t - 16, -151);
    x.bezierCurveTo(t - 16, -168, t - 3, -166, t, -184);
    x.bezierCurveTo(t + 3, -166, t + 16, -168, t + 16, -151);
  });
  const q = w / 2 - 18;
  shape(x, grad(x, q - 11, 0, q + 11, 0, '#80382f', '#cc7552'), x => {
    x.moveTo(q - 12, 4);
    x.lineTo(q - 6.5, -176);
    x.lineTo(q + 6.5, -176);
    x.lineTo(q + 12, 4);
  });
  box(x, '#6d2f2c', q - 9, -182, 18, 5, 1.5);
  box(x, '#e0a06888', q - 8, -170, 16, 2, 1);
  box(x, '#8f3f38', q - 22, -18, 40, 22, 1);
}
function universityArt(x, w) {
  const st = ['#c39a80', '#8b6460'],
    W2 = 178;
  const wall = (a, p, h) => box(x, grad(x, a, 0, a + p, 0, st[1], st[0]), a, -h, p, h + 4);
  // two long wings, windows set out between the turrets so none is cut
  for (const d of [-1, 1]) {
    const a = d < 0 ? -W2 : 22,
      p = W2 - 22;
    shape(x, SLATE(x), x => {
      x.moveTo(a, -74);
      x.lineTo(a + 4, -90);
      x.lineTo(a + p - 4, -90);
      x.lineTo(a + p, -74);
    });
    wall(a, p, 75);
    box(x, '#ffe2b077', a, -76, p, 2.4, 1);
    for (const g of [a + p * 0.28, a + p * 0.72]) {
      shape(x, st[0], x => {
        x.moveTo(g - 11, -73);
        x.lineTo(g, -94);
        x.lineTo(g + 11, -73);
      });
      shape(x, '#5c4263', x => x.arc(g, -79, 3, 0, 7));
    }
    for (let i = 0; i < 9; i++) {
      const q = (d < 0 ? a + 19 : a + 9) + (i * (p - 28)) / 8 - 3.5;
      sash(x, q, -67, 7, 15, rnd(i * 3 + d) > 0.4, 1);
      sash(x, q, -43, 7, 17, rnd(i * 5 + d + 2) > 0.45, 1);
    }
  }
  for (const q of [-W2, W2]) {
    wall(q - 10, 20, 102);
    sash(x, q - 3.5, -92, 7, 14, 1, 1);
    sash(x, q - 3.5, -66, 7, 14, 0, 1);
    sash(x, q - 3.5, -42, 7, 14, 1, 1);
    box(x, '#ffe2b077', q - 11.5, -103, 23, 2.6, 1);
    shape(x, SLATE(x), x => {
      x.moveTo(q - 11, -103);
      x.quadraticCurveTo(q - 3, -112, q, -134);
      x.quadraticCurveTo(q + 3, -112, q + 11, -103);
    });
  }
  // the tower and its open spire
  wall(-22, 44, 150);
  for (const q of [-22, 17]) box(x, '#7d5856', q, -150, 5, 154);
  for (const y of [-141, -112]) {
    for (const q of [-11, 3])
      shape(x, '#4a3357', x => {
        x.moveTo(q, y + 22);
        x.lineTo(q, y + 6);
        x.quadraticCurveTo(q, y + 1, q + 4, y - 3);
        x.quadraticCurveTo(q + 8, y + 1, q + 8, y + 6);
        x.lineTo(q + 8, y + 22);
      });
    box(x, '#ffe2b066', -22, y + 25, 44, 1.8, 0.8);
  }
  shape(x, '#fff0d6', x => x.arc(0, -76, 6.5, 0, 7));
  x.strokeStyle = '#33203d';
  x.lineWidth = 1.2;
  x.beginPath();
  x.moveTo(0, -80.5);
  x.lineTo(0, -76);
  x.lineTo(3, -74);
  x.stroke();
  shape(x, '#33203d', x => {
    x.moveTo(-8, 4);
    x.lineTo(-8, -34);
    x.quadraticCurveTo(-7, -44, 0, -50);
    x.quadraticCurveTo(7, -44, 8, -34);
    x.lineTo(8, 4);
  });
  box(x, '#ffe2b088', -24, -152, 48, 3, 1);
  for (const q of [-20, 20])
    shape(x, st[1], x => {
      x.moveTo(q - 4, -150);
      x.lineTo(q - 3.5, -160);
      x.lineTo(q, -174);
      x.lineTo(q + 3.5, -160);
      x.lineTo(q + 4, -150);
    });
  shape(x, grad(x, -15, 0, 15, 0, '#6a4c62', '#a87d72'), x => {
    x.moveTo(-15, -151);
    x.quadraticCurveTo(-5, -172, 0, -212);
    x.quadraticCurveTo(5, -172, 15, -151);
  });
  for (const [y, r] of [
    [-160, 3],
    [-171, 2.3],
    [-181, 1.6]
  ])
    for (const q of [-1, 1]) shape(x, '#f7b98a', x => x.ellipse(q * r * 1.25, y, r * 0.7, r * 1.3, 0, 0, 7));
  // grass laid in front, so the walls disappear into the hill
  shape(x, grad(x, 0, -24, 0, 4, '#9a9248', '#6b6a3c'), x => {
    x.moveTo(-w / 2, 5);
    x.bezierCurveTo(-w / 2 + 50, 2, -W2, -19, -110, -20);
    x.quadraticCurveTo(0, -25, 110, -20);
    x.bezierCurveTo(W2, -19, w / 2 - 50, 2, w / 2, 5);
  });
  for (let i = 0; i < 9; i++)
    shape(x, i % 2 ? '#6b6a3c' : '#87803f', x => {
      const q = -150 + i * 37 + rnd(i) * 12;
      x.ellipse(q, -13 + Math.abs(q) * 0.05, 10, 7, 0, 0, 7);
    });
}
function churchArt(x) {
  const st = ['#e0ab78', '#a9744f'];
  shape(x, SLATE(x), x => {
    x.moveTo(-6, -52);
    x.lineTo(6, -82);
    x.lineTo(62, -82);
    x.lineTo(70, -52);
  });
  box(x, grad(x, -8, 0, 68, 0, st[1], st[0]), -6, -53, 74, 57);
  for (let i = 0; i < 4; i++) {
    sash(x, 14 + i * 13.5, -44, 6, 28, i !== 1, 1);
    box(x, '#8f5f45', 9 + i * 13.5, -46, 2.4, 50, 1);
  }
  box(x, '#8f5f45', 64, -46, 3, 50, 1);
  box(x, grad(x, -38, 0, -6, 0, st[1], st[0]), -38, -98, 32, 102);
  for (const q of [-40, -8]) box(x, '#a9744f', q, -90, 4, 94, 1.5);
  sash(x, -28, -88, 5, 22, 1, 1);
  sash(x, -20.5, -88, 5, 22, 1, 1);
  shape(x, '#fff0bd', x => x.arc(-22, -54, 6, 0, 7));
  x.strokeStyle = '#8f5f45';
  x.lineWidth = 1;
  x.beginPath();
  for (let i = 0; i < 3; i++) {
    x.moveTo(-22 + Math.cos(i * 1.05) * 6, -54 + Math.sin(i * 1.05) * 6);
    x.lineTo(-22 - Math.cos(i * 1.05) * 6, -54 - Math.sin(i * 1.05) * 6);
  }
  x.stroke();
  shape(x, '#4a2a38', x => {
    x.moveTo(-29, 4);
    x.lineTo(-29, -20);
    x.quadraticCurveTo(-28, -29, -22, -34);
    x.quadraticCurveTo(-16, -29, -15, -20);
    x.lineTo(-15, 4);
  });
  for (const q of [-36, -8])
    shape(x, st[1], x => {
      x.moveTo(q - 3, -97);
      x.lineTo(q, -114);
      x.lineTo(q + 3, -97);
    });
  box(x, '#ffe2b088', -40, -99, 36, 3, 1);
  shape(x, SLATE(x), x => {
    x.moveTo(-36, -99);
    x.quadraticCurveTo(-26, -122, -22, -168);
    x.quadraticCurveTo(-18, -122, -8, -99);
  });
  box(x, '#ffcf7d', -22.6, -176, 1.3, 9);
  box(x, '#ffcf7d', -24.6, -173.5, 5.3, 1.3);
}
function steamerArt(x) {
  box(x, '#33203d', -74, -66, 1.8, 50);
  x.strokeStyle = '#33203d88';
  x.lineWidth = 0.8;
  x.beginPath();
  x.moveTo(-73, -65);
  x.lineTo(-100, -19);
  x.moveTo(-73, -65);
  x.lineTo(-15, -60);
  x.stroke();
  box(x, grad(x, -15, 0, 3, 0, '#c95a1c', '#ff9a4a'), -16, -76, 17, 46, 2);
  box(x, '#33203d', -17, -77, 19, 9, 2);
  box(x, '#fff0d6', -60, -35, 116, 20, 3);
  box(x, '#c98a58', -64, -37, 124, 3, 1.5);
  for (let i = 0; i < 9; i++) box(x, i % 4 === 1 ? '#ffd88c' : '#3f6f73', -54 + i * 12.5, -30, 7, 8, 2.5);
  shape(x, grad(x, 0, -20, 0, 6, '#5c4263', '#2d1a30'), x => {
    x.moveTo(-104, -22);
    x.quadraticCurveTo(0, -14, 110, -24);
    x.quadraticCurveTo(98, -4, 86, 8);
    x.lineTo(-88, 8);
    x.quadraticCurveTo(-100, -4, -104, -22);
  });
  x.strokeStyle = '#ffcf7d';
  x.lineWidth = 1.3;
  x.beginPath();
  x.moveTo(-103, -19);
  x.quadraticCurveTo(0, -11, 108, -21);
  x.stroke();
  shape(x, '#b9574a', x => x.arc(34, -6, 19, Math.PI, 0));
  x.strokeStyle = '#ffe2b0';
  x.lineWidth = 1.4;
  x.beginPath();
  for (let i = 1; i < 6; i++) {
    const a = Math.PI + (i * Math.PI) / 6;
    x.moveTo(34 + Math.cos(a) * 6, -6 + Math.sin(a) * 6);
    x.lineTo(34 + Math.cos(a) * 16, -6 + Math.sin(a) * 16);
  }
  x.stroke();
}
function tramArt(x) {
  // horse tram: electric ones came two years after the Subway
  box(x, '#33203d', -37, -9, 68, 7, 2);
  for (const q of [-22, 16]) {
    shape(x, '#33203d', x => x.arc(q, -4.5, 5.5, 0, 7));
    shape(x, '#b98a80', x => x.arc(q, -4.5, 2.2, 0, 7));
  }
  box(x, grad(x, 0, -30, 0, -6, '#d98a3a', '#a8582a'), -40, -31, 74, 25, 3);
  for (let i = 0; i < 6; i++) box(x, grad(x, 0, -28, 0, -16, '#fff0bd', '#ffc56b'), -35 + i * 11.2, -28, 8, 11, 2);
  box(x, '#f6e3c0', -40, -14, 74, 2.5);
  box(x, '#f6e3c0', -43, -34, 80, 3.5, 1.5);
  x.strokeStyle = '#33203d';
  x.lineWidth = 1;
  x.beginPath();
  x.moveTo(-40, -43);
  x.lineTo(34, -43);
  for (let i = 0; i < 9; i++) {
    x.moveTo(-40 + i * 9.25, -43);
    x.lineTo(-40 + i * 9.25, -34);
  }
  x.stroke();
  for (let i = 0; i < 5; i++) {
    shape(x, ['#7a2f3b', '#4a3a63', '#5a3636'][i % 3], x => x.roundRect(-33 + i * 14, -44, 6, 10, 2));
    shape(x, '#a8623f', x => x.arc(-30 + i * 14, -46, 2.4, 0, 7));
    box(x, '#2d1a30', -32.5 + i * 14, -49.5, 5, 2.6, 1);
  }
  const h = '#eadbd2';
  x.strokeStyle = '#33203d';
  x.lineWidth = 1;
  x.beginPath();
  x.moveTo(34, -12);
  x.lineTo(70, -15);
  x.stroke();
  shape(x, h, x => {
    x.moveTo(46, -19);
    x.bezierCurveTo(52, -23, 62, -19, 68, -21);
    x.quadraticCurveTo(73, -28, 77, -31);
    x.lineTo(78, -33.5);
    x.lineTo(80, -31);
    x.quadraticCurveTo(84, -28, 86, -25);
    x.quadraticCurveTo(85, -23, 82, -24);
    x.quadraticCurveTo(78, -25, 75, -15);
    x.quadraticCurveTo(72, -10, 66, -10.5);
    x.quadraticCurveTo(56, -8, 49, -11);
    x.quadraticCurveTo(44, -14, 46, -19);
  });
  x.strokeStyle = h;
  x.lineCap = 'round';
  x.lineWidth = 2.6;
  x.beginPath();
  x.moveTo(48, -12);
  x.lineTo(45, -6);
  x.lineTo(47, 1);
  x.moveTo(52, -11);
  x.lineTo(54, -5);
  x.lineTo(52, 1);
  x.moveTo(69, -11);
  x.lineTo(68, -5);
  x.lineTo(66, 1);
  x.moveTo(72, -12);
  x.lineTo(77, -7);
  x.lineTo(75, -1);
  x.stroke();
  x.strokeStyle = '#33203d';
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(46, -18);
  x.quadraticCurveTo(41, -14, 42, -6);
  x.moveTo(77, -31);
  x.quadraticCurveTo(72, -26, 69, -21);
  x.stroke();
}
function kioskArt(x) {
  box(x, grad(x, -30, 0, 30, 0, '#cdb08c', '#fff0d6'), -30, -37, 60, 41, 2);
  for (const q of [-26, 19]) sash(x, q, -29, 7, 16, 1, 1);
  shape(x, '#2d1a30', x => {
    x.moveTo(-12, 4);
    x.lineTo(-12, -18);
    x.arc(0, -18, 12, Math.PI, 0);
    x.lineTo(12, 4);
  });
  shape(x, '#ffc56b66', x => {
    x.moveTo(-9, 4);
    x.lineTo(-9, -18);
    x.arc(0, -18, 9, Math.PI, 0);
    x.lineTo(9, 4);
  });
  shape(x, grad(x, 0, -66, 0, -36, '#b9434a', '#7a2530'), x => {
    x.moveTo(-46, -35);
    x.quadraticCurveTo(-40, -40, -38, -50);
    x.quadraticCurveTo(-36, -57, -28, -57);
    x.quadraticCurveTo(-8, -58, 0, -67);
    x.quadraticCurveTo(8, -58, 28, -57);
    x.quadraticCurveTo(36, -57, 38, -50);
    x.quadraticCurveTo(40, -40, 46, -35);
  });
  box(x, '#ffe2b0', -46, -36.5, 92, 2.6, 1.3);
  shape(x, '#ffcf7d', x => x.arc(0, -68, 2.6, 0, 7));
  x.fillStyle = '#fff';
  x.font = '800 12px ' + FONT;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('SUBWAY', 0, -46);
}

/** Everything on the street: width, height, drawing and which version of it. The width of a tenement depends on the size of the game. */
const THINGS = {
  ship: [440, 176, shipyardArt],
  mill: [240, 190, millArt],
  kirk: [150, 180, churchArt],
  uni: [470, 216, universityArt],
  steamer: [220, 86, steamerArt],
  tram: [150, 54, tramArt],
  kiosk: [94, 74, kioskArt],
  lamp: [32, 60, lampArt]
};
for (let i = 0; i < 9; i++) THINGS['ten' + i] = [0, 186, tenementArt, i + 1];
for (let i = 0; i < 3; i++) THINGS['tree' + i] = [50, 64, treeArt, i];
for (let i = 0; i < 8; i++) THINGS['per' + i] = [12, 28, personArt, i];
const NAMES = Object.keys(THINGS);

const pictures = {};
let size = '';
const widthOf = (name, tenement) => THINGS[name][0] || tenement;
function picture(G, k, name, tenement) {
  const q = k * G.d,
    now = q.toFixed(6) + ' ' + tenement.toFixed(3);
  if (size !== now) {
    for (const n in pictures) delete pictures[n];
    size = now;
  }
  let e = pictures[name];
  if (!e) {
    const [, h, art, sd] = THINGS[name],
      w = widthOf(name, tenement);
    e = pictures[name] = document.createElement('canvas');
    e.width = Math.ceil((w + 40) * q);
    e.height = Math.ceil((h + 8) * q);
    const x = e.getContext('2d');
    x.scale(q, q);
    x.translate(w / 2 + 20, h);
    art(x, w, sd);
  }
  return e;
}
/** Puts a thing on the street if it is in view: cx is its middle, gy the street, k the scale, tenement the width of one. */
export function put(G, k, gy, name, cx, tenement) {
  const w = widthOf(name, tenement);
  if (cx + (w / 2 + 20) * k < 0 || cx - (w / 2 + 20) * k > G.w) return;
  const e = picture(G, k, name, tenement);
  G.x.drawImage(e, cx - (w / 2 + 20) * k, gy - THINGS[name][1] * k, e.width / G.d, e.height / G.d);
}
/** Makes one picture that is still missing. Called once a frame, so that nothing has to be drawn in full in the middle of a shift. */
export function prepare(G, k, tenement) {
  const name = NAMES.find(n => !pictures[n]);
  if (name) picture(G, k, name, tenement);
}
