// @ts-nocheck: plain JS, like the globe
// Scrollytelling on the map: it stays in place while the cards scroll over it, and flies from stop to stop.
// Each card (.step) has one stop in `stops`, in the same order. See README.md.
import { createMap, mx, my, kmWide } from './map.js';
import { clamp, ease, glide, fly } from './camera.js';

/**
 * @param {HTMLElement} root the element of ZoomMap.svelte
 * @param {object} options see README.md; `data` lists the border files, coarsest first
 */
export async function setupScrolly(root, { stops, overview = {}, defaults = {}, data, ...options }) {
  const $ = s => root.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)');
  const map = createMap(root, options), steps = [...root.querySelectorAll('.step')], toTop = $('.to-top');
  if (steps.length !== stops.length) throw new Error(`${steps.length} cards but ${stops.length} stops`);
  const cardOf = link => steps.findIndex(s => '#' + s.id === link.getAttribute('href'));
  for (const link of map.links) if (cardOf(link) < 0) throw new Error(`no card has the id "${link.getAttribute('href').slice(1)}"`);
  // a stop without `at` is the overview; its place in the window is worked out in size()
  const keys = stops.map(({ at, km, place, in: inside = [], show = {} }) =>
    ({ ...at ? { x: mx(at[0]), y: my(at[1]), w: kmWide(km, at[1]) } : { x: .5, y: .5, w: 1, all: true }, place, in: inside, show }));
  const shows = [...new Set([...Object.keys(defaults), ...stops.flatMap(s => Object.keys(s.show ?? {}))])];
  const value = (stop, k) => stop.show[k] ?? defaults[k] ?? 0;
  // the part of the world the overview shows, in wide windows (text beside it) and narrow ones (text below it):
  // the longitude in the middle and the share of the globe across; then the middle and height, in Mercator 0..1
  const whole = { wide: { lon: 0, across: 1 }, narrow: { lon: 0, across: 1 }, y: .44, height: .49, ...overview };

  const after = $('.after'), behind = [$('.stage'), $('.points')];
  let top = 0, marks = [], P = 0, speed = 0, trip = null, goal = 0, busy = 0, last = 0;

  function size() {
    const r = $('.stage').getBoundingClientRect(), W = r.width; top = r.top;
    // the window below the site's header, which stays in place
    const vh = innerHeight - top, small = W <= 760, wide = W > 1000;
    const free = small ? { x: 0, y: 56, w: W, h: vh * .5 } : { x: Math.min(W * .05 + 400, W * .52), y: 20, w: 0, h: vh - 40 };
    if (!small) free.w = W - free.x - 16;
    map.resize(W, r.height, free);
    // The overview is as large as the window allows. In narrower windows its text goes below the map.
    const gap = small ? 68 : 40; // below the last card, as in zoom-map.css
    const cxs = free.x + free.w / 2, cys = free.y + free.h / 2, { lon, across } = wide ? whole.wide : whole.narrow;
    keys.forEach((key, i) => {
      if (!key.all) return;
      const card = steps[i].firstElementChild, room = wide ? vh : i ? vh - card.offsetHeight - gap - 14 : card.getBoundingClientRect().top - top + scrollY;
      const Z = Math.min(W / across, room / whole.height);
      key.w = Math.min(free.w, free.h) / Z; key.x = mx(lon) + (cxs - W / 2) / Z; key.y = whole.y + (cys - room / 2) / Z });
    // where a card rests while the camera holds still; on phones that is above the button in the corner
    marks = steps.map((s, i) => {
      const c = s.firstElementChild.getBoundingClientRect(), mid = c.top - top + scrollY + c.height / 2;
      const at = s === steps.at(-1) ? vh - gap - c.height / 2 : small ? Math.max(vh - c.height / 2 - 68, vh * .5) : vh * .5; return i ? mid - at : 0 });
    aim(); draw();
  }
  // What comes after the last card covers the map, but the map would show below the footer when the page bounces
  // at its end. So it is cut off there, a little lower than it needs to be, for when the page scrolls back up fast.
  function cut() {
    if (!after) return;
    const y = after.getBoundingClientRect().top - top + 300, clip = y < innerHeight - top ? `polygon(0 -99px,100% -99px,100% ${Math.max(-99, y)}px,0 ${Math.max(-99, y)}px)` : '';
    for (const el of behind) if (el.style.clipPath !== clip) el.style.clipPath = clip;
  }
  function aim() {
    cut();
    const y = scrollY; toTop.classList.toggle('on', y > 8);
    let i = 0; while (i < marks.length - 2 && y >= marks[i + 1]) i++;
    goal = i + clamp((y - marks[i]) / (marks[i + 1] - marks[i])); wake();
  }
  function view() {
    const i = Math.min(keys.length - 2, Math.floor(P)), f = P - i, a = trip ? trip.from : keys[i], b = trip ? trip.to : keys[i + 1];
    const t = trip ? glide(trip.t) : still.matches ? +(f > .5) : glide(clamp((f - .1) / .8));
    const c = t === 0 ? a : t === 1 ? b : fly(a, b, t);
    return { x: c.x, y: c.y, w: Math.min(c.w, 1.3), near: t < .5 ? a : b, a: a.place, b: b.place, f: ease(clamp((t - .35) / .3)),
      show: Object.fromEntries(shows.map(k => [k, value(a, k) * (1 - t) + value(b, k) * t])) };
  }
  const draw = () => map.draw(view());
  function wake() { if (!busy) { busy = 1; requestAnimationFrame(tick) } }
  function tick(now) {
    const dt = Math.min(100, now - last || 16); last = now;
    // follows the scroll like a soft spring that never overshoots, so single notches of a mouse wheel melt together
    if (trip) { trip.t += dt / 1800; P = goal; speed = 0; if (trip.t >= 1 || Math.abs(goal - trip.at) > .05) trip = null }
    else if (still.matches) P = goal;
    else { const k = .0095, d = P - goal, n = speed + k * d, e = Math.exp(-k * dt); P = goal + (d + n * dt) * e; speed = (speed - k * n * dt) * e }
    if (Math.abs(goal - P) < .0004 && Math.abs(speed) < 1e-5) { P = goal; speed = 0 }
    draw(); if (P !== goal || trip) requestAnimationFrame(tick); else busy = 0;
  }

  // A link to a place, or back to the top: its card comes up at once, and the map flies straight there
  for (const el of [...map.links, toTop]) el.addEventListener('click', e => {
    e.preventDefault();
    const v = view(), i = el === toTop ? 0 : cardOf(el), to = keys[i];
    scrollTo({ top: i ? marks[i] + 2 : 0, behavior: 'auto' }); aim(); P = goal; speed = 0;
    // what has a default already looks as it will there; the rest fades in on the way
    const show = Object.fromEntries(Object.keys(defaults).map(k => [k, value(to, k)]));
    trip = still.matches ? null : { from: { x: v.x, y: v.y, w: v.w, place: v.near.place, in: [], show }, to, t: 0, at: goal }; last = performance.now();
    draw(); wake();
    // keyboards and screen readers carry on from the card
    const h = steps[i].querySelector('h1,h2') ?? steps[i]; h.tabIndex = -1; h.focus({ preventScroll: true }) });
  addEventListener('scroll', aim, { passive: true });
  // the header's theme button, or the system setting, changes data-theme on <html>
  new MutationObserver(() => { map.restyle(); draw() }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  let lw = innerWidth; addEventListener('resize', () => { if (innerWidth !== lw || innerWidth > 760) { lw = innerWidth; size() } });
  size(); P = goal; // no flight from the start when the page opens further down
  document.fonts?.ready.then(size);
  // One after the other, so the close-ups don't hold up the first view. One that fails doesn't stop the rest.
  let error;
  for (const url of data) try { await map.load(url); draw() } catch (e) { error ??= e }
  if (error) throw error;
}
