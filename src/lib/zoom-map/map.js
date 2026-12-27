// @ts-nocheck: plain JS, like the globe
// A map drawn on a canvas, from the whole world down to a single field. It knows nothing about scrolling: give it
// a view and it draws it. scrolly.js flies it from card to card; README.md explains the options and the border files.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);

// Mercator, 0..1
export const mx = lon => (lon + 180) / 360;
export const my = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2;
/** The way back: longitude and latitude of a point in Mercator 0..1. */
export const lonLat = (x, y) => [x * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI];
/** A distance in km as a share of the map's width, at this latitude. */
export const kmWide = (km, lat) => km / (40075 * Math.cos(lat * Math.PI / 180));

const regions = new Intl.DisplayNames(['en'], { type: 'region' });

/**
 * @param {HTMLElement} root the element of ZoomMap.svelte
 * @param {object} options see README.md
 */
export function createMap(root, { colours = {}, palette = {}, places = {}, points = [], names = [], labels = {}, detailed = [21, 12], draw: drawOver }) {
  const $ = s => root.querySelector(s), cv = $('.map'), screen = cv.getContext('2d', { alpha: false }), sheet = document.createElement('canvas').getContext('2d');
  const links = [...root.querySelectorAll('.points a')]; // same order as `points`
  const spots = points.map(p => ({ ...p, x: mx(p.at[0]), y: my(p.at[1]), dx: p.label?.[0] ?? 0, dy: p.label?.[1] ?? 27 }));
  const written = names.map(([name, lon, lat, from, to, more = {}]) => ({ name, x: mx(lon), y: my(lat), from, to, ...more }));
  const label = code => labels[code] ?? regions.of(code);

  // ---- Colours. A country's colour is a name from `palette` or any CSS colour; null leaves it plain.
  const colourOf = (code, place) => { const own = places[place]?.colours; return own && code in own ? own[code] : colours[code] };
  const cssColour = c => palette[c] ?? c;
  // Coloured countries go on top of plain ones, in the order of the palette, so that pieces sit on what surrounds them.
  const order = Object.keys(palette), rank = c => c == null ? -1 : order.includes(c) ? order.indexOf(c) : order.length;
  const probe = document.createElement('i'); probe.hidden = true; root.append(probe);
  const resolve = c => { probe.style.color = ''; probe.style.color = c; return getComputedStyle(probe).color };
  let fills, sea, land, ink, over, light, plain, font; // plain: colour and outline of names straight on the map
  function restyle() {
    fills = new Map(); [sea, land, ink, over] = ['sea', 'land', 'ink', 'over'].map(n => resolve(`var(--${n})`));
    light = document.documentElement.dataset.theme === 'light'; plain = light ? [ink, '#fff'] : ['#fff', ink];
    font = getComputedStyle(root).fontFamily;
  }
  function fill(code, place) {
    const key = place + '/' + code; let f = fills.get(key);
    if (!f) { const c = colourOf(code, place); fills.set(key, f = code === 'water' ? sea : c == null ? land : resolve(cssColour(c))) }
    return f;
  }
  restyle();

  // ---- Borders. Layers are called "world", "detailed" (a finer world) or "<place>/<layer>"
  const shapes = {}, extents = {}, has = (place, l) => !!shapes[place + '/' + l];
  const sort = l => { const place = l.split('/')[0]; shapes[l].sort((a, b) => rank(colourOf(a.c, place)) - rank(colourOf(b.c, place))) };
  async function load(url) {
    const r = await fetch(url); if (!r.ok) throw new Error(url);
    const fresh = new Set();
    for (const o of await r.json()) {
      const b = [9, 9, -9, -9], rings = o.r.map(a => {
        const f = new Float64Array(a.length); let x = 0, y = 0;
        for (let i = 0; i < a.length; i += 2) {
          x += a[i]; y += a[i + 1]; const u = mx(x / o.q), w = my(clamp(y / o.q, -84, 84)); f[i] = u; f[i + 1] = w;
          b[0] = Math.min(b[0], u); b[2] = Math.max(b[2], u); b[1] = Math.min(b[1], w); b[3] = Math.max(b[3], w);
        }
        return f });
      (shapes[o.l] ||= []).push({ c: o.c, r: rings, b }); fresh.add(o.l);
    }
    for (const l of fresh) { delete extents[l]; sort(l) }
  }
  /** Gives the countries new colours, in place of all earlier ones. */
  function recolour(next) { colours = next; Object.keys(shapes).forEach(sort); restyle() }
  const world = () => shapes.detailed ?? shapes.world ?? [];
  /** The codes of all countries that can be drawn. */
  const codes = () => [...new Set(world().map(s => s.c))].filter(c => /^[A-Z]{2}$/.test(c));
  /** The code of the country at this point (Mercator 0..1), if there is one. */
  function countryAt(x, y) {
    return world().findLast(({ b, r: rings }) => {
      if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) return false;
      let inside = false;
      for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2)
        if (r[i + 1] > y !== r[j + 1] > y && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) inside = !inside;
      return inside;
    })?.c;
  }
  /** The view that shows the largest piece of a country. */
  function viewOf(code) {
    const size = ({ b }) => (b[2] - b[0]) * (b[3] - b[1]), all = world().filter(s => s.c === code);
    if (!all.length) return null;
    const { b } = all.reduce((p, q) => size(q) > size(p) ? q : p);
    return { x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, w: Math.max(b[2] - b[0], b[3] - b[1]) * 1.25 };
  }
  // the box around a set of borders
  const extent = l => extents[l] ||= shapes[l].reduce((e, { b }) => [Math.min(e[0], b[0]), Math.min(e[1], b[1]), Math.max(e[2], b[2]), Math.max(e[3], b[3])], [9, 9, -9, -9]);
  // A ring without the corners too close together to tell apart at this zoom. The same corners go at every
  // position, so outlines don't shimmer while the map moves. Worked out once per ring and level.
  const levels = new WeakMap();
  function detail(ring, lod) {
    let m = levels.get(ring); if (!m) levels.set(ring, m = new Map());
    let r = m.get(lod); if (r) return r;
    const min = 2 ** lod, out = [ring[0], ring[1]]; let a = ring[0], b = ring[1];
    for (let i = 2; i < ring.length; i += 2) if (Math.abs(ring[i] - a) + Math.abs(ring[i + 1] - b) >= min) { a = ring[i]; b = ring[i + 1]; out.push(a, b) }
    r = out.length === ring.length ? ring : Float64Array.from(out); m.set(lod, r); return r }

  // ---- Names. How far in the map has to be for a name to fit between the borders: its size on the map stays the
  // same, so further out it would run across them. Worked out once per name and layer.
  let fits = new WeakMap();
  const nameSize = () => W > 1000 ? 19 : 16;
  function fitsFrom(name, l) {
    let m = fits.get(name); if (!m) fits.set(name, m = new Map());
    if (m.has(l)) return m.get(l);
    const px = nameSize(); screen.font = `800 ${px}px ${font}`;
    const hw = screen.measureText(name.name).width / 2 + 4, hh = px * .6;
    let s = Infinity; // the largest scale, in map units per pixel, at which no border touches the name
    for (const { c, r: rings, b } of shapes[l]) {
      if (c === 'water' || Math.max((b[0] - name.x) / hw, (name.x - b[2]) / hw, (b[1] - name.y) / hh, (name.y - b[3]) / hh) >= s) continue;
      for (const r of rings) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) {
        // in units of the name's own box, so that the box is a square around 0
        const ax = (r[j] - name.x) / hw, ay = (r[j + 1] - name.y) / hh, bx = (r[i] - name.x) / hw, by = (r[i + 1] - name.y) / hh;
        if (Math.min(ax, bx) >= s || Math.max(ax, bx) <= -s || Math.min(ay, by) >= s || Math.max(ay, by) <= -s) continue;
        const dx = bx - ax, dy = by - ay;
        for (const t of [0, 1, -ax / dx, -ay / dy, (ay - ax) / (dx - dy), -(ax + ay) / (dx + dy)])
          if (t >= 0 && t <= 1) s = Math.min(s, Math.max(Math.abs(ax + dx * t), Math.abs(ay + dy * t)));
      }
    }
    m.set(l, 1 / s); return 1 / s;
  }

  // ---- Drawing
  let taken = []; // the boxes of the country labels and the scale, top right: names on the map keep clear of them
  const above = (x, y, hw, hh) => taken.reduce((al, [a, b, c, d]) => Math.min(al, clamp(Math.max(a - x - hw, x - hw - c, b - y - hh, y - hh - d) / 12)), 1);
  function measure() {
    const box = $('.where'), o = cv.getBoundingClientRect(), all = [...box.children].map(e => e.getBoundingClientRect());
    const s = $('.scale').getBoundingClientRect(); taken = written.length ? [...all.map(r => [r.left, r.top, r.right, r.bottom]), [s.right - 116, s.top, s.right, s.bottom]].map(([a, b, c, d]) => [a - o.left, b - o.top, c - o.left, d - o.top]) : [];
  }
  let W = 0, H = 0, dpr = 1, free = { x: 0, y: 0, w: 1, h: 1 }, shown = '';
  let cx = screen; // what is being drawn on: the page's canvas, or the spare sheet while a set of borders fades in

  /** The size of the canvas, and `free`: the part of it that no text covers, where the view is centred. */
  function resize(width, height, room, ratio = Math.min(devicePixelRatio || 1, 2)) {
    fits = new WeakMap(); // the font may have arrived
    dpr = ratio; W = width; H = height; free = room;
    cv.width = sheet.canvas.width = Math.round(W * dpr); cv.height = sheet.canvas.height = Math.round(H * dpr); measure();
  }

  function text(s, x, y, px, al, fill, halo) {
    cx.globalAlpha = al; cx.font = `800 ${px}px ${font}`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    if (halo) { cx.strokeStyle = halo; cx.lineWidth = 4; cx.strokeText(s, x, y) } cx.fillStyle = fill; cx.fillText(s, x, y); cx.globalAlpha = 1 }

  /**
   * Draws a view: x, y (centre) and w (width), in Mercator 0..1.
   * a, b: the places it is flying between (the same when it isn't), f: how far one has given way to the other;
   * near: the closer one's stop; show: the numbers its stops set, for the drawings of the page's own.
   */
  function draw(v) {
    if (!W || !H) return; // the window has no size, e.g. in a hidden tab
    const z = Math.min(free.w, free.h) / v.w, ox = free.x + free.w / 2, oy = free.y + free.h / 2;
    const X = x => (x - v.x) * z + ox, Y = y => (y - v.y) * z + oy;
    const kmAll = 40075 * Math.cos(Math.atan(Math.sinh(Math.PI * (1 - 2 * v.y)))), span = v.w * kmAll;
    const x0 = v.x - ox / z, x1 = v.x + (W - ox) / z, y0 = v.y - oy / z, y1 = v.y + (H - oy) / z, ext = Math.max(x1 - x0, y1 - y0) * 360;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalAlpha = 1; cx.fillStyle = sea; cx.fillRect(0, 0, W, H); cx.lineJoin = 'round';
    const lod = Math.round(Math.log2(.9 / z)), pad = 12 / z, L0 = x0 - pad, L1 = x1 + pad, T0 = y0 - pad, T1 = y1 + pad;
    const side = (a, b) => (a < L0 ? 1 : a > L1 ? 2 : 0) | (b < T0 ? 4 : b > T1 ? 8 : 0);
    let lines = []; // the layers whose borders can be seen, for the names to keep clear of
    const layer = (l, al, lw, place = l.split('/')[0]) => {
      if (al <= 0 || !shapes[l]) return; if (al > .3) lines.push(l);
      cx.globalAlpha = al; cx.lineWidth = lw; cx.strokeStyle = ink;
      for (const s of shapes[l]) {
        if (s.b[0] > x1 || s.b[2] < x0 || s.b[1] > y1 || s.b[3] < y0) continue;
        cx.beginPath();
        for (const full of s.r) {
          const r = detail(full, lod), n = r.length; let kept = 0, here = side(r[0], r[1]);
          for (let i = 0; i < n; i += 2) {
            const next = i + 2 < n ? side(r[i + 2], r[i + 3]) : 0;
            // a corner beyond the same edge of the window as both its neighbours can't be seen
            if (i && kept & here & next) { here = next; continue }
            if (i) cx.lineTo(X(r[i]), Y(r[i + 1])); else cx.moveTo(X(r[i]), Y(r[i + 1]));
            kept = here; here = next }
          cx.closePath() }
        cx.fillStyle = fill(s.c, place); cx.fill('evenodd'); if (s.c !== 'water') cx.stroke() }
      cx.globalAlpha = 1 };
    // A full set of borders, sea included. It is drawn on the spare sheet first and faded in as one picture:
    // fading each country by itself would let the ones below shine through and muddy the colours.
    const borders = (l, al, lw, place) => {
      if (al <= 0 || !shapes[l]) return;
      const [a, b, c, d] = extent(l), solid = al >= 1;
      if (!solid) { cx = sheet; cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.lineJoin = 'round' }
      const l0 = Math.max(0, X(a)), t0 = Math.max(0, Y(b)), r0 = Math.min(W, X(c)), b0 = Math.min(H, Y(d));
      cx.globalAlpha = 1; cx.fillStyle = sea; if (r0 > l0 && b0 > t0) cx.fillRect(l0, t0, r0 - l0, b0 - t0);
      const under = al > .7 ? [] : lines; layer(l, 1, lw, place); lines = al > .3 ? [...under, l] : under;
      if (!solid) { cx = screen; cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = al; cx.drawImage(sheet.canvas, 0, 0); cx.globalAlpha = 1; cx.setTransform(dpr, 0, 0, dpr, 0, 0) } };

    const site = v.near.place, own = places[site] ?? {}, thick = clamp(3.2 - Math.log10(span) * .8, 1, 3.5);
    // how far each finer set of borders has faded in, over about one doubling of the zoom
    const fade = (from, to) => ease(clamp(Math.log(from / ext) / Math.log(from / to)));
    const both = l => has(v.a, l) && has(v.b, l); // a place without its own borders keeps the coarser ones
    // The first finer set: a place's own, or the detailed world for places without. Failing that, the world again if
    // the place has colours of its own.
    const finer = p => has(p, 'wide') ? p + '/wide' : shapes.detailed ? 'detailed' : places[p]?.colours ? 'world' : '';
    const wide = fade(...detailed), mid = fade(11.5, 6.5), close = has(site, 'close') ? fade(...(own.close ?? [1.35, .75])) : 0;
    if (wide < 1 || [v.a, v.b].some(p => ['', 'world'].includes(finer(p)))) layer('world', 1, .7);
    // on the way between two places, one's borders give way to the other's
    const set = (p, l, al) => { const from = l === 'wide' ? finer(p) : p + '/' + l; borders(from, al, from === 'world' ? .7 : 1, p) };
    const same = l => v.a === v.b || l === 'wide' && finer(v.a) === finer(v.b) && !places[v.a]?.colours && !places[v.b]?.colours;
    const blend = (l, al) => { if (al <= 0) return; if (same(l)) return set(v.a, l, al);
      const next = al * v.f; if (v.f < 1) set(v.a, l, al * (1 - v.f) / (1 - next)); set(v.b, l, next) };
    if (mid < 1 || !both('mid')) blend('wide', wide);
    if (close < 1) blend('mid', mid);
    if (close < 1) for (const p of new Set([v.a, v.b])) layer(p + '/wide-water', .6 * wide * (1 - close) * (v.a === v.b ? 1 : p === v.a ? 1 - v.f : v.f), 1);
    borders(site + '/close', close, thick);
    layer(site + '/water', close * .6, 1);

    // what the page draws itself, with these to draw with
    const m = {
      cx, W, H, ext, span, thick, close, site, ink, over, light, show: v.show, clamp,
      x: lon => X(mx(lon)), y: lat => Y(my(lat)), km: (k, lat) => kmWide(k, lat) * z,
      /** Draws one of this place's own layers. */
      layer: (l, al = 1, lw = thick) => layer(site + '/' + l, al, lw),
      /** Follows the outlines of one of this place's layers, for cx.stroke(), cx.fill() or cx.clip(). */
      outlines: (l, each) => { for (const s of shapes[site + '/' + l] || []) { cx.beginPath(); const r = s.r[0]; for (let i = 0; i < r.length; i += 2) cx.lineTo(X(r[i]), Y(r[i + 1])); each() } },
      /** Writes on the map, light or dark to suit the theme. */
      text: (s, x, y, px = 14, al = 1) => text(s, x, y, px, al, ...plain),
      /** A dashed line along a circle of latitude, right across the map. */
      parallel(lat, al = 1) {
        if (al <= 0) return;
        cx.globalAlpha = al; cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.setLineDash([10, 8]); cx.beginPath(); cx.moveTo(0, Y(my(lat))); cx.lineTo(W, Y(my(lat)));
        if (light) { cx.setLineDash([]); cx.strokeStyle = ink; cx.lineWidth = 6; cx.stroke(); cx.setLineDash([10, 8]); cx.strokeStyle = '#fff'; cx.lineWidth = 3 }
        cx.stroke(); cx.setLineDash([]); cx.globalAlpha = 1 },
      /** A route through [lon, lat] points, drawn as far as `done` (0 to 1), with a dot at its head. Style: 'dashed', or 'rail' (without the dot). */
      route(path, done, { style = '' } = {}) {
        if (done <= 0) return;
        const route = path.map(p => [mx(p[0]), my(p[1])]);
        let L = 0; const seg = []; for (let i = 1; i < route.length; i++) { const d = Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]); seg.push(d); L += d }
        let left = L * clamp(done * 1.15 - .1), px = X(route[0][0]), py = Y(route[0][1]);
        cx.beginPath(); cx.moveTo(px, py);
        for (let i = 0; i < seg.length && left > 0; i++) { const t = Math.min(1, left / seg[i]); px = X(route[i][0] + (route[i + 1][0] - route[i][0]) * t); py = Y(route[i][1] + (route[i + 1][1] - route[i][1]) * t); cx.lineTo(px, py); left -= seg[i] }
          cx.lineCap = 'round'; cx.strokeStyle = '#fff'; cx.lineWidth = 9; cx.stroke();
          if (style) cx.lineCap = 'butt'; if (style === 'dashed') cx.setLineDash([9, 6]);
          cx.strokeStyle = ink; cx.lineWidth = style === 'rail' ? 6 : 4; cx.stroke();
          if (style === 'rail') { cx.setLineDash([8, 8]); cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.stroke() }
          cx.setLineDash([]); cx.lineCap = 'butt'; if (style === 'rail') return;
                  cx.fillStyle = ink; cx.strokeStyle = '#fff'; cx.lineWidth = 3; cx.beginPath(); cx.arc(px, py, 8, 0, 7); cx.fill(); cx.stroke() }
    };
    own.draw?.(m); drawOver?.(m);

    // on the world map the points are links (.points); closer in, a drawn dot and name take over
    const link = clamp((W / z - .35) / .25);
    links.forEach((el, i) => {
      const { x, y, dx, dy } = spots[i], px = X(x), py = Y(y), on = link > 0 && px > -8 && px < W + 8 && py > -8 && py < H + 8;
      el.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      const half = el.firstElementChild.offsetWidth / 2 + 6, lx = clamp(px + dx, half, W - half);
      el.style.opacity = link; el.style.pointerEvents = link > .5 ? '' : 'none'; el.style.transform = `translate(${px}px,${py}px)`;
      el.style.setProperty('--dx', lx - px + 'px'); el.style.setProperty('--dy', dy + 'px');
      cx.globalAlpha = link; cx.strokeStyle = over; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(lx, py + dy); cx.stroke(); cx.globalAlpha = 1 });
    const far = (1 - link) * Math.max(clamp((span - 45) / 20), own.dot?.(m) ?? 0);
    if (far > 0) for (const { name, x, y, above = 0 } of spots) {
      if (span < above) continue; const px = X(x), py = Y(y); if (px < -50 || px > W + 50) continue;
      cx.globalAlpha = far; cx.fillStyle = '#fff'; cx.strokeStyle = ink; cx.lineWidth = 4; cx.beginPath(); cx.arc(px, py, 7, 0, 7); cx.stroke(); cx.fill();
      text(name, clamp(px, name.length * 4.4 + 6, W - name.length * 4.4 - 6), py + 24, 17, far, ...plain); cx.globalAlpha = 1 }
    for (const n of written) {
      const { name, x, y, from, to, small, place, fade: also } = n; if (place && place !== site) continue;
      let al = clamp((span / from - 1) * 3) * clamp((to / span - 1) * 3) * (also ? also(m) : 1);
      // small names have a pale edge and may lie across a border; the others show once there is room for them
      if (al > 0 && !small) al *= clamp((z / Math.max(...lines.map(l => fitsFrom(n, l))) - 1) / .08);
      const px = small ? 15 : nameSize(); if (al > 0) al *= above(X(x), Y(y), name.length * px * .3, px * .6);
      if (al > 0) text(name, X(x), Y(y), px, al, ink, small ? '#ffffffd0' : 0) }

    // scale bar
    const pk = z / kmAll, raw = 90 / pk, e = 10 ** Math.floor(Math.log10(raw)), nice = [5, 2, 1].find(q => q * e <= raw) * e, sc = $('.scale');
    sc.style.visibility = span > 3000 ? 'hidden' : 'visible'; sc.firstElementChild.textContent = nice >= 1 ? nice + ' km' : Math.round(nice * 1000) + ' m'; sc.lastElementChild.style.width = nice * pk + 'px';
    // the countries crossed into so far
    const now = v.near.in, key = now.join('>');
    if (key !== shown) {
      const box = $('.where'), old = shown.split('>').filter(Boolean);
      let k = 0; while (k < old.length && k < now.length && old[k] === now[k]) k++;
      while (box.children.length > k) box.lastElementChild.remove();
      now.slice(k).forEach(code => { const s = document.createElement('span'); s.style.background = cssColour(colourOf(code, site)) ?? 'var(--paper)'; s.textContent = (box.children.length ? '› ' : '') + label(code); box.append(s) }); shown = key; measure() }
  }

  return { load, draw, resize, restyle, recolour, codes, label, countryAt, viewOf, links };
}
