// The map of this story: where it stops, what it colours and what it draws. How the options work:
// src/lib/zoom-map/README.md. The border files are described in README.md next to this file.
import type { ZoomMapOptions } from '#lib/zoom-map/types.ts';
import { blocked, bus, detour, ferry, llivia, railway, short } from './routes.ts';


/** How far a route is drawn when the next stop is far away: it runs back while the map zooms out from `km`, before it gets too small to see. */
const back = (m: { span: number }, done: number, km: number) => Math.min(done, Math.max(0, 1 - Math.log2(Math.max(1, m.span / km)) / 1.8));

export const map: ZoomMapOptions = {
  // Yellow is the country around, pink the piece inside it (pink is drawn on top). The colours are in look.css.
  palette: { yellow: 'var(--host)', pink: 'var(--ex)' },
  colours: {
    CA: 'yellow', UY: 'yellow', MZ: 'yellow', MA: 'yellow', FR: 'yellow', KG: 'yellow', AE: 'yellow', NL: 'yellow', BD: 'yellow',
    US: 'pink', AR: 'pink', MW: 'pink', ES: 'pink', DE: 'pink', UZ: 'pink', OM: 'pink', BE: 'pink', IN: 'pink',
    // overseas territories, in the colour of their country
    GF: 'yellow', NC: 'yellow', TF: 'yellow', PR: 'pink'
  },
  labels: { AE: 'UAE' },

  // `show` numbers: parallel (the 49th), bus, ferry, llivia, rail and detour (how far
  // each route has been drawn), river (the sand and mud that joined two
  // countries), old (the borders of India and Bangladesh before 2015)
  defaults: { river: 1, old: 1 },
  // one per card, in the same order
  stops: [
    { place: 'pr' },
    { at: [-123.02, 49.08], km: 72, place: 'pr', in: ['CA'], show: { parallel: 1 } },
    { at: [-123.055, 48.986], km: 8.5, place: 'pr', in: ['CA', 'US'], show: { parallel: 1 } },
    { at: [-122.9, 49.045], km: 34, place: 'pr', in: ['CA', 'US'], show: { parallel: 1, bus: 1 } },
    { at: [-122.79, 48.86], km: 58, place: 'pr', in: ['CA', 'US'], show: { parallel: 1, ferry: 1 } },
    { at: [-57.9, -34.4], km: 330, place: 'mg', in: ['UY'], show: { river: 0 } },
    { at: [-58.2503, -34.1765], km: 3.4, place: 'mg', in: ['UY', 'AR'], show: { river: 0 } },
    { at: [-58.2525, -34.173], km: 3.6, place: 'mg', in: ['UY', 'AR'], show: { river: 1 } },
    { at: [34.7, -12.0], km: 430, place: 'lk', in: ['MZ'] },
    { at: [34.672, -12.045], km: 24, place: 'lk', in: ['MZ', 'MW'] },
    { at: [34.736, -12.072], km: 15, place: 'lk', in: ['MZ', 'MW'] },
    { at: [-4.4, 35.3], km: 480, place: 'pv', in: ['MA'], show: { river: 0 } },
    { at: [-4.2989, 35.17185], km: 0.43, place: 'pv', in: ['MA', 'ES'], show: { river: 0 } },
    { at: [-4.2983, 35.17155], km: 0.38, place: 'pv', in: ['MA', 'ES'], show: { river: 1 } },
    { at: [1.9, 42.5], km: 300, place: 'll', in: ['FR'] },
    { at: [1.965, 42.459], km: 9.5, place: 'll', in: ['FR', 'ES'], show: { llivia: 1 } },
    { at: [6.2, 50.6], km: 190, place: 'vb', in: ['BE'], show: { rail: 1 } },
    { at: [6.215, 50.59], km: 19, place: 'vb', in: ['BE', 'DE'] },
    { at: [6.2394, 50.5842], km: 0.3, place: 'vb', in: ['BE'] },
    { at: [6.24745, 50.5975], km: 0.3, place: 'vb', in: ['BE', 'DE'] },
    { at: [71.3, 40.5], km: 420, place: 'sk' },
    { at: [71.1, 39.97], km: 40, place: 'sk', in: ['KG', 'UZ'] },
    { at: [71.41, 40.14], km: 64, place: 'sk', in: ['KG', 'UZ'], show: { detour: 1 } },
    { at: [71.17, 40.4], km: 165, place: 'sk' },
    { at: [55.9, 25.0], km: 330, place: 'nw', in: ['AE'] },
    { at: [56.28, 25.278], km: 17, place: 'nw', in: ['AE', 'OM'] },
    { at: [56.281, 25.274], km: 4.2, place: 'nw', in: ['AE', 'OM', 'AE'] },
    { at: [5.0, 51.6], km: 330, place: 'baarle', in: ['NL'] },
    { at: [4.895, 51.431], km: 10.5, place: 'baarle', in: ['NL', 'BE'] },
    { at: [4.929, 51.4388], km: 2.3, place: 'baarle', in: ['NL', 'BE', 'NL'] },
    { at: [4.9185, 51.44375], km: 0.17, place: 'baarle', in: ['NL', 'BE'] },
    { at: [89.0, 26.1], km: 170, place: 'dk', in: ['BD'], show: { old: 1 } },
    { at: [88.768, 26.184], km: 14.5, place: 'dk', in: ['BD', 'IN'], show: { old: 1 } },
    { at: [88.7635, 26.1495], km: 1.35, place: 'dk', in: ['BD', 'IN', 'BD'], show: { old: 1 } },
    { at: [88.76195, 26.14974], km: 0.13, place: 'dk', in: ['BD', 'IN', 'BD', 'IN'], show: { old: 1 } },
    { at: [88.768, 26.17], km: 9, place: 'dk', in: ['BD'], show: { old: 0 } },
    { place: 'dk', show: { old: 0 } }
  ],

  overview: { wide: { lon: -25, across: 0.75 }, narrow: { lon: -16, across: 0.7 } },
  points: [
    { id: 'point-roberts', name: 'Point Roberts', at: [-123.07, 48.985], above: 130 },
    { id: 'martin-garcia', name: 'Martín García', at: [-58.25, -34.18] },
    { id: 'likoma', name: 'Likoma', at: [34.73, -12.06] },
    { id: 'penon', name: 'Peñón de Vélez', at: [-4.3, 35.17], label: [-58, 24] },
    { id: 'llivia', name: 'Llívia', at: [1.98, 42.465], label: [-43, 4] },
    { id: 'vennbahn', name: 'Vennbahn', at: [6.22, 50.59], label: [54, -18] },
    { id: 'sokh', name: 'Sokh', at: [71.14, 39.945], label: [22, -27] },
    { id: 'nahwa', name: 'Nahwa', at: [56.28, 25.27], label: [-44, -3] },
    { id: 'baarle', name: 'Baarle', at: [4.93, 51.44], label: [-16, -44] },
    { id: 'dahala', name: 'Dahala Khagrabari', at: [88.762, 26.15] }
  ],

  // borders that need more than the standard layers, and colours that differ close up
  places: {
    pr: { close: [3.4, 2.3] },
    mg: {
      draw(m) {
        const near = m.clamp((4 - m.ext) / 2) * m.close;
        m.layer('timoteo', near * m.clamp(m.show.river)); // the sandbank that grew onto the island
        m.layer('island', near);
      }
    },
    lk: { colours: { YT: 'yellow' } },
    pv: { draw(m) { m.layer('channel', m.close * (1 - m.show.river), 1); } }, // the water before the sand came
    // Belgium is the country around here, not the piece inside
    vb: { colours: { BE: 'yellow', FR: null, ES: null, NL: null }, draw(m) { m.route(railway, m.show.rail, { style: 'rail' }); } },
    ll: { draw(m) { m.route(llivia, back(m, m.show.llivia, 10)); } },
    sk: {
      colours: { IN: null },
      draw(m) {
        // the short road first, with a cross where it was blocked, then the way round
        const there = m.clamp(m.show.detour * 3), { cx } = m, x = m.x(blocked[0]), y = m.y(blocked[1]);
        if (!there) return;
        m.route(short, there, { style: 'dashed' });
        m.route(detour, m.clamp((m.show.detour - 0.35) / 0.65));
        cx.globalAlpha = m.clamp(there * 4 - 3); cx.lineCap = 'round';
        for (const [colour, width] of [['#fff', 10], [m.ink, 5]] as const) {
          cx.strokeStyle = colour; cx.lineWidth = width; cx.beginPath();
          cx.moveTo(x - 8, y - 8); cx.lineTo(x + 8, y + 8); cx.moveTo(x + 8, y - 8); cx.lineTo(x - 8, y + 8); cx.stroke();
        }
        cx.globalAlpha = 1; cx.lineCap = 'butt';
      }
    },
    nw: { colours: { UZ: null }, draw(m) { m.layer('nahwa', m.clamp((4 - m.ext) / 2)); } },
    baarle: { colours: { DE: null, FR: null }, draw(m) { m.layer('pockets', m.close); } },
    dk: {
      dot: (m) => 1 - m.show.old,
      draw(m) {
        const { cx } = m, near = m.clamp((9 - m.ext) / 3), rings = ['enclave', 'patch', 'field'];
        for (const l of rings) m.layer(l, m.show.old * near);
        // where the borders used to run
        if (m.show.old < 1 && m.ext < 9) {
          cx.globalAlpha = (1 - m.show.old) * 0.4 * near; cx.strokeStyle = m.ink; cx.lineWidth = 1.5; cx.setLineDash([4, 5]);
          for (const l of rings) m.outlines(l, () => { cx.closePath(); cx.stroke(); });
          cx.setLineDash([]); cx.globalAlpha = 1;
        }
        // crop rows in the field
        const rows = m.clamp((0.45 - m.span) / 0.2) * m.show.old;
        if (rows > 0) m.outlines('field', () => {
          const wide = m.km(0.004, 26.15);
          cx.save(); cx.clip();
          cx.globalAlpha = 0.16 * rows; cx.strokeStyle = m.ink; cx.lineWidth = wide * 0.35; cx.translate(m.x(88.76195), m.y(26.14974)); cx.rotate(-0.66);
          cx.beginPath(); for (let i = -30; i <= 30; i++) { cx.moveTo(-60 * wide, i * wide); cx.lineTo(60 * wide, i * wide); }
          cx.stroke(); cx.restore(); cx.globalAlpha = 1;
        });
      }
    }
  },
  draw(m) {
    m.parallel(49.0021, m.show.parallel);
    if (m.span > 5 && m.show.parallel > 0) m.text('49th parallel', m.clamp(m.x(-122.93), 66, m.W - 66), m.y(49.0021) - 13, 14, m.show.parallel);
    m.route(bus, m.show.bus);
    m.route(ferry, back(m, m.show.ferry, 60), { style: 'dashed' });
  },

  names: [
    ['Canada', -122.75, 49.14, 16, 110],
    ['United States', -122.45, 48.9, 20, 110],
    ['Vancouver', -123.1, 49.255, 30, 110, { small: true }],
    ['Blaine', -122.72, 48.965, 20, 110, { small: true }],
    ['Bellingham', -122.5, 48.685, 40, 110, { small: true }],
    ['Point Roberts', -123.055, 48.985, 4, 20],
    ['Point Roberts', -123.06, 48.957, 22, 130, { small: true }],
    ['Canada', -123.06, 49.018, 4, 14],
    ['Argentina', -59.0, -34.85, 100, 700],
    ['Uruguay', -56.7, -33.75, 100, 700],
    ['Buenos Aires', -58.38, -34.6, 100, 700, { small: true }],
    ['Martín García', -58.2512, -34.1822, 1.5, 12],
    ['Uruguay', -58.2565, -34.1697, 1.5, 12, { fade: (m) => m.clamp(m.show.river * 2 - 1) }],
    ['Malawi', 33.75, -12.9, 150, 900],
    ['Mozambique', 36.3, -12.6, 150, 900],
    ['Tanzania', 35.8, -11.0, 150, 900, { small: true }],
    ['Likoma', 34.736, -12.062, 8, 50, { small: true }],
    ['Chizumulu', 34.612, -12.013, 8, 50, { small: true }],
    ['Mozambique', 34.86, -12.09, 12, 50],
    ['Malawian water', 34.738, -12.018, 12, 40, { small: true }],
    ['Morocco', -5.0, 34.2, 150, 900],
    ['Spain', -4.4, 37.1, 150, 900],
    ['Peñón de Vélez', -4.29933, 35.17212, 0.15, 1.2],
    ['Morocco', -4.2971, 35.1703, 0.15, 1.2],
    ['France', 1.2, 43.35, 100, 700],
    ['Spain', 1.0, 41.95, 100, 700],
    ['Aachen', 6.2, 50.81, 80, 400, { small: true, place: 'vb' }],
    ['Andorra', 1.57, 42.54, 100, 500, { small: true }],
    ['France', 1.99, 42.437, 4, 14],
    ['Llívia', 1.984, 42.4695, 4, 20, { small: true }],
    ['Spain', 1.917, 42.418, 4, 14],
    ['Puigcerdà', 1.925, 42.427, 4, 14, { small: true }],
    ['Germany', 7.2, 50.9, 80, 400, { place: 'vb' }],
    ['Belgium', 5.5, 50.3, 80, 400, { place: 'vb' }],
    ['Germany', 6.33, 50.6, 9, 40],
    ['Belgium', 6.12, 50.6, 9, 40],
    ['Mützenich', 6.207, 50.566, 9, 40, { small: true }],
    ['Germany', 6.2414, 50.5846, 0.15, 1],
    ['Belgium', 6.23935, 50.58455, 0.15, 0.6, { small: true }],
    ['Germany', 6.2375, 50.5838, 0.15, 1],
    ['Rückschlag', 6.24735, 50.59755, 0.15, 1],
    ['Kyrgyzstan', 72.65, 41.65, 250, 900, { place: 'sk' }],
    ['Uzbekistan', 71.592, 40.8, 250, 900, { place: 'sk' }],
    ['Tajikistan', 69.6, 39.35, 250, 900, { small: true, place: 'sk' }],
    ['Kyrgyzstan', 71.25, 39.72, 100, 250, { place: 'sk' }],
    ['Uzbekistan', 71.3, 40.6, 100, 250, { place: 'sk' }],
    ['Tajikistan', 70.52, 40.6, 100, 250, { small: true, place: 'sk' }],
    ['Shohimardon', 71.79, 39.9, 90, 250, { small: true, place: 'sk' }],
    ['Vorukh', 70.58, 39.76, 90, 250, { small: true, place: 'sk' }],
    ['Sarvak', 70.62, 41.03, 90, 250, { small: true, place: 'sk' }],
    ['Kyrgyzstan', 71.245, 40.09, 20, 80, { place: 'sk' }],
    ['Rishton', 71.285, 40.39, 40, 110, { small: true, place: 'sk' }],
    ['Vuadil', 71.65, 40.185, 40, 110, { small: true, place: 'sk' }],
    ['Kadamjay', 71.635, 40.125, 40, 110, { small: true, place: 'sk' }],
    ['Sokh', 71.1426, 39.9412, 20, 53, { place: 'sk' }],
    ['UAE', 55.2, 24.5, 150, 700],
    ['Oman', 57.0, 23.7, 150, 700],
    ['UAE', 56.19, 25.33, 8, 30],
    ['Madha, Oman', 56.268, 25.303, 8, 30, { small: true }],
    ['Oman', 56.2934, 25.2644, 2.5, 8],
    ['Nahwa, UAE', 56.279, 25.275, 2, 8],
    ['Netherlands', 5.7, 52.2, 120, 700, { place: 'baarle' }],
    ['Belgium', 4.6, 50.75, 120, 700, { place: 'baarle' }],
    ['Netherlands', 4.9, 51.4585, 5, 17],
    ['Netherlands', 4.9178, 51.4321, 1.3, 4],
    ['Belgium', 4.9267, 51.4354, 1.3, 4],
    ['Belgium', 4.91846, 51.44382, 0.08, 0.5],
    ['Netherlands', 4.91775, 51.4443, 0.08, 0.35],
    ['Bangladesh', 88.95, 25.7, 70, 400],
    ['India', 88.609, 26.6635, 70, 400],
    ['Bangladesh', 88.7284, 26.1596, 10, 30],
    ['India', 88.7765, 26.214, 5, 30, { fade: (m) => m.show.old }],
    ['India', 88.7528, 26.1487, 0.7, 3, { fade: (m) => m.show.old }],
    ['Bangladesh', 88.76256, 26.1475, 0.6, 3],
    ['India', 88.76195, 26.14974, 0.05, 0.5, { fade: (m) => m.show.old }]
  ]
};
