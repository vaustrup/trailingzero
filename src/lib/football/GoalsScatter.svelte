<!--
  Goals scored vs conceded per game, one mark per team-season.
  Filters: team search, a range of seasons, champions (promoted in second divisions)/relegated toggles, the current-season overlay.
  Zoom: drag a box (Shift+drag pans), double-click resets; touch: one finger scrolls the page or taps,
  two fingers pinch and move the chart, double tap resets.
  Click (or tap, or Enter on the focused mark) a mark to highlight it with a "Team Season" label; click again to remove it.
  Where several team-seasons share the spot, the click opens a list to tick any or all of them instead.
  Filters, highlights and zoom are mirrored in the URL's query string.
  `features` switches parts on and off (see features.ts): the full page has all of them, embeds a few.
  `search` sets the starting view as a query string (default: the page's own address).
-->
<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { goto, replaceState } from '$app/navigation';
  import type { Row } from './data';
  import { chartPath, countrySlug, type League } from './leagues';
  import Share from '#lib/site/Share.svelte';
  import {
    HOVER, ICON, PIN, RANK, SIZE, fill, firstSentence, fmtSeason, kind, nice, norm, ord, shapePath, ticks,
    type Kind, type View
  } from './chart';
  import { fromSearch, toSearch } from './urlState';
  import { downloadPng, resolveColor, type LegendItem } from './exportPng';
  import { clubFinder, nameHistory, teamSlug } from './clubs';
  import { shortNames } from './shortName';
  import './football.css';
  import { ALL, type Feature } from './features';

  let { rows, league, leagues, features = ALL, search }:
    { rows: Row[]; league: League; leagues: League[]; features?: Feature[]; search?: string } = $props();
  const has = (f: Feature) => features.includes(f);
  const canZoom = $derived(has('zoom')), canTip = $derived(has('tooltip')), canLabel = $derived(has('label'));
  const uid = $props.id(); // unique ids, so a page can hold several charts

  // ---- league picker: country first, then that country's leagues
  const countries = $derived([...new Set(leagues.map((l) => l.country))].sort());
  const countryLeagues = $derived(leagues.filter((l) => l.country === league.country));
  function switchLeague(id: string) {
    if (id === league.id) return;
    // champions/promoted/relegated and the overlay carry over (champions only between top flights,
    // promoted only between second divisions); team, seasons, highlights and zoom belong to one league.
    const to = leagues.find((l) => l.id === id)!;
    const k = kinds.filter((x) => x === 'rel' || x === (to.tier === 2 ? 'up' : 'champ'));
    goto(chartPath(to) + toSearch({ team: '', season: '', from: '', to: '', kinds: k, showCur, view: null, pins: [] }));
  }
  const switchCountry = (c: string) => switchLeague(leagues.find((l) => l.country === c)!.id);

  // ---- state
  let team = $state('');
  // a range (slider) and, within it, optionally one season (dropdown). '' = no limit
  let season = $state('');
  let from = $state(''), to = $state('');
  let pins = $state<string[]>([]); // highlighted team-seasons, "season|team"
  let lblOff = $state<Record<string, [number, number]>>({}); // labels moved by hand: centre offset from the mark, px
  let kinds = $state<string[]>([]); // 'champ' | 'up' | 'rel': show only these (past seasons); 'rel' includes clubs that left the league
  let showCur = $state(true); // the current-season overlay
  let hover = $state(-1); // index into rows of the hovered mark
  let view = $state<View | null>(null); // zoomed data window, null = everything
  let W = $state(0), H = $state(0);
  let svgEl: SVGSVGElement, tipEl: HTMLDivElement;
  let teamIn = $state<HTMLInputElement>(); // only there with the controls

  const teams = $derived([...new Set(rows.map((d) => d.team))].sort());
  const seasons = $derived([...new Set(rows.map((d) => d.season))].sort());
  const short = $derived(shortNames(teams, rows.map((d) => [d.name, d.team]))); // for labels
  const info = $derived(new Map(rows.map((d) => [d.team, d.info])));
  const ranged = $derived(!!(season || from || to));
  const filtered = $derived(!!(team || ranged || kinds.length));
  // reachable: can be hovered and clicked (the champions/promoted/relegated toggles only fade marks, they stay reachable)
  const reachable = (d: Row) =>
    (!d.cur || showCur) && (!team || d.team === team)
    && inRange(d.season) && (!season || d.season === season);
  const active = (d: Row) => reachable(d) && (d.cur || !kinds.length || kinds.includes(filterKind(d)));
  // the cross (left the league) has its own marker but is filtered with the relegated
  const filterKind = (d: Row) => { const k = kind(d); return k === 'left' ? 'rel' : k; };
  const key = (d: Row) => d.season + '|' + d.team;
  const inRange = (s: string) => (!from || s >= from) && (!to || s <= to);
  // the Season dropdown and the team search only offer what the range contains
  const rangeSeasons = $derived(seasons.filter(inRange));
  const rangeTeams = $derived(new Set(rows.filter((d) => inRange(d.season)).map((d) => d.team)));
  const pinSet = $derived(new Set(pins));
  // highlights in seasons the range (or the season picked) leaves out are removed, not just hidden
  $effect(() => {
    const keep = pins.filter((k) => { const s = k.split('|')[0]; return inRange(s) && (!season || s === season); });
    if (keep.length !== pins.length) pins = keep;
  });
  // slider thumbs, as indices into seasons
  const last = $derived(Math.max(seasons.length - 1, 1));
  const lo = $derived(from ? seasons.indexOf(from) : 0);
  const hiI = $derived(to ? seasons.indexOf(to) : seasons.length - 1);
  function setRange(a: number, b: number, el: HTMLInputElement, first: boolean) {
    // the thumbs can meet (one season) but not cross
    if (a > b) { if (first) a = b; else b = a; el.value = String(a); }
    from = a === 0 ? '' : seasons[a];
    to = b === seasons.length - 1 ? '' : seasons[b];
    // a season or team the range no longer contains is cleared
    if (season && !inRange(season)) season = '';
    if (team && !rangeTeams.has(team)) team = teamInput = '';
    hover = -1;
  }

  // ---- geometry
  const vx = (d: Row) => d.gf / d.p, vy = (d: Row) => d.ga / d.p;
  const small = $derived(W < 520);
  const m = $derived({ l: small ? 54 : 72, r: 14, t: 12, b: small ? 40 : 48 });
  const full = $derived<View>({ x0: 0, y0: 0, x1: nice(Math.max(...rows.map(vx)), 0.5), y1: nice(Math.max(...rows.map(vy)), 0.5) });
  const v = $derived(view ?? full);
  const sx = (t: number) => m.l + ((t - v.x0) / (v.x1 - v.x0)) * (W - m.l - m.r);
  const sy = (t: number) => H - m.b - ((t - v.y0) / (v.y1 - v.y0)) * (H - m.t - m.b);
  const tx = $derived(ticks(v.x0, v.x1, small ? 4 : 6));
  const ty = $derived(ticks(v.y0, v.y1, small ? 4 : 6));

  type Pt = { d: Row; i: number; x: number; y: number; on: boolean; hit: boolean; vis: boolean; k: Kind; pin: boolean };
  const pts = $derived<Pt[]>(rows.map((d, i) => {
    const x = sx(vx(d)), y = sy(vy(d));
    return { d, i, x, y, k: kind(d), on: active(d), hit: reachable(d), pin: pinSet.has(key(d)), vis: x >= m.l - 2 && x <= W - m.r + 2 && y >= m.t - 2 && y <= H - m.b + 2 };
  }));
  // seasons outside the range (or the one season picked) aren't drawn at all: the range decides which seasons
  // are in the plot, while the team and champions/promoted/relegated filters only fade the rest for comparison
  const inSeasons = (d: Row) => inRange(d.season) && (!season || d.season === season);
  // faded first, active on top; the hidden overlay is not drawn at all
  const drawn = $derived(pts.filter((p) => !(p.d.cur && !showCur) && inSeasons(p.d))
    .sort((a, b) => (a.on ? 10 : 0) + RANK[a.k] - ((b.on ? 10 : 0) + RANK[b.k]))
    .map((p) => ({
      ...p,
      // slightly see-through where marks pile up; champions and promoted solid, as yellow is the palest colour
      op: !p.on ? 0.12 : filtered || p.d.cur || p.k === 'champ' || p.k === 'up' ? 1 : 0.82,
      col: fill(p.k)
    })));
  // ---- highlights: drawn on top with a "Team Season" label, even when a filter fades them
  const pinned = $derived(pts.filter((p) => p.pin && p.vis && !(p.d.cur && !showCur)));
  const labels = $derived.by(() => {
    type Box = [number, number, number, number];
    const placed: Box[] = [], out: { i: number; x: number; y: number; a: 'start' | 'end' | 'middle'; text: string; g: string; ox: number; oy: number }[] = [];
    const lines: { k: string; d: string }[] = []; // curved leader lines from each mark to its label
    const hit = (b: Box, c: Box) => b[0] < c[2] && c[0] < b[2] && b[1] < c[3] && c[1] < b[3];
    const inside = (b: Box) => b[0] >= m.l + 2 && b[2] <= W - m.r - 2 && b[1] >= m.t && b[3] <= H - m.b - 2;
    // the marks themselves are obstacles too
    const marks: Box[] = pinned.map((p) => { const r = SIZE[p.k] * PIN; return [p.x - r, p.y - r, p.x + r, p.y + r]; });
    // highlighted team-seasons on the same spot get one block of labels, stacked one per line
    const spots = new Map<string, typeof pinned>();
    for (const p of pinned) { const k = `${p.x},${p.y}`; spots.set(k, [...(spots.get(k) ?? []), p]); }
    const LH = 15; // line height
    // a label moved by hand keeps its place (and goes first, so the automatic ones avoid it)
    const offOf = (grp: typeof pinned) => grp.map((q) => key(q.d)).find((k) => lblOff[k]);
    for (const grp of [...spots.values()].sort((a, b) => +!offOf(a) - +!offOf(b) || a[0].y - b[0].y)) {
      grp.sort((a, b) => a.d.season.localeCompare(b.d.season) || a.d.pos - b.d.pos);
      const p = grp[0], n = grp.length, gk = offOf(grp) ?? key(p.d);
      const texts = grp.map((q) => `${short.get(q.d.name)} ${fmtSeason(q.d.season)}`);
      const w = Math.max(...texts.map((t) => t.length)) * 6.6 + 4, h = n * LH;
      const rm = Math.max(...grp.map((q) => SIZE[q.k])) * PIN, r = rm + 22; // labels sit a little away, a leader line joins them
      // candidates: the block's left x, top y and text anchor; right, left, the four diagonals, then above and below
      const mid = p.y - h / 2, dx = r * 0.8, dy = r * 0.7;
      const cands: [number, number, 'start' | 'end' | 'middle'][] = [
        [p.x + r, mid, 'start'], [p.x - r, mid, 'end'],
        [p.x + dx, p.y - dy - h, 'start'], [p.x + dx, p.y + dy, 'start'], [p.x - dx, p.y - dy - h, 'end'], [p.x - dx, p.y + dy, 'end'],
        [p.x, p.y - r - h, 'middle'], [p.x, p.y + r, 'middle']];
      const box = ([x, y, a]: (typeof cands)[number]): Box => {
        const x0 = a === 'start' ? x : a === 'end' ? x - w : x - w / 2;
        return [x0, y, x0 + w, y + h];
      };
      const free = (c: (typeof cands)[number]) => inside(box(c)) && !placed.some((b) => hit(b, box(c))) && !marks.some((b) => hit(b, box(c)));
      let c = cands.find(free) ?? cands.find((c) => inside(box(c))) ?? cands[0];
      const off = lblOff[gk];
      if (off) {
        // centred on the chosen spot, kept inside the plot
        const cx = Math.min(Math.max(p.x + off[0], m.l + 2 + w / 2), W - m.r - 2 - w / 2);
        const top = Math.min(Math.max(p.y + off[1] - h / 2, m.t), H - m.b - 2 - h);
        // anchored on the side facing the mark, so the leader line meets the text itself (the block's width
        // is only an estimate of the text's)
        c = cx >= p.x ? [cx - w / 2, top, 'start'] : [cx + w / 2, top, 'end'];
      }
      const b = box(c);
      placed.push(b);
      // from the mark's edge to the nearest point of the label block, bending gently
      const tx = Math.min(Math.max(p.x, b[0] - 2), b[2] + 2), ty = Math.min(Math.max(p.y, b[1] + 1), b[3] - 1);
      const vx = tx - p.x, vy = ty - p.y, len = Math.hypot(vx, vy);
      if (len > rm + 4) {
        // it leaves the mark's edge radially (its extension backwards hits the centre), turned a little off the
        // straight line to the label so it curves upwards into it
        const turn = vx >= 0 ? -0.5 : 0.5, a = Math.atan2(vy, vx) + turn, ux = Math.cos(a), uy = Math.sin(a);
        const r0 = rm + 1.5, sx = p.x + ux * r0, sy = p.y + uy * r0;
        const reach = r0 + (len - r0) * 0.5, cx = p.x + ux * reach, cy = p.y + uy * reach;
        lines.push({ k: `${p.x},${p.y}`, d: `M${sx.toFixed(1)},${sy.toFixed(1)}Q${cx.toFixed(1)},${cy.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}` });
      }
      const ox = (b[0] + b[2]) / 2 - p.x, oy = (b[1] + b[3]) / 2 - p.y;
      grp.forEach((q, k) => out.push({ i: q.i, x: c[0], y: c[1] + 12 + k * LH, a: c[2], text: texts[k], g: gk, ox, oy }));
    }
    return { out, lines };
  });
  function togglePin(i: number) {
    if (i < 0 || !canLabel) return;
    const k = key(rows[i]);
    pins = pinSet.has(k) ? pins.filter((x) => x !== k) : [...pins, k];
  }

  // keyboard order: by season, then table position
  const order = $derived(pts.filter((p) => p.on && p.vis).sort((a, b) => a.d.season.localeCompare(b.d.season) || a.d.pos - b.d.pos));

  // ---- hover and tooltip: every mark with exactly the same goals per game for and against
  // (only the active ones when an active mark is hovered)
  const groupOf = (i: number) => {
    const p = pts[i];
    return pts.filter((q) => (q.on || (!p.on && q.hit) || q.i === i) && q.d.gf * p.d.p === p.d.gf * q.d.p && q.d.ga * p.d.p === p.d.ga * q.d.p)
      .sort((a, b) => a.d.season.localeCompare(b.d.season) || a.d.pos - b.d.pos);
  };
  const group = $derived(hover < 0 ? [] : groupOf(hover));

  // ---- choosing among team-seasons that share one spot: a click there opens a list (pick = the clicked mark)
  // to tick any or all of them; a mark alone on its spot is highlighted straight away
  let pick = $state(-1), pickEl = $state<HTMLDivElement>(), pickPos = $state({ x: 0, y: 0 });
  const picked = $derived(pick < 0 ? [] : groupOf(pick));
  const pickedKeys = $derived(picked.map((q) => key(q.d)));
  const allPicked = $derived(pickedKeys.length > 0 && pickedKeys.every((k) => pinSet.has(k)));
  const somePicked = $derived(pickedKeys.some((k) => pinSet.has(k)));
  // true if a list opened (the caller then shows no tooltip)
  function select(i: number) {
    if (i < 0 || !canLabel) return false;
    if (groupOf(i).length > 1) { pick = i; hover = -1; return true; }
    togglePin(i);
    return false;
  }
  function toggleKey(k: string) { pins = pinSet.has(k) ? pins.filter((x) => x !== k) : [...pins, k]; }
  function toggleAll() {
    const ks = new Set(pickedKeys);
    pins = allPicked ? pins.filter((k) => !ks.has(k)) : [...pins, ...pickedKeys.filter((k) => !pinSet.has(k))];
  }
  function closePick(refocus = false) { if (pick < 0) return; pick = -1; if (refocus) svgEl?.focus(); }
  // place it beside its mark like the tooltip, inside the chart
  $effect(() => {
    if (pick < 0) return;
    const p = untrack(() => pts[pick]), fw = W, fh = H;
    tick().then(() => {
      if (!pickEl) return;
      const tw = pickEl.offsetWidth, th = pickEl.offsetHeight;
      let x = p.x + 16, y = p.y - th - 12;
      if (x + tw > fw - 4) x = p.x - tw - 16;
      if (x < 4) x = 4;
      if (y < 4) y = p.y + 16;
      if (y + th > fh - 4) y = Math.max(4, fh - th - 4);
      pickPos = { x, y };
    });
  });
  // it closes when its mark leaves the plot (filters, zoom), on Escape, or on a click elsewhere
  $effect(() => { if (pick >= 0 && !(pts[pick]?.hit && pts[pick]?.vis)) pick = -1; });
  function pickOutside(e: PointerEvent) { if (pick >= 0 && !pickEl?.contains(e.target as Node)) closePick(); }
  const MAX_ROWS = 8;
  // the tooltip keeps its last content while it fades out
  let lastTip: { rows: Pt[]; cur: number; more: number } = { rows: [], cur: -1, more: 0 };
  const tip = $derived.by(() => {
    if (group.length) lastTip = { rows: group.slice(0, MAX_ROWS), cur: group.length > 1 ? hover : -1, more: Math.max(0, group.length - MAX_ROWS) };
    return lastTip;
  });
  let tipPos = $state({ x: 0, y: 0 });
  $effect(() => {
    // runs after the tooltip has its new content, so it can be measured
    if (hover < 0 || !tip.rows.length) return;
    const p = untrack(() => pts[hover]), fw = W, fh = H;
    // measure once the new rows are in the DOM (before the browser paints)
    tick().then(() => {
      const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
      let x = p.x + 16, y = p.y - th - 12;
      if (x + tw > fw - 4) x = p.x - tw - 16;
      if (x < 4) x = 4;
      if (y < 4) y = p.y + 16;
      if (y + th > fh - 4) y = fh - th - 4;
      tipPos = { x, y };
    });
  });

  function nearest(mx: number, my: number) {
    // faded marks count as 8px further away, so the marks drawn on top win where they overlap
    let best = -1, bd = 24 * 24;
    for (const p of pts) {
      if (!(p.hit || p.pin) || !p.vis) continue;
      const dd = (Math.hypot(p.x - mx, p.y - my) + (p.on ? 0 : 8)) ** 2;
      if (dd < bd) { bd = dd; best = p.i; }
    }
    return best;
  }

  // ---- zoom
  const local = (e: PointerEvent): [number, number] => {
    const r = svgEl.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const clampPlot = ([x, y]: [number, number]): [number, number] =>
    [Math.min(Math.max(x, m.l), W - m.r), Math.min(Math.max(y, m.t), H - m.b)];
  const toData = ([x, y]: [number, number]) =>
    [v.x0 + ((x - m.l) / (W - m.l - m.r)) * (v.x1 - v.x0), v.y0 + ((H - m.b - y) / (H - m.t - m.b)) * (v.y1 - v.y0)];
  const curView = (): View => ({ x0: v.x0, x1: v.x1, y0: v.y0, y1: v.y1 });

  function setView(nv: View | null) {
    const f = full;
    if (nv) {
      nv = { ...nv };
      const minSpan = 0.01; // about a third of one goal over a 38-game season
      for (const [a, b, lo, hi] of [['x0', 'x1', f.x0, f.x1], ['y0', 'y1', f.y0, f.y1]] as const) {
        if (nv[b] - nv[a] < minSpan) { const c = (nv[a] + nv[b]) / 2; nv[a] = c - minSpan / 2; nv[b] = c + minSpan / 2; }
        const span = Math.min(nv[b] - nv[a], hi - lo);
        nv[a] = Math.max(lo, Math.min(nv[a], hi - span)); nv[b] = nv[a] + span;
      }
      if (nv.x0 <= f.x0 + 1e-9 && nv.x1 >= f.x1 - 1e-9 && nv.y0 <= f.y0 + 1e-9 && nv.y1 >= f.y1 - 1e-9) nv = null;
    }
    view = nv; hover = -1; pick = -1;
  }

  // mouse and pen: drag a box to zoom, Shift+drag to pan when zoomed
  type Drag = { pan: true; start: [number, number]; v: View } | { pan?: false; a: [number, number]; b: [number, number] };
  let drag: Drag | null = null;
  let brush = $state<{ x: number; y: number; w: number; h: number } | null>(null);
  let panning = $state(false), canPan = $state(false);
  const shiftCursor = (e: KeyboardEvent | PointerEvent) => { canPan = e.shiftKey && !!view && canZoom; };

  // touch, like a map: one finger scrolls the page or taps a mark; two fingers pinch and move the chart.
  // Touch events (not pointer events) so a two-finger move can stop the page from scrolling;
  // they are added in onMount because they must not be passive.
  let two: { v: View; mid: [number, number]; d: number } | null = null; // two-finger gesture, from its start
  let tap: { x: number; y: number; t: number } | null = null; // a one-finger touch that may be a tap
  let lastTap = { x: 0, y: 0, t: 0, i: -1 };
  const tpos = (t: Touch): [number, number] => {
    const r = svgEl.getBoundingClientRect();
    return [t.clientX - r.left, t.clientY - r.top];
  };
  function startTwo(e: TouchEvent) {
    const a = tpos(e.touches[0]), b = tpos(e.touches[1]);
    two = { v: curView(), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 };
  }
  function ontouchstart(e: TouchEvent) {
    if (e.touches.length >= 2) {
      tap = null;
      if (!canZoom) return; // leave two-finger gestures to the browser
      e.preventDefault(); hover = -1; startTwo(e); return;
    }
    const [x, y] = tpos(e.touches[0]);
    tap = { x, y, t: Date.now() };
  }
  function ontouchmove(e: TouchEvent) {
    if (two && e.touches.length >= 2) {
      e.preventDefault();
      // the data point under the fingers' starting midpoint follows the midpoint; the spread sets the zoom
      const a = tpos(e.touches[0]), b = tpos(e.touches[1]), g = two.v;
      const pw = W - m.l - m.r, ph = H - m.t - m.b, spanX = g.x1 - g.x0, spanY = g.y1 - g.y0;
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = two.d / (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1);
      const ax = g.x0 + ((two.mid[0] - m.l) / pw) * spanX, ay = g.y0 + ((H - m.b - two.mid[1]) / ph) * spanY;
      const zx = spanX * k, zy = spanY * k, x0 = ax - ((mid[0] - m.l) / pw) * zx, y0 = ay - ((H - m.b - mid[1]) / ph) * zy;
      setView({ x0, x1: x0 + zx, y0, y1: y0 + zy });
      return;
    }
    if (tap) { const [x, y] = tpos(e.touches[0]); if (Math.hypot(x - tap.x, y - tap.y) > 8) tap = null; }
  }
  function ontouchend(e: TouchEvent) {
    if (two) {
      // lifting one of three fingers carries on with the other two; otherwise the gesture is over
      if (e.touches.length >= 2) startTwo(e); else two = null;
      tap = null;
      return;
    }
    if (!tap || e.touches.length || Date.now() - tap.t > 500) { tap = null; return; }
    e.preventDefault(); // no emulated mouse clicks after a tap
    const { x, y, t } = tap;
    tap = null;
    if (canZoom && t - lastTap.t < 350 && Math.hypot(x - lastTap.x, y - lastTap.y) < 24) {
      // double tap: undo the first tap's label and reset the zoom
      togglePin(lastTap.i);
      pick = -1;
      setView(null);
      lastTap = { x: 0, y: 0, t: 0, i: -1 };
      return;
    }
    const h = nearest(x, y);
    const listed = select(h);
    lastTap = { x, y, t, i: listed ? -1 : h }; // a double tap undoes a highlight, not a list
    hover = canTip && !listed ? h : -1;
  }
  function ontouchcancel() { two = null; tap = null; }
  onMount(() => {
    const opts = { passive: false };
    svgEl.addEventListener('touchstart', ontouchstart, opts);
    svgEl.addEventListener('touchmove', ontouchmove, opts);
    svgEl.addEventListener('touchend', ontouchend, opts);
    svgEl.addEventListener('touchcancel', ontouchcancel);
    return () => {
      svgEl.removeEventListener('touchstart', ontouchstart);
      svgEl.removeEventListener('touchmove', ontouchmove);
      svgEl.removeEventListener('touchend', ontouchend);
      svgEl.removeEventListener('touchcancel', ontouchcancel);
    };
  });

  // mouse and pen: drag a label to move it; double-click it to let the chart place it again
  let ldrag: { k: string; start: [number, number]; o: [number, number] } | null = null;
  let movingLabel = $state(false);
  // looked up under the pointer, since pointer capture sends clicks to the chart itself
  const labelAt = (e: MouseEvent) => (canLabel
    ? (document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-lbl]') as SVGElement | null) : null);

  function onpointerdown(e: PointerEvent) {
    if (e.pointerType === 'touch' || e.button !== 0) return; // touch: see the touch events above
    const t = labelAt(e);
    if (t) {
      const l = labels.out.find((l) => l.g === t.dataset.lbl);
      if (!l) return;
      ldrag = { k: l.g, start: local(e), o: [l.ox, l.oy] };
      movingLabel = true; hover = -1;
      svgEl.setPointerCapture(e.pointerId);
      return;
    }
    const [x, y] = local(e);
    if (x < m.l || x > W - m.r || y < m.t || y > H - m.b) return;
    drag = e.shiftKey && view && canZoom ? { pan: true, start: [x, y], v: curView() } : { a: [x, y], b: [x, y] };
    panning = !!drag.pan;
    svgEl.setPointerCapture(e.pointerId);
    hover = -1;
  }

  function onpointermove(e: PointerEvent) {
    if (e.pointerType === 'touch') return;
    if (e.pointerType === 'mouse') shiftCursor(e);
    if (ldrag) {
      const [x, y] = local(e);
      lblOff = { ...lblOff, [ldrag.k]: [ldrag.o[0] + x - ldrag.start[0], ldrag.o[1] + y - ldrag.start[1]] };
      return;
    }
    if (drag && drag.pan) {
      const [x, y] = local(e), dv = drag.v, spanX = dv.x1 - dv.x0, spanY = dv.y1 - dv.y0;
      const x0 = dv.x0 - ((x - drag.start[0]) / (W - m.l - m.r)) * spanX, y0 = dv.y0 + ((y - drag.start[1]) / (H - m.t - m.b)) * spanY;
      setView({ x0, x1: x0 + spanX, y0, y1: y0 + spanY });
      return;
    }
    if (drag) {
      drag.b = clampPlot(local(e));
      if (!canZoom) return;
      const [ax, ay] = drag.a, [bx, by] = drag.b;
      brush = { x: Math.min(ax, bx), y: Math.min(ay, by), w: Math.abs(bx - ax), h: Math.abs(by - ay) };
      return;
    }
    if (!canTip) return;
    // the nearest mark is looked up at most once per frame, however often the pointer reports
    hoverAt = local(e);
    if (!hoverFrame) hoverFrame = requestAnimationFrame(() => {
      hoverFrame = 0;
      if (!hoverAt || drag) return;
      const h = nearest(hoverAt[0], hoverAt[1]);
      if (h !== hover) hover = h;
    });
  }
  let hoverAt: [number, number] | null = null, hoverFrame = 0;

  function onpointerup(e: PointerEvent) {
    if (e.pointerType === 'touch') return;
    if (ldrag) { ldrag = null; movingLabel = false; return; }
    if (!drag) return;
    panning = false;
    if (drag.pan) { drag = null; return; }
    const [ax, ay] = drag.a, [bx, by] = drag.b;
    drag = null; brush = null;
    if (Math.hypot(bx - ax, by - ay) < 5) {
      // a click, not a drag: highlight the nearest mark, or remove its highlight
      const h = nearest(ax, ay);
      if (!select(h) && canTip) hover = h;
      return;
    }
    if (!canZoom) return;
    if (Math.abs(bx - ax) < 8 || Math.abs(by - ay) < 8) return;
    const [dx0, dy0] = toData([Math.min(ax, bx), Math.max(ay, by)]), [dx1, dy1] = toData([Math.max(ax, bx), Math.min(ay, by)]);
    setView({ x0: dx0, x1: dx1, y0: dy0, y1: dy1 });
  }

  function onpointercancel(e: PointerEvent) {
    if (e.pointerType === 'touch') return;
    drag = null; panning = false; brush = null; ldrag = null; movingLabel = false;
  }

  function onkeydown(e: KeyboardEvent) {
    if (!['ArrowRight', 'ArrowLeft', 'Escape', 'Enter', ' '].includes(e.key) || !order.length) return;
    e.preventDefault();
    if (e.key === 'Escape') { hover = -1; return; }
    if (e.key === 'Enter' || e.key === ' ') {
      if (select(hover)) tick().then(() => pickEl?.querySelector('input')?.focus());
      return;
    }
    if (!canTip) return;
    let j = order.findIndex((p) => p.i === hover);
    j = j < 0 ? 0 : (j + (e.key === 'ArrowRight' ? 1 : -1) + order.length) % order.length;
    hover = order[j].i;
  }

  // ---- PNG download: the chart as it is now, with a legend
  let saving = $state(false), saveFailed = $state(false);
  async function savePng() {
    saving = true; saveFailed = false; hover = -1;
    await tick();
    const col = (k: Kind) => resolveColor(fill(k));
    // the same entries as the legend above the chart
    const legend: LegendItem[] = [
      league.tier === 2 ? { k: 'up', label: 'Promoted', col: col('up') } : { k: 'champ', label: 'Champions', col: col('champ') },
      { k: 'rel', label: 'Relegated', col: col('rel') }
    ];
    if (pts.some((p) => p.on && p.d.cur)) legend.push({ k: 'cur', label: 'Current season', col: col('cur') });
    const parts = [countrySlug(league.country), league.slug ?? league.id, season || (from || to ? `${seasons[lo]}-to-${seasons[hiI]}` : ''), team ? teamSlug(team) : ''];
    try {
      await downloadPng({ svg: svgEl, w: W, h: H, plotRight: W - m.r, plotTop: m.t, legend, filename: parts.filter(Boolean).join('_') + '.png' });
    } catch (e) { console.error('PNG download:', e); saveFailed = true; }
    finally { saving = false; }
  }

  // ---- hint follows the input device
  // only what this chart lets you do
  const hintFor = (touch: boolean) => [
    canLabel ? (touch ? 'Tap a point to label it.' : 'Click a point to label it, drag a label to move it.') : canTip ? (touch ? 'Tap a point for its numbers.' : '') : '',
    canZoom ? (touch ? 'Pinch and drag with two fingers to zoom and move. Double-tap to reset.' : 'Drag to zoom, Shift+drag to move. Double-click to reset.') : ''
  ].filter(Boolean).join(' ');
  let touchy = $state(false);
  const hint = $derived(hintFor(touchy));
  const setHint = () => {
    touchy = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && !matchMedia('(hover: hover)').matches);
  };
  $effect(() => { void W; void H; setHint(); });
  onMount(() => {
    const mq = matchMedia('(pointer: coarse)');
    mq.addEventListener('change', setHint);
    return () => mq.removeEventListener('change', setHint);
  });

  // ---- team search: type to get suggestions, pick one to select it
  let teamInput = $state('');
  let listOpen = $state(false);
  let hi = $state(-1);
  // earlier names find the club too; the one that matched is shown next to it
  const earlier = (t: string) => { const q = norm(teamInput); return !q || norm(t).includes(q) ? '' : info.get(t)?.names?.find((n) => norm(n).includes(q)) ?? ''; };
  const opts = $derived.by(() => { const q = norm(teamInput); return teams.filter((t) => rangeTeams.has(t) && (!q || norm(t).includes(q) || earlier(t))); });
  // what the reader should know about the selected club: its names here, and mergers, successors and the like
  const teamNames = $derived(team ? nameHistory(rows.filter((d) => d.team === team)) : '');
  const label = (t: string) => {
    const n = t.toLowerCase(), raw = teamInput.trim().toLowerCase(), at = raw ? n.indexOf(raw) : -1;
    return at < 0 ? [t, '', ''] : [t.slice(0, at), t.slice(at, at + raw.length), t.slice(at + raw.length)];
  };
  function openOpts() {
    if (hi >= opts.length) hi = opts.length - 1;
    listOpen = true;
  }
  function closeOpts() { listOpen = false; hi = -1; }
  function pickTeam(t: string) { team = t; teamInput = t; closeOpts(); hover = -1; }
  $effect(() => { if (listOpen && hi >= 0) document.getElementById('opt' + hi)?.scrollIntoView({ block: 'nearest' }); });

  function onTeamKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!listOpen) { openOpts(); return; }
      if (!opts.length) return;
      hi = e.key === 'ArrowDown' ? (hi + 1) % opts.length : hi <= 0 ? opts.length - 1 : hi - 1;
    } else if (e.key === 'Enter') {
      if (listOpen && opts.length) { e.preventDefault(); pickTeam(opts[Math.max(hi, 0)]); }
    } else if (e.key === 'Escape') {
      teamInput = team; closeOpts();
    }
  }
  function onTeamInput() {
    hi = teamInput.trim() ? 0 : -1;
    if (!teamInput && team) { pickTeam(''); teamInput = ''; }
    openOpts();
  }

  function toggleKind(k: string) {
    if (k === 'cur') showCur = !showCur;
    else kinds = kinds.includes(k) ? kinds.filter((x) => x !== k) : [...kinds, k];
    hover = -1;
  }
  function reset() {
    team = season = from = to = teamInput = ''; kinds = []; showCur = true; hover = -1;
  }

  // ---- URL: read once on load, then mirror every change (debounced, no history entries)
  const current = () => toSearch({ team, season, from, to, kinds, showCur, view, pins, labels: lblOff });
  let urlReady = false, urlTimer: ReturnType<typeof setTimeout>;
  onMount(() => {
    const s = fromSearch(search ?? location.search, clubFinder(rows), seasons);
    const have = new Set(rows.map(key));
    team = teamInput = s.team; season = s.season; from = s.from; to = s.to; if (team && !rangeTeams.has(team)) team = teamInput = ''; pins = s.pins.filter((k) => have.has(k)); lblOff = s.labels ?? {}; kinds = s.kinds.filter((x) => x === 'rel' || x === (league.tier === 2 ? 'up' : 'champ')); showCur = s.showCur;
    if (s.view) setView(s.view);
    urlReady = true;
    return () => clearTimeout(urlTimer);
  });
  $effect(() => {
    const q = current();
    if (!urlReady || !has('url')) return;
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => {
      if (q !== location.search) replaceState(location.pathname + q + location.hash, {});
    }, 250);
  });
