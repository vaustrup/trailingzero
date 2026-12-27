// @ts-nocheck: plain JS, like the globe
// The places on the map: stations, the Clyde and the lines that were never built. Units are pixels of a flat map; one is about 15 m.
import { clamp } from './draw.js';

const U = 256 * 8192,
  K = 1527 / 1920,
  my = la => (1 - Math.asinh(Math.tan((la * Math.PI) / 180)) / Math.PI) / 2;
export const pt = (la, lo) => [763.5 + ((lo + 4.283) / 360) * U * K, 416 + (my(la) - my(55.862)) * U * K];
// clockwise
export const ST = [
  ['Hillhead', 55.8752, -4.2934],
  ['Kelvinbridge', 55.8746, -4.2804],
  ['St George’s Cross', 55.8717, -4.2695],
  ['Cowcaddens', 55.8683, -4.2593],
  ['Buchanan Street', 55.8625, -4.2532],
  ['St Enoch', 55.8574, -4.2554],
  ['Bridge Street', 55.8517, -4.2586],
  ['West Street', 55.8497, -4.2659],
  ['Shields Road', 55.85, -4.2756],
  ['Kinning Park', 55.8503, -4.288],
  ['Cessnock', 55.8524, -4.2949],
  ['Ibrox', 55.8547, -4.3049],
  ['Govan', 55.8623, -4.3106],
  ['Partick', 55.8699, -4.3088],
  ['Kelvinhall', 55.8706, -4.3]
].map(([n, a, b]) => ({ n, p: pt(a, b) }));
export const CX = ST.reduce((a, s) => a + s.p[0], 0) / 15,
  CY = ST.reduce((a, s) => a + s.p[1], 0) / 15,
  R = 112;
ST.forEach((s, i) => {
  const a = ((-112 + i * 24) * Math.PI) / 180;
  s.c = [CX + R * Math.cos(a), CY + R * Math.sin(a)];
  s.a = a;
});
const river = [
  [-160, -190],
  [0, 0],
  [120, 100],
  [278, 215],
  [330, 258],
  [400, 300],
  [440, 322],
  [500, 350],
  [560, 364],
  [600, 374],
  [640, 390],
  [680, 414],
  [700, 430],
  [740, 449],
  [800, 463],
  [850, 466],
  [885, 468],
  [912, 482],
  [938, 506],
  [965, 530],
  [985, 556],
  [966, 584],
  [985, 601],
  [1012, 588],
  [1034, 582],
  [1048, 612],
  [1062, 650],
  [1085, 650],
  [1080, 618],
  [1092, 585],
  [1122, 566],
  [1140, 600],
  [1150, 640],
  [1190, 664],
  [1214, 640],
  [1200, 608],
  [1238, 618],
  [1250, 690],
  [1270, 735],
  [1310, 716],
  [1340, 690],
  [1400, 662],
  [1480, 652],
  [1600, 640],
  [1800, 700]
];
export const spline = (P, closed, n = 14) => {
  const o = [],
    L = P.length,
    g = i => (closed ? P[(i + L) % L] : P[clamp(i, 0, L - 1)]);
  for (let i = 0; i < (closed ? L : L - 1); i++)
    for (let k = 0; k < n; k++) {
      const t = k / n,
        a = g(i - 1),
        b = g(i),
        c = g(i + 1),
        d = g(i + 2),
        f = j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      o.push([f(0), f(1)]);
    }
  if (!closed) o.push(P[L - 1]);
  return o;
};
export const RV = spline(river, false, 8);
export const s = n => ST.find(q => q.n === n).p;
const B = s('Buchanan Street'),
  G = s('Bridge Street');
export const PLANS = [
  { y: 1896, r: [], l: [] },
  {
    y: 1937,
    r: [
      [B, [935, 335], [968, 315], [1010, 234], [1060, 215], [1228, 173]],
      [G, [850, 620], [790, 735], [941, 742]]
    ],
    l: [
      ['Robroyston', 1228, 173],
      ['Springburn', 1010, 234],
      ['King’s Park', 941, 742]
    ]
  },
  {
    y: 1944,
    r: [[B, [935, 372], [1089, 348], [1231, 421], [1185, 460], [1130, 530], [1086, 587], [1010, 590], [935, 548], G]],
    l: [
      ['Blochairn', 1089, 348],
      ['Carntyne', 1231, 421],
      ['Dalmarnock', 1086, 587]
    ]
  },
  {
    y: 1948,
    r: [
      [s('Kelvinbridge'), [700, 268], [560, 150], [400, 60], [175, -104]],
      [s('Kinning Park'), [600, 530], [420, 545], [110, 552]],
      [s('Kinning Park'), [735, 620], [712, 719], [480, 840], [268, 928]],
      [B, [1080, 400], [1231, 390], [1390, 376]],
      [B, [1000, 455], [1160, 500], [1414, 563]]
    ],
    l: [
      ['Duntocher', 175, -104],
      ['Paisley', 110, 552],
      ['Barrhead', 268, 928],
      ['Queenslie', 1390, 376],
      ['Mount Vernon', 1414, 563]
    ]
  },
  {
    y: 1954,
    r: [
      [
        [940, 458],
        [810, 420],
        [662, 350],
        [645, 187],
        [410, 87],
        [337, 45]
      ],
      [
        [940, 458],
        [925, 560],
        [950, 730],
        [985, 903]
      ]
    ],
    l: [
      ['Drumchapel', 337, 45],
      ['Kelvindale', 645, 187],
      ['Glasgow Cross', 940, 458],
      ['Castlemilk', 985, 903]
    ]
  },
  {
    y: 1988,
    r: [
      [s('Govan'), [400, 430], [200, 400], [68, 391]],
      [s('Hillhead'), [692, 245], [747, 209], [790, 190], [726, 78]],
      [B, [960, 437], [915, 503], G]
    ],
    l: [
      ['Glasgow Airport', 68, 391],
      ['Summerston', 726, 78],
      ['High Street', 960, 437]
    ]
  },
  {
    y: 2007,
    r: [
      [B, [965, 385], [1060, 405], [1095, 425], [1135, 500], [1080, 575], [1010, 570], [915, 525], G],
      [
        [755, 425],
        [715, 320],
        [700, 262],
        [747, 209]
      ],
      [s('Shields Road'), [745, 610], [735, 682], [800, 705], [842, 765]]
    ],
    l: [
      ['Exhibition Centre', 755, 425],
      ['Celtic Park', 1135, 500],
      ['St Mungo’s', 965, 385],
      ['Maryhill', 747, 209],
      ['Cathcart', 842, 765]
    ]
  }
];
PLANS.forEach(p => (p.s = p.r.map(q => spline(q, false, 12))));