</script>

<svelte:window onkeydown={(e) => { shiftCursor(e); if (e.key === 'Escape') closePick(true); }} onkeyup={shiftCursor} onpointerdown={pickOutside} />

<!-- Transparency is set on fill and stroke rather than with opacity: Chrome composites every element with its
     own opacity separately, which made each repaint of the ~2,600 marks slow. -->
{#snippet shape(x: number, y: number, k: Kind, r: number, op: number, col: string)}
  {#if k === 'rest'}
    <circle cx={x} cy={y} {r} fill={col} fill-opacity={op === 1 ? undefined : op} stroke="var(--ring)" stroke-opacity={op === 1 ? undefined : op} stroke-width="1" />
  {:else}
    <path d={shapePath(x, y, k, r)} fill={col} fill-opacity={op === 1 ? undefined : op} stroke="var(--ring)" stroke-opacity={op === 1 ? undefined : op} stroke-width="1" stroke-linejoin={k === 'champ' ? 'round' : undefined} />
  {/if}
{/snippet}

{#if has('controls')}
<div class="controls pick" role="group" aria-label="League">
  <label class="f">Country<select id="country" value={league.country} onchange={(e) => switchCountry(e.currentTarget.value)}>
    {#each countries as c (c)}<option value={c}>{c}</option>{/each}
  </select></label>
  <label class="f">League<select id="league" value={league.id} onchange={(e) => switchLeague(e.currentTarget.value)}>
    {#each countryLeagues as l (l.id)}<option value={l.id}>{l.name}</option>{/each}
  </select></label>
</div>

<div class="controls" role="group" aria-label="Filters">
  <!-- range slider: two thumbs over one track; it clears the season or team only when they fall outside it -->
  <div class="rngf" role="group" aria-label="Range of seasons">
    <span class="yr" aria-hidden="true">{fmtSeason(seasons[lo])}</span>
    <div class="rng" style:--a={lo / last} style:--b={hiI / last}>
      <div class="trk"></div><div class="sel"></div>
      <input type="range" min="0" max={last} step="1" value={lo} aria-label="First season" aria-valuetext={fmtSeason(seasons[lo])}
        class:top={lo > last / 2} oninput={(e) => setRange(+e.currentTarget.value, hiI, e.currentTarget, true)} />
      <input type="range" min="0" max={last} step="1" value={hiI} aria-label="Last season" aria-valuetext={fmtSeason(seasons[hiI])}
        oninput={(e) => setRange(lo, +e.currentTarget.value, e.currentTarget, false)} />
    </div>
    <span class="yr" aria-hidden="true">{fmtSeason(seasons[hiI])}</span>
  </div>
  <div class="f"><label for="team">Team</label>
    <div class="cbx">
      <input id="team" type="text" role="combobox" aria-expanded={listOpen} aria-controls="teamOpts" aria-autocomplete="list"
        aria-activedescendant={listOpen && hi >= 0 ? 'opt' + hi : undefined}
        placeholder="Search teams" autocomplete="off" spellcheck="false"
        bind:this={teamIn} bind:value={teamInput}
        onfocus={() => { hi = -1; openOpts(); }}
        oninput={onTeamInput} onkeydown={onTeamKey}
        onblur={() => { closeOpts(); teamInput = team; }} />
      <button type="button" class="clr" aria-label="Clear team" hidden={!team} onclick={() => { pickTeam(''); teamIn?.focus(); }}>×</button>
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <!-- tabindex -1: browsers let Tab stop at a scrolling list, but this one closes as Tab leaves the field -->
      <ul id="teamOpts" role="listbox" tabindex="-1" aria-label="Teams" hidden={!listOpen}
        onmousedown={(e) => { e.preventDefault(); const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]'); if (li) pickTeam(opts[+li.dataset.i!]); }}>
        {#each opts as t, i (t)}
          {@const [a, b, c] = label(t)}
          <li role="option" id="opt{i}" data-i={i} aria-selected={i === hi}>{a}{#if b}<b>{b}</b>{/if}{c}{#if earlier(t)}<small>{earlier(t)}</small>{/if}</li>
        {:else}
          <li class="none" role="option" aria-disabled="true" aria-selected="false">No team found</li>
        {/each}
      </ul>
    </div></div>
  <label class="f">Season<select id="season" value={season} onchange={(e) => { season = e.currentTarget.value; hover = -1; }}>
    <option value="">All seasons</option>
    {#each rangeSeasons.slice().reverse() as s (s)}<option value={s}>{fmtSeason(s)}</option>{/each}
  </select></label>
  <button type="button" class="reset" onclick={reset}>Clear filters</button>
  {#if pins.length}<button type="button" class="reset" onclick={() => { pins = []; lblOff = {}; }}>Clear {pins.length === 1 ? 'label' : `${pins.length} labels`}</button>{/if}
</div>
{#if team && (teamNames || info.get(team)?.note)}
  <p class="hint club">{#if teamNames}Names in this league: {teamNames}. {/if}{info.get(team)?.note ?? ''}
    {#each (info.get(team)?.related ?? []).filter((t) => rangeTeams.has(t)) as t (t)}{' '}<button type="button" onclick={() => pickTeam(t)}>Show {t}</button>{/each}</p>
{/if}
{/if}

{#if !has('filters')}
<!-- a plain legend: the same entries, not clickable -->
<ul class="legend static" aria-label="Legend">
  {#if league.tier === 2}
    <li><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M-6,4.5H6L0,-6Z" fill="var(--up)"/></svg>Promoted</li>
  {:else}
    <li><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M0,-6.5L1.9,-2.1L6.2,-2L2.9,0.9L3.8,5.3L0,3L-3.8,5.3L-2.9,0.9L-6.2,-2L-1.9,-2.1Z" fill="var(--up)"/></svg>Champions</li>
  {/if}
  <li title="Including clubs that left the league for reasons other than results (marked with a cross)"><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M-6,-4.5H6L0,6Z" fill="var(--rel)"/></svg>Relegated</li>
  {#if pts.some((p) => p.on && p.d.cur)}<li><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M0,-6.2L6.2,0L0,6.2L-6.2,0Z" fill="var(--now)"/></svg>Current season</li>{/if}
</ul>
{:else}
<div class="legend" role="group" aria-label="Legend and filters">
  {#if league.tier === 2}
    <button type="button" data-k="up" aria-pressed={kinds.includes('up')} onclick={() => toggleKind('up')}><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M-6,4.5H6L0,-6Z" fill="var(--up)"/></svg>Promoted</button>
  {:else}
    <button type="button" data-k="champ" aria-pressed={kinds.includes('champ')} onclick={() => toggleKind('champ')}><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M0,-6.5L1.9,-2.1L6.2,-2L2.9,0.9L3.8,5.3L0,3L-3.8,5.3L-2.9,0.9L-6.2,-2L-1.9,-2.1Z" fill="var(--up)"/></svg>Champions</button>
  {/if}
  <button type="button" data-k="rel" aria-pressed={kinds.includes('rel')} title="Relegated, including clubs that left the league for reasons other than results (marked with a cross): resigned, folded, expelled, refused a licence, demoted as punishment or merged" onclick={() => toggleKind('rel')}><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M-6,-4.5H6L0,6Z" fill="var(--rel)"/></svg>Relegated</button>
  <button type="button" data-k="cur" aria-pressed={showCur} title="Show or hide this season's table so far" onclick={() => toggleKind('cur')}><svg aria-hidden="true" viewBox="-7 -7 14 14"><path d="M0,-6.2L6.2,0L0,6.2L-6.2,0Z"/></svg>Current season</button>
</div>
{/if}

<div class="fig" bind:clientWidth={W} bind:clientHeight={H}>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <!-- "application" while the arrow keys work, so screen readers pass them on; otherwise a plain picture -->
  <svg bind:this={svgEl} tabindex={canTip ? 0 : undefined} role={canTip ? 'application' : 'img'} aria-roledescription={canTip ? 'interactive chart' : undefined}
    aria-label="Scatter plot of goals scored per game against goals conceded per game for every {league.name} team-season.{canTip ? ` Use left and right arrow keys to step through points${canLabel ? ', and Enter to label one' : ''}.` : ''}"
    class:can-pan={canPan} class:panning class:nozoom={!canZoom} class:moving-label={movingLabel}
    {onpointerdown} {onpointermove} {onpointerup} {onpointercancel} onlostpointercapture={onpointercancel} {onkeydown}
    onpointerleave={(e) => { if (e.pointerType !== 'touch' && !drag) { hoverAt = null; hover = -1; } }}
    onmousedown={(e) => e.preventDefault()}
    ondblclick={(e) => {
      const t = labelAt(e);
      if (t) { const { [t.dataset.lbl ?? '']: _, ...rest } = lblOff; lblOff = rest; return; }
      if (canZoom && view) setView(null);
    }}
    onblur={() => (hover = -1)}>
    {#if W && H}
      <defs><clipPath id="{uid}-clip"><rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} /></clipPath></defs>
      {#each tx.out as t (t)}
        <line x1={sx(t)} x2={sx(t)} y1={m.t} y2={H - m.b} stroke="var(--grid)" /><text x={sx(t)} y={H - m.b + 18} text-anchor="middle" font-size="12" fill="var(--ink2)">{t.toFixed(tx.dec)}</text>
      {/each}
      {#each ty.out as t (t)}
        <line x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} stroke="var(--grid)" /><text x={m.l - 8} y={sy(t) + 4} text-anchor="end" font-size="12" fill="var(--ink2)">{t.toFixed(ty.dec)}</text>
      {/each}
      <line x1={m.l} x2={W - m.r} y1={H - m.b} y2={H - m.b} stroke="var(--axis)" /><line x1={m.l} x2={m.l} y1={m.t} y2={H - m.b} stroke="var(--axis)" />
      <text x={(m.l + W - m.r) / 2} y={H - 6} text-anchor="middle" font-size="13" fill="var(--ink2)">Goals scored per game</text>
      <text transform="translate(16 {(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle" font-size="13" fill="var(--ink2)">Goals conceded per game</text>
      <g clip-path="url(#{uid}-clip)">
        {#each drawn as p (p.i)}{@render shape(p.x, p.y, p.k, SIZE[p.k], p.op, p.col)}{/each}
      </g>
      <!-- leader lines, under the highlighted marks -->
      <g class="lbls" aria-hidden="true">
        {#each labels.lines as l (l.k)}<path class="lead-halo" d={l.d} /><path class="lead" d={l.d} />{/each}
      </g>
      <g clip-path="url(#{uid}-clip)" class="pins">
        {#each pinned as p (p.i)}{@render shape(p.x, p.y, p.k, SIZE[p.k] * PIN, 1, fill(p.k, 'pin'))}{/each}
      </g>
      <g class="lbls" aria-hidden="true">
        {#each labels.out as l (l.i)}<text x={l.x} y={l.y} text-anchor={l.a} data-lbl={l.g} class:drag={canLabel}>{l.text}</text>{/each}
      </g>
      <rect fill="var(--mark)" fill-opacity=".08" stroke="var(--mark)" stroke-dasharray="4 3"
        width={brush?.w ?? 0} height={brush?.h ?? 0} visibility={brush ? 'visible' : 'hidden'} {...brush ? { x: brush.x, y: brush.y } : {}} />
    {/if}
  </svg>
  <!-- the hover highlight: a separate layer over the chart (see .hov in football.css), so moving the pointer
       repaints only this, not the marks underneath. Not part of the PNG download. -->
  <svg class="hov" aria-hidden="true" width={W} height={H}>
    {#if W && H}
      <defs><clipPath id="{uid}-hclip"><rect x={m.l} y={m.t} width={W - m.l - m.r} height={H - m.t - m.b} /></clipPath></defs>
      <g clip-path="url(#{uid}-hclip)">
        {#each group as q (q.i)}{@render shape(q.x, q.y, q.k, SIZE[q.k] * HOVER, 1, fill(q.k, 'hov'))}{/each}
      </g>
    {/if}
  </svg>
  <div class="tip multi" class:on={hover >= 0} bind:this={tipEl} role="status" aria-live="polite" style:left="{tipPos.x}px" style:top="{tipPos.y}px">
    {#if tip.rows.length}
      <table class="mt"><thead><tr><th>Team</th><th>GF</th><th>GA</th><th>Pts</th><th>Pos</th></tr></thead><tbody>
        {#each tip.rows as q (q.i)}
          {@const d = q.d}
          <tr class:cur={q.i === tip.cur}>
            <td><span class="tm"><svg viewBox="-7 -7 14 14">{@render shape(0, 0, q.k, ICON[q.k], 1, fill(q.k))}</svg><span>{d.name}{#if d.name !== d.team}<span class="pg">later {d.team}</span>{/if}<span class="pg">{fmtSeason(d.season)}{d.cur ? `, ${d.p} played` : ''}{d.ded ? `, −${d.ded} pts deducted` : ''}</span></span></span></td>
            <td>{d.gf}<span class="pg">{(d.gf / d.p).toFixed(2)}/g</span></td>
            <td>{d.ga}<span class="pg">{(d.ga / d.p).toFixed(2)}/g</span></td>
            <td>{d.pts}</td>
            <td>{ord(d.pos)}<span class="pg">of {d.n}</span></td>
          </tr>
          {#if d.left}<tr class="note" class:cur={q.i === tip.cur}><td colspan="5">{firstSentence(d.left[1])}</td></tr>{/if}
        {/each}
      </tbody></table>
      {#if tip.more}<div class="x">+{tip.more} more: pick a team or a range of seasons to narrow it down</div>{/if}
    {/if}
  </div>
  {#if pick >= 0 && picked.length}
    <!-- the list for a spot several team-seasons share: tick any or all to highlight them -->
    <div class="tip multi pick" bind:this={pickEl} role="dialog" aria-label="Highlight team-seasons at this point" style:left="{pickPos.x}px" style:top="{pickPos.y}px">
      <table class="mt"><thead><tr>
        <th><label class="all"><input type="checkbox" checked={allPicked} indeterminate={somePicked && !allPicked} onchange={toggleAll} />All {picked.length}</label></th>
        <th>GF</th><th>GA</th><th>Pts</th><th>Pos</th>
      </tr></thead><tbody>
        {#each picked as q (q.i)}
          {@const d = q.d}
          <tr class:cur={pinSet.has(key(d))}>
            <td><label class="tm"><input type="checkbox" checked={pinSet.has(key(d))} onchange={() => toggleKey(key(d))} /><svg viewBox="-7 -7 14 14">{@render shape(0, 0, q.k, ICON[q.k], 1, fill(q.k))}</svg><span>{d.name}{#if d.name !== d.team}<span class="pg">later {d.team}</span>{/if}<span class="pg">{fmtSeason(d.season)}{d.cur ? `, ${d.p} played` : ''}{d.ded ? `, −${d.ded} pts deducted` : ''}</span></span></label></td>
            <td>{d.gf}<span class="pg">{(d.gf / d.p).toFixed(2)}/g</span></td>
            <td>{d.ga}<span class="pg">{(d.ga / d.p).toFixed(2)}/g</span></td>
            <td>{d.pts}</td>
            <td>{ord(d.pos)}<span class="pg">of {d.n}</span></td>
          </tr>
        {/each}
      </tbody></table>
      <button type="button" class="close" aria-label="Close" onclick={() => closePick(true)}>×</button>
    </div>
  {/if}
  <div class="zoom" role="group" aria-label="Zoom">
    <button type="button" class="txt" hidden={!view || !canZoom} onclick={() => setView(null)}>Reset zoom</button>
    <!-- the site's share panel (Share.svelte), with a link to this view -->
    {#if has('share')}<Share class="txt" align="right" heading="Link to this view" title="{league.name}: goals scored and conceded per game"
      url={() => `${location.origin}${chartPath(league)}${current()}`} />{/if}
    {#if has('download')}<button type="button" class="txt" disabled={saving} title="Download the chart as it is now, with a legend" onclick={savePng}>{saving ? 'Saving…' : saveFailed ? 'Download failed. Retry' : 'Download PNG'}</button>{/if}
  </div>
</div>
{#if hint || !has('controls')}
  <p class="hint">{hint}{#if !has('controls')}{' '}<a href="{chartPath(league)}{current()}" target="_blank" rel="noopener">Open full chart ↗</a>{/if}</p>
{/if}

