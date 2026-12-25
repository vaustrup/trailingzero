<!--
  The World Cup ball story. Its title, opening paragraph and card picture are in meta.ts.

  Scrolling drives everything but the air: the ball, the camera, the wind speed and the charts all follow from one
  number, t, which is 0 at the first text, 1 at the second and so on. `keys` says what the scene looks like at each text.
-->
<script module lang="ts">
  // ask for the 3D code at once, not only when the page has started up
  const scene = typeof window !== 'undefined' ? import('#lib/ball/tunnel.ts') : null;

  /** Puts the picture of the first ball exactly where the 3D ball will appear (the same sums as `placeCamera` and `beside`
   *  in tunnel.ts, for the first scene). It also runs inside the page's HTML, before any other script, so it can't use
   *  anything from outside. */
  function placeFirst(img: HTMLImageElement) {
    const box = img.parentElement!, w = box.clientWidth, h = box.clientHeight, tan = Math.tan(Math.PI / 12), a = w / h;
    const d = Math.max((3.1 * Math.min(1, 0.45 + 0.35 * a)) / (tan * a), (3.1 * 0.42) / tan);
    const side = (1.06 * h) / (tan * Math.sqrt(d * d - 1)), dark = document.documentElement.dataset.theme === 'dark';
    img.style.width = img.style.height = side + 'px';
    img.style.left = w / 2 + (w >= 640 && w > h * 1.2 && h > innerHeight * 0.7 ? (h < 440 ? 0.22 : 0.17) * w : 0) - side / 2 + 'px';
    img.style.top = h / 2 - side / 2 + 'px';
    // a large window needs the large picture, or the ball turns visibly sharper when the 3D takes over
    const big = side * devicePixelRatio > 1000, files = img.dataset;
    const src = (dark ? (big ? files.darkBig : files.dark) : big ? files.lightBig : files.light)!;
    // until the sharp picture is here, its background shows a tiny one that comes with the page itself
    img.onload = () => { img.style.background = 'none'; };
    if (img.getAttribute('src') !== src) img.src = src;
    else if (img.complete && img.naturalWidth) img.style.background = 'none';
  }
</script>

<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { onMount, tick } from 'svelte';
  import { balls, dragCoefficient, dragForce, lowestAt, maxSpeed, minSpeed, narrowing, type BallId } from '#lib/ball/drag.ts';
  import firstDark from '#lib/ball/first-dark.webp';
  import firstDarkBig from '#lib/ball/first-dark-big.webp';
  import firstDarkTiny from '#lib/ball/first-dark-tiny.webp?inline';
  import firstLight from '#lib/ball/first-light.webp';
  import firstLightBig from '#lib/ball/first-light-big.webp';
  import firstLightTiny from '#lib/ball/first-light-tiny.webp?inline';
  import type { Pose, Tunnel } from '#lib/ball/tunnel.ts';
  import { meta } from './meta';

  type Key = { ball: BallId; kmh?: number; from?: number; yaw: number; pitch: number; half: number; ahead?: number; close?: number; row?: number; turn?: number };
  const front = { pitch: 0.06, half: 3.1 };
  const tunnelView = { yaw: 0.16, pitch: 0.1, half: 4.1, ahead: 1 };
  const seam = { yaw: -0.75, pitch: 0.5, half: 0.5, close: 1 };
  // one per text, in order; a wind speed means the air is on. In between, the speed climbs with the scroll; `from` is
  // the speed at which the air arrives. Every ball starts at the same speed, FIRST.
  const FIRST = 30;
  const keys: Key[] = [
    { ball: 'tiento', ...front, yaw: -0.75 },
    { ball: 'tiento', ...front, yaw: -0.4 }, // passed on the way: see the opening move in `pose`
    { ball: 'tiento', yaw: -0.1, pitch: 0.12, half: 0.95, close: 1 },
    { ball: 'jabulani', ...front, yaw: -0.3, half: 11 },
    { ball: 'jabulani', ...front, yaw: 0.2, half: 2.5 },
    { ball: 'jabulani', ...front, yaw: 0.9, half: 2.8 },
    { ball: 'telstar', ...front, yaw: -0.4 },
    { ball: 'telstar', kmh: FIRST, ...tunnelView },
    { ball: 'telstar', kmh: 45, ...tunnelView },
    { ball: 'telstar', kmh: 60, ...tunnelView },
    { ball: 'teamgeist', ...front, yaw: 0.5 },
    { ball: 'teamgeist', ...front, yaw: -0.3, half: 2.6 },
    { ball: 'jabulani', ...seam },
    { ball: 'jabulani', from: FIRST, kmh: 50, ...tunnelView },
    { ball: 'jabulani', kmh: 65, yaw: 0.8, pitch: 0.2, half: 3.2, ahead: 0.9 },
    { ball: 'jabulani', kmh: 85, yaw: 0.5, pitch: 0.15, half: 3.6, ahead: 0.9 },
    { ball: 'jabulani', ...front, yaw: 0.8 }, // the first chart
    { ball: 'jabulani', ...front, yaw: 0.1, half: 2.6 },
    { ball: 'brazuca', ...seam },
    { ball: 'brazuca', kmh: FIRST, ...tunnelView },
    { ball: 'brazuca', kmh: 55, ...tunnelView },
    { ball: 'trionda', kmh: FIRST, yaw: -0.35, pitch: 0.16, half: 3.4, ahead: 0.8 },
    { ball: 'trionda', kmh: 43, ...tunnelView },
    { ball: 'trionda', kmh: 100, ...tunnelView },
    { ball: 'trionda', ...front, yaw: 0 }, // the second chart
    { ball: 'trionda', ...front, yaw: 0, row: 1, turn: 0 }
  ];
  const last = keys.length - 1, LINES = 16, DOTS = 24;

  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  /** 0 before a, 1 after b, easing in between */
  const ease = (x: number, a: number, b: number) => { const f = clamp((x - a) / (b - a)); return f * f * (3 - 2 * f); };
  const mix = (a: number, b: number, f: number) => a + (b - a) * f;

  function pose(t: number): Pose {
    const i = Math.min(Math.floor(t), last - 1), f = t - i, a = keys[i], b = keys[i + 1];
    const e = ease(f, 0.12, 0.88);
    // where one ball follows another in the wind, the speed is back at the start before the new ball appears
    const speed = a.kmh && b.kmh ? mix(a.kmh, b.kmh, a.ball === b.ball ? f : clamp(f / 0.35)) : a.kmh ?? (b.kmh ? mix(b.from ?? b.kmh, b.kmh, clamp((f - 0.72) / 0.28)) : FIRST);
    // the scene in South Africa: the ball comes closer and swerves (how far it swerves is made up)
    const wobble = ease(t, 3, 3.4) * (1 - ease(t, 3.75, 4.05)), w = (t - 3) * 15;
    const view = {
      yaw: mix(a.yaw, b.yaw, e), pitch: mix(a.pitch, b.pitch, e), half: a.half * (b.half / a.half) ** e, // even zoom
      close: mix(a.close ?? 0, b.close ?? 0, e)
    };
    if (t < 2) {
      // the opening is one long move onto the laces: it turns first, then zooms more and more, and doesn't stop between texts
      const s = ease(t, 0, 2), z = s ** 1.8, from = keys[0], to = keys[2];
      view.yaw = mix(from.yaw, to.yaw, s); view.pitch = mix(from.pitch, to.pitch, s);
      view.half = from.half * (to.half / from.half) ** z;
      view.close = 1 - (1 - s ** 1.5) * (view.half / from.half); // so the laces glide evenly to the middle of the picture
    }
    return {
      ...view, was: a.ball, now: b.ball, morph: a.ball === b.ball ? 1 : ease(f, a.kmh && b.kmh ? 0.35 : 0.25, 0.75),
      speed: speed / 3.6,
      // the air comes in from the left just before its text, and leaves to the right after it
      wind: a.kmh ? f < 0.95 || !!b.kmh : !!b.kmh && f > 0.15,
      tail: a.kmh && !b.kmh ? mix(-8, 11, clamp((f - 0.05) / 0.9)) : -8,
      head: b.kmh && !a.kmh ? mix(-8, 11, clamp((f - 0.15) / 0.8)) : 11,
      // how far into the wind tunnel the scene is; below 0, even air on its way out has to go
      air: a.kmh && b.kmh ? 1 : a.kmh ? 1 - clamp((f - 0.6) / 0.35) : b.kmh ? (f > 0.15 ? clamp((f - 0.15) / 0.35) : -1) : f > 0.3 ? -1 : 0,
      ahead: mix(a.ahead ?? 0, b.ahead ?? 0, e),
      x: wobble * 1.1 * (Math.sin(w) + 0.5 * Math.sin(w * 1.9 + 1)), y: wobble * 0.7 * Math.sin(w * 1.37 + 0.6),
      opening: 1 - ease(t, 0, 1),
      row: mix(a.row ?? 0, b.row ?? 0, e), turn: (1 - e) * 1.6 * (b.row ?? 0)
    };
  }

  let t = $state(0), failed = $state(false), ready = $state(false);
  let start = $state(0); // goes up when the 3D has to start again, which needs a new canvas
  let under = $state.raw<{ id: BallId; x: number; y: number }[]>([]);
  let windy = $state(0); // 1 while there is air at the ball
  let canvas = $state<HTMLCanvasElement>()!;
  let first: HTMLImageElement, stage: HTMLElement, story: HTMLElement;

  const now = $derived(pose(t));
  const shown = $derived(balls[now.morph < 0.5 ? now.was : now.now]);
  /** The drag on the ball on show, in newtons */
  const drag = $derived(mix(dragForce(now.was, now.speed) || 0, dragForce(now.now, now.speed) || 0, now.morph));
  const lines = $derived(ease(t, LINES - 0.75, LINES - 0.5) * (1 - ease(t, LINES + 0.4, LINES + 0.6)));
  const dots = $derived(ease(t, DOTS - 0.75, DOTS - 0.5) * (1 - ease(t, DOTS + 0.35, DOTS + 0.55)));
  const chart = $derived(Math.max(lines, dots));
  const names = $derived(ease(t, last - 0.25, last - 0.02));

  onMount(() => {
    const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
    const dark = () => root.dataset.theme === 'dark';
    const texts = [...story.querySelectorAll<HTMLElement>('.step > div')];
    let tunnel: Tunnel | undefined, gone = false;
    /** Which text is in the middle of the space that the header (and on phones the scene) leaves free. */
    function where() {
      const box = stage.getBoundingClientRect(), beside = box.height > innerHeight * 0.7;
      const line = beside ? box.top + box.height / 2 : (Math.max(box.bottom, 0) + innerHeight) / 2;
      const mid = texts.map((d) => { const r = d.getBoundingClientRect(); return r.top + r.height / 2; });
      let i = mid.findLastIndex((m) => m <= line);
      const p = i < 0 ? 0 : i >= last ? last : i + (line - mid[i]) / (mid[i + 1] - mid[i]);
      // reduced motion: one still picture per text
      return still.matches ? Math.round(p) : p;
    }
    const follow = () => { const p = where(); if (tunnel) tunnel.scroll(p); else t = p; };
    const calm = () => { tunnel?.set({ playing: !still.matches }); follow(); };
    const theme = new MutationObserver(() => tunnel?.set({ dark: dark() }));
    theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    still.addEventListener('change', calm);
    addEventListener('scroll', follow, { passive: true }); addEventListener('resize', follow);
    follow();
    const fit = () => { if (!ready) placeFirst(first); };
    addEventListener('resize', fit); fit();
    let losses = 0, awake = () => {};
    async function begin() {
      try {
        const { createTunnel } = await scene!;
        if (gone) return;
        const mine = createTunnel(canvas, { ball: 'tiento', speed: 10, dark: dark(), playing: !still.matches,
          story: { pose, shown: (at, u, w) => { if (tunnel && tunnel !== mine) return; t = at; windy = w; if (at > last - 1) under = u; } } });
        tunnel = mine;
        const since = performance.now();
        canvas.addEventListener('webglcontextlost', () => { if (tunnel === mine) again(performance.now() - since); }, { once: true });
        follow(); mine.started.then(() => { if (tunnel === mine) ready = true; });
        if (import.meta.env.DEV) (window as unknown as { tunnel: Tunnel }).tunnel = tunnel;
      } catch (e) { console.error(e); failed = true; }
    }
    /** The browser has dropped the 3D (phones do this to save memory, often while another app is open): start afresh,
     *  once the page is on screen. If it keeps happening right after a start, give up. */
    async function again(lasted: number) {
      tunnel?.destroy(); tunnel = undefined; ready = false; windy = 0;
      losses = lasted < 10000 ? losses + 1 : 1;
      follow(); placeFirst(first);
      if (losses > 3) { failed = true; return; }
      start++; await tick();
      if (document.hidden) await new Promise<void>((done) => {
        awake = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', awake); done(); } };
        document.addEventListener('visibilitychange', awake);
      });
      if (!gone) begin();
    }
    begin();
    return () => {
      gone = true; theme.disconnect(); still.removeEventListener('change', calm);
      removeEventListener('scroll', follow); removeEventListener('resize', follow); removeEventListener('resize', fit); document.removeEventListener('visibilitychange', awake); tunnel?.destroy();
    };
  });

  // ---- the two charts share their speed axis
  let W = $state(600), H = $state(400);
  const T = 62, B = 58, R = $derived(W < 480 ? 12 : 28);
  const gap = $derived((H - T - B - 46) / 4); // between the rows of the second chart
  const tight = $derived(gap < 38 || W < 480); // no room for the names above the rows: they go to the left of them
  const L = $derived(tight && t > (LINES + DOTS) / 2 ? 108 : 58);
  const kmh = (v: number) => v * 3.6;
  const x = (k: number) => L + ((k - 25) / (130 - 25)) * (W - L - R);
  const y = (cd: number) => H - B - (cd / 0.65) * (H - B - T);
  /** A ball's line between two speeds (in m/s) */
  const curve = (b: BallId, from = minSpeed, to = maxSpeed) => Array.from({ length: 160 }, (_, i) => from + ((to - from) * i) / 159)
    .map((v, i) => `${i ? 'L' : 'M'}${x(kmh(v)).toFixed(1)} ${y(dragCoefficient(b, v)).toFixed(1)}`).join('');
  const measured: BallId[] = ['telstar', 'teamgeist', 'jabulani', 'brazuca', 'trionda'];
  /** The speed, in km/h, at which a ball's drag coefficient is lowest. */
  const lowest = (b: BallId) => Math.round(kmh(lowestAt(b)));
  const rowY = (i: number) => T + 24 + gap * i;
</script>

<svelte:head>
  <title>{meta.title} · trailingzero</title>
  <meta name="description" content={meta.summary}>
</svelte:head>

{#snippet ref(n: number[])}<sup class="ref">{#each n as i}<a href="#src-{i}">[{i}]</a>{/each}</sup>{/snippet}

<!-- what the scene shows, for screen readers -->
{#snippet pic(what: string)}<p class="tz-sr">Picture: {what}.</p>{/snippet}

<main>
<article>
  <div class="story" bind:this={story}>
    <div class="stage" bind:this={stage}>
      <!-- described at the end of each text, see `pic` -->
      <div class="scene" aria-hidden="true" style:opacity={1 - chart}>
        <img class="still" fetchpriority="high" style:--light="url({firstLightTiny})" style:--dark="url({firstDarkTiny})" class:done={ready || t > 1.5} data-light={firstLight} data-light-big={firstLightBig} data-dark={firstDark} data-dark-big={firstDarkBig} alt="" bind:this={first}>
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- our own function, run before the page's other scripts -->
        {@html `<script>(${placeFirst})(document.currentScript.parentElement.querySelector('.still'))</` + 'script>'}
        {#key start}<canvas bind:this={canvas} class:ready></canvas>{/key}
      </div>
      {#if failed}<p class="failed">This browser can't show the 3D scene, but the story and its charts still work.</p>{/if}

      <p class="tag" aria-hidden="true" style:opacity={(1 - chart) * (1 - now.row) * ease(t, 0.3, 0.7)}>
        <b>{shown.name}</b> {shown.year}
        {#if windy > 0.01}<span style:opacity={windy}>{Math.round(kmh(now.speed))} km/h<i class="drag">Drag <i style:width="{drag * 22}px"></i></i></span>{/if}
      </p>

      {#if t > last - 0.5}
        <div class="names" aria-hidden="true" style:opacity={names}>
          {#each under as u (u.id)}<span style:left="{u.x * 100}%" style:top="{u.y * 100}%"><b>{balls[u.id].year}</b> {balls[u.id].name}</span>{/each}
        </div>
      {/if}

      <div class="chart" aria-hidden="true" bind:clientWidth={W} bind:clientHeight={H}>
        <svg width={W} height={H} style:opacity={chart}>
          <rect class="band" x={x(80)} width={x(89) - x(80)} y={T} height={H - T - B} />
          <text class="kick" x={x(84.5)} y={T - 12} text-anchor="middle">Typical World Cup kicks</text>
          {#each [40, 60, 80, 100, 120] as k}<text x={x(k)} y={H - B + 22} text-anchor="middle">{k}</text>{/each}
          <text class="on" x={(L + W - R) / 2} y={H - B + 48} text-anchor="middle">Speed (km/h)</text>
          <line class="axis" x1={L} x2={W - R} y1={H - B} y2={H - B} />
          <g style:opacity={lines}>
            <text class="on" transform="translate(14 {(T + H - B) / 2}) rotate(-90)" text-anchor="middle">Drag coefficient</text>
            {#each [0, 0.2, 0.4, 0.6] as c}<text x={L - 10} y={y(c) + 5} text-anchor="end">{c}</text>{/each}
            {#each ['telstar', 'jabulani'] as const as b, i}
              {@const from = LINES - 0.6 + i * 0.15}
              {@const [start, done] = narrowing(b)}
              <g class:hot={b === 'jabulani'}>
                <path d={curve(b)} pathLength="1" stroke-dasharray="1" stroke-dashoffset={1 - ease(t, from, from + 0.3)} />
                <path class="busy" d={curve(b, start, done)} style:opacity={ease(t, from + 0.25, from + 0.4)} />
                <g style:opacity={ease(t, from + 0.25, from + 0.4)}>
                  <text class="name" x={x(b === 'telstar' ? 43 : 60)} y={y(b === 'telstar' ? 0.27 : 0.4)} text-anchor={b === 'telstar' ? 'end' : 'start'}>{balls[b].name}</text>
                  <circle cx={x(kmh(done))} cy={y(dragCoefficient(b, done))} r="7" />
                  <!-- under its dot, but never on the grey band -->
                  <text x={b === 'telstar' ? Math.min(x(kmh(done)), x(80) - 46) : Math.max(x(kmh(done)), x(89) + 46)} y={Math.min(y(dragCoefficient(b, done)) + 28, H - B - 5)} text-anchor="middle">narrow wake</text>
                </g>
              </g>
            {/each}
          </g>
          <g style:opacity={dots}>
            <text class="on" x={0} y={16}>Speed at which the wake is narrowest</text>
            {#each measured as b, i}
              {@const v = lowest(b)}
              {@const grow = ease(t, DOTS - 0.55 + i * 0.08, DOTS - 0.38 + i * 0.08)}
              <line class="row" class:hot={b === 'jabulani'} x1={x(25)} x2={x(mix(25, v, grow))} y1={rowY(i)} y2={rowY(i)} />
              <circle class:hot={b === 'jabulani'} cx={x(mix(25, v, grow))} cy={rowY(i)} r="7" style:opacity={grow} />
              <text class="on" class:hot={b === 'jabulani'} x={tight ? x(25) - 10 : x(25)} y={rowY(i) + (tight ? 5 : -11)} text-anchor={tight ? 'end' : 'start'} style:opacity={grow}><tspan class="year">{balls[b].year}</tspan> {balls[b].name}</text>
              <text class="on value" class:tight class:hot={b === 'jabulani'} x={x(v) + 13} y={rowY(i) + 5} style:opacity={grow}>{v}</text>
            {/each}
          </g>
        </svg>
      </div>
    </div>

    <div class="steps">
      <section class="step first"><div>
        <h1>{meta.title}</h1>
        <p class="lede">{meta.summary}</p>
        {@render pic('the brown leather ball of 1930')}
      </div></section>

      <section class="step"><div>
        <h2>1930</h2>
        <p>The first World Cup had no official ball. Before the final in Montevideo, Uruguay and Argentina each wanted to play with their own, so the referee came out with one under each arm and tossed a coin{@render ref([1])}. Argentina won the toss, and the match began with their ball, the Tiento, made of 12 strips of brown leather.</p>
        {@render pic('the 1930 ball, turning towards its laces')}
      </div></section>

      <section class="step"><div>
        <p>It was laced shut like a boot, because somebody had to get the bladder in and blow it up. The laces stood out from the surface, and the leather between the seams bulged.</p>
        <p>By the rules of the time, a dry ball was no heavier than a modern one{@render ref([2])}. But the leather soaked up water, so in the rain it quickly became heavy and hard to play{@render ref([3])}. Heading it could be dangerous, not least because of the laces{@render ref([2])}.</p>
        {@render pic('a close-up of the laces on the 1930 ball')}
      </div></section>

      <section class="step"><div>
        <h2>2010</h2>
        <p>Eighty years later, in South Africa, the ball looked like this. The Jabulani had just eight panels, bonded together with heat{@render ref([4])}. There were no stitches, no laces, and hardly any seams.</p>
        <p>Adidas, who made it, promised an unusually stable flight{@render ref([5])}. Many of the players saw something else.</p>
        {@render pic('the Jabulani, a white ball with coloured triangles, swerving in the distance')}
      </div></section>

      <section class="step"><div>
        <p>Goalkeepers complained before the tournament had even begun. “The trajectory is really unpredictable,” said Italy's Gianluigi Buffon{@render ref([6])}. Spain's Iker Casillas likened it to a beach ball{@render ref([7])}, and Brazil's Júlio César to the plastic ones sold in supermarkets{@render ref([5])}.</p>
        <p>Goalkeepers often dislike a new ball, but this time strikers joined in. Brazil's Luís Fabiano said it changed direction as if it didn't want to be kicked, and Italy's Giampaolo Pazzini called it a disaster{@render ref([5])}.</p>
        {@render pic('the Jabulani from nearby')}
      </div></section>

      <section class="step"><div>
        <p>Adidas replied that the teams had been given the ball well ahead of time{@render ref([6])}. A ball with large smooth areas wouldn't fly straight, its makers explained, so they had added small bumps and grooves to keep it stable{@render ref([8])}.</p>
        <p>So the makers knew that smoothness was a risk. To see why, we need to go back 40 years.</p>
        {@render pic('the Jabulani from another side')}
      </div></section>

      <section class="step"><div>
        <h2>1970</h2>
        <p>Ask people to describe a football, and this is the design most of them would think of first: 20 white hexagons and 12 black pentagons. The Telstar was made to stand out on black-and-white television{@render ref([9])}.</p>
        <p>Sewing it together took about four metres of seams{@render ref([10])}. They were there to hold the ball together, but they also changed how the air flowed around it, and that turned out to matter a great deal.</p>
        {@render pic('the Telstar, with its white hexagons and black pentagons')}
      </div></section>

      <section class="step"><div>
        <p>Here is the Telstar in a wind tunnel, without any spin. We start gently. At around 30 km/h, the air slips around the front but lets go near the ball's widest point. It can't follow the curve round to the back.</p>
        <p>It leaves behind a broad, churning wake, shown here in orange. Air presses on the ball from all sides, but in the wake the pressure is low. The push from behind is then too weak to balance the push from the front. That difference is most of the drag, the force that slows a football down.</p>
        {@render pic('the Telstar in the wind tunnel at 30 km/h, with a wide wake')}
      </div></section>

      <section class="step"><div>
        <p>Now the wind picks up, and the wake begins to shrink. Around 45 km/h, the air no longer lets go at the widest point. It holds on a little longer and starts to follow the curve towards the back{@render ref([11])}.</p>
        <p>Past the widest point, the pressure rises towards the back of the ball, so the air has to push against it. The air right next to the ball has been slowed down by rubbing against it, so it soon comes to a stop and lets go. At this speed, the seams begin to stir up that thin layer, which mixes in faster air from further out. The faster air gets further round the ball before the pressure stops it{@render ref([4])}.</p>
        {@render pic('the Telstar in the wind tunnel at 45 km/h, with a narrower wake')}
      </div></section>
      <section class="step"><div>
        <p>At 60 km/h, the air stays on the ball until well past its widest point. The wide wake has become a narrow one.</p>
        <p>The low pressure now covers a smaller part of the ball's back. On the rest, the air presses harder and balances more of the push from the front, so there is less drag than with a wide wake. Normally, doubling the wind speed would make the drag about four times as strong. Here the wind is twice as fast as at the start, yet the drag is about the same{@render ref([11])}.</p>
        <p>A perfectly smooth ball has no seams to stir up the air, so its wake would stay wide up to a much higher speed. Until then, it would have more drag than a rough one.</p>
        {@render pic('the Telstar in the wind tunnel at 60 km/h, with a narrow wake')}
      </div></section>

      <section class="step"><div>
        <h2>2006</h2>
        <p>In Germany, the familiar pattern was gone. The Teamgeist had 14 panels, bonded instead of stitched. In total, its seams were about 60 centimetres shorter than the Telstar's{@render ref([10])}, resulting in a rounder ball.</p>
        {@render pic('the Teamgeist, a white ball with curved black shapes')}
      </div></section>

      <section class="step"><div>
        <p>The complaints began here too. Portugal's Ricardo said the ball was very light and hard to deal with at speed, and Kasey Keller of the United States said it was no friend of goalkeepers{@render ref([12])}.</p>
        <p>While Adidas replied that goalkeepers never liked a new ball{@render ref([13])}, sports scientists warned that having fewer seams could make its flight harder to predict{@render ref([14])}.</p>
        {@render pic('the Teamgeist from another side')}
      </div></section>

      <section class="step"><div>
        <h2>Back to 2010</h2>
        <p>The Jabulani went further. It had two metres of seams, half as much as the Telstar, and they were only half a millimetre deep{@render ref([15])}.</p>
        <p>Adidas added fine grooves to make up for it{@render ref([4])}. You can see them on the white panels, running round the coloured triangles. The question is whether they stir up the air as well as the old seams do.</p>
        {@render pic('a close-up of a seam on the Jabulani')}
      </div></section>

      <section class="step"><div>
        <p>They don't. Raise the wind to 50 km/h, and nothing happens. At this speed, the Telstar's wake is already much narrower. The Jabulani's is still wide, and the drag is twice as high{@render ref([11, 15])}.</p>
        <p>That alone would only make the ball slow down sooner. The trouble starts when it goes faster.</p>
        {@render pic('the Jabulani in the wind tunnel at 50 km/h, with a wide wake')}
      </div></section>

      <section class="step"><div>
        <p>Above 50 km/h, the Jabulani's wake begins to narrow too, but not evenly. At these speeds, the air is mainly stirred up where it passes over a seam. If there is a seam on one side of the ball and a smooth panel on the other, the air holds on longer on the side with the seam, and that pushes the ball sideways.</p>
        <p>If the ball spins, these pushes even out or bend it in one steady curve. If it hardly spins, the lopsided side keeps changing as different seams turn into the wind, and the ball wobbles{@render ref([4, 16])}. Neither the player nor the goalkeeper can know which way it will go.</p>
        {@render pic('the Jabulani in the wind tunnel at 65 km/h, its wake beginning to narrow')}
      </div></section>
      <section class="step"><div>
        <p>At 85 km/h, we have reached the speed of a hard free kick. The Telstar's wake is fully narrow well below this speed. The Jabulani's is much narrower than at the start, but it is still changing{@render ref([11, 15])}.</p>
        {@render pic('the Jabulani in the wind tunnel at 85 km/h, with a much narrower wake')}
      </div></section>

      <section class="step"><div>
        <p>Here are both balls at every speed. The drag coefficient says how much a ball is held back for the speed it has. The thick part of each line shows the speeds at which the wake goes from wide to narrow. That is the range of speeds where the ball can wobble.</p>
        <p>The Jabulani wobbles most at about 80 km/h, which is a common speed for a free kick. For a traditional ball, it is about 50 km/h{@render ref([16])}.</p>
        <p class="tz-sr">Chart: the drag coefficient of both balls at speeds from 25 to 125 km/h. The Telstar's wake is narrowest at about {lowest('telstar')} km/h, the Jabulani's at about {lowest('jabulani')} km/h.</p>
      </div></section>

      <section class="step"><div>
        <p>During the tournament, FIFA admitted there was a problem, with secretary general Jérôme Valcke responding to the complaints by saying “We're not deaf”{@render ref([17])}.</p>
        <p>Some players, however, adapted to the ball better than others. Uruguay's Diego Forlán, for example, had asked Adidas for a Jabulani three months early and stayed behind after training to practise. The extra work paid off, as he scored five goals and was named the best player of the tournament{@render ref([18])}.</p>
        {@render pic('the Jabulani')}
      </div></section>

      <section class="step"><div>
        <h2>2014</h2>
        <p>For the next World Cup, the roughness came back. While the Brazuca had even fewer panels, namely six, they wound around each other, resulting in 3.3 metres of seams, which were also nearly three times as deep as those on the Jabulani{@render ref([15])}.</p>
        <p>Adidas admitted that the ridges on the Jabulani hadn't worked. This time, the shape of the seams was meant to keep the ball stable{@render ref([19])}.</p>
        {@render pic('a close-up of a seam on the Brazuca')}
      </div></section>

      <section class="step"><div>
        <p>Back to a gentle wind. At 30 km/h, the Brazuca looks much like the balls before it: the air lets go early, and the wake is wide.</p>
        {@render pic('the Brazuca in the wind tunnel at 30 km/h, with a wide wake')}
      </div></section>
      <section class="step"><div>
        <p>But it doesn't take much more. By about 55 km/h, the wake is narrow, well below the speed of a free kick{@render ref([15])}. A hard shot is usually faster than that, so the ball is past the worst of its wobble.</p>
        <p>Clearly, the number of panels isn't the problem. What matters is how rough the ball is as a whole, how long and deep its seams are, and what lies between them.</p>
        {@render pic('the Brazuca in the wind tunnel at 55 km/h, with a narrow wake')}
      </div></section>

      <section class="step"><div>
        <h2>2026</h2>
        <p>The Trionda had just four panels, but wide, deep seams and extra grooves{@render ref([15])}, meant to keep the ball stable in flight{@render ref([20])}.</p>
        <p>We slow the wind down once more. At 30 km/h, the wake is wide.</p>
        {@render pic('the Trionda in the wind tunnel at 30 km/h, with a wide wake')}
      </div></section>
      <section class="step"><div>
        <p>At 43 km/h, it is already narrow. None of the other balls gets there at such a low speed{@render ref([15])}.</p>
        {@render pic('the Trionda in the wind tunnel at 43 km/h, with a narrow wake')}
      </div></section>
      <section class="step"><div>
        <p>There is a price for being rough. At 100 km/h, the wake of every ball is narrow, and now the smoothest one slips through the air most easily. The drag on the Trionda is clearly higher than on the Jabulani, so long kicks may fall a few metres short{@render ref([15])}.</p>
        {@render pic('the Trionda in the wind tunnel at 100 km/h, with a narrow wake')}
      </div></section>
      <section class="step"><div>
        <p>Up to 2010, each of these balls had to fly faster than the one before to get a narrow wake. With the Jabulani, even a hard free kick wasn't always fast enough. The Brazuca and the Trionda, with their rougher surfaces, get there at much lower speeds{@render ref([11, 15])}.</p>
        <p>They can still wobble, but mostly in gentle passes rather than hard shots.</p>
        <ul class="tz-sr">{#each measured as b}<li>{balls[b].name}, {balls[b].year}: about {lowest(b)} km/h</li>{/each}</ul>
      </div></section>
      <section class="step"><div>
        <p>The 1930 ball was rough because that was the best anyone could make. Today, Adidas could make a much smoother ball, but after the Jabulani, it adds the roughness deliberately.</p>
        <p>Goalkeepers will probably still complain about the next one.</p>
        {@render pic('all six balls side by side, from 1930 to 2026')}
      </div></section>
    </div>
  </div>

  <footer>
    <p class="try">Try for yourself how the different footballs behave in the wind tunnel using <a href={at('/tools/sports/football-wind-tunnel/')}>the tool here</a>.</p>
    <p class="sources-title">Sources</p>
    <ol class="sources">
      <li id="src-1"><a href="https://www.wsc.co.uk/stories/hell-for-leather-mystery-surrounds-the-first-ever-world-cup-final-ball/">Hell for leather: mystery surrounds the first ever World Cup final ball</a>, Paul Brown, When Saturday Comes.</li>
      <li id="src-2"><a href="https://www.askasoccerreferee.com/the-five-pound-ball/">The five-pound ball</a>, Ask a Soccer Referee, 2010.</li>
      <li id="src-3"><a href="https://galerie.dpma.de/fussballundtechnik/en/technik/historiedesfussballs/neuzeit.html">Football and Technology: Developments in the early modern era</a>, German Patent and Trade Mark Office.</li>
      <li id="src-4"><a href="https://www.npr.org/sections/showmeyourcleats/2010/07/09/128411155/what-science-says-about-smooth-balls">What Physics Says About Smooth Balls</a>, NPR, 2010.</li>
      <li id="src-5"><a href="https://www.foxsports.com/stories/soccer/players-not-happy-with-supermarket-wc-ball">Players not happy with ‘supermarket’ WC ball</a>, Fox Sports, 2010.</li>
      <li id="src-6"><a href="https://www.foxsports.com/stories/soccer/buffon-joins-criticism-of-world-cup-ball">Buffon joins criticism of World Cup ball</a>, Fox Sports, 2010.</li>
      <li id="src-7"><a href="https://www.foxnews.com/sports/spain-keeper-complains-about-beachball.print">Spain keeper complains about ‘beachball’</a>, Reuters on Fox News, 2010.</li>
      <li id="src-8"><a href="https://www.foxsports.com/stories/soccer/world-cup-ball-makers-say-bumps-keep-it-accurate">World Cup ball makers say bumps keep it accurate</a>, Fox Sports, 2010.</li>
      <li id="src-9"><a href="https://www.core77.com/posts/16735/soccer-balls-design-influenced-by-manufacturing-techniques-television-sets-fifa-politics-and-the-quest-for-roundness-16735">Soccer ball's design influenced by manufacturing techniques, television sets, FIFA politics, and the quest for roundness</a>, Core77, 2010.</li>
      <li id="src-10"><a href="https://en.wikipedia.org/wiki/Adidas_Teamgeist">Adidas Teamgeist</a>, Wikipedia.</li>
      <li id="src-11"><a href="https://doi.org/10.1038/srep05068">Effect of panel shape of soccer ball on its flight characteristics</a>, Hong and Asai, Scientific Reports, 2014.</li>
      <li id="src-12"><a href="https://www.dawn.com/news/197948/ball-technology-puts-goalies-in-firing-line">Ball technology puts goalies in firing line</a>, Reuters in Dawn, 2006.</li>
      <li id="src-13"><a href="https://www.spokesman.com/stories/2006/may/31/no-ball-for-goalies/">No ball for goalies</a>, Associated Press in The Spokesman-Review, 2006.</li>
      <li id="src-14"><a href="https://www.livescience.com/10535-goalies-hate-world-cup-soccer-ball.html">Why Goalies Hate the New World Cup Soccer Ball</a>, Live Science, 2006.</li>
      <li id="src-15"><a href="https://doi.org/10.3390/app16062808">Trionda: Enhanced Surface Roughness Relative to Previous FIFA World Cup Match Balls</a>, Goff, Hong, Leung and Asai, Applied Sciences, 2026.</li>
      <li id="src-16"><a href="https://www.nasa.gov/centers-and-facilities/ames/nasa-turns-world-cup-into-lesson-in-aerodynamics/">NASA Turns World Cup into Lesson in Aerodynamics</a>, NASA, 2014.</li>
      <li id="src-17"><a href="https://www.foxnews.com/world/fifa-acknowledges-problems-with-ball.print">FIFA acknowledges problems with ball</a>, Associated Press on Fox News, 2010.</li>
      <li id="src-18"><a href="https://www.goal.com/en/news/diego-forlan-jabulani-match-ball-south-africa-2010/blt4f7cb6bed1d69a24">The story of Diego Forlan and the Jabulani match ball at South Africa 2010</a>, James Westwood, Goal, 2022.</li>
      <li id="src-19"><a href="https://www.si.com/edge/2014/05/06/adidas-brazuca-new-world-cup-soccer-ball">Be the Ball: The Brazuca is Adidas' High-tech New World Cup Soccer Ball</a>, Tim Newcomb, Sports Illustrated, 2014.</li>
      <li id="src-20"><a href="https://www.flashscore.co.uk/news/football-world-championship-something-s-up-is-the-2026-world-cup-ball-causing-problems-for-goalkeepers/IqNDinoA/">Is the 2026 World Cup ball causing problems for goalkeepers?</a>, Anthony Paphitis, Flashscore, 2026.</li>
    </ol>
  </footer>
</article>
</main>

<style>
  .story{position:relative;--stage:calc(100svh - var(--tz-header-h))}
  .stage{position:sticky;top:var(--tz-header-h);height:var(--stage);overflow:hidden;
   background:radial-gradient(ellipse 60% 80% at 65% 45%,light-dark(#ffffff,#1d2024),light-dark(#e9eaea,#0c0d0e))}
  .scene,canvas{position:absolute;inset:0;width:100%;height:100%}
  canvas{display:block;opacity:0;transition:opacity .5s}
  .still{position:absolute;max-width:none;background:var(--light) center/100% 100%}
  :global([data-theme=dark]) .still{background-image:var(--dark)}
  .still.done{opacity:0;transition:opacity .1s .5s} /* once the 3D ball covers it */
  canvas.ready{opacity:1}
  .failed{position:absolute;right:var(--tz-pad);bottom:24px;margin:0;max-width:min(40ch,100% - 2*var(--tz-pad));color:var(--tz-ink2)}
  .tag{position:absolute;right:var(--tz-pad);top:20px;margin:0;padding:8px 14px;border-radius:10px;background:color-mix(in srgb,var(--tz-bg) 88%,transparent);text-align:right;font-size:16px;line-height:1.3;color:var(--tz-ink2);font-variant-numeric:tabular-nums}
  .tag b{font:700 26px/1.1 var(--tz-head);color:var(--tz-ink)}
  .tag span{display:block}
  .drag{display:flex;justify-content:flex-end;align-items:center;gap:8px;width:150px;font-style:normal}
  .drag i{height:8px;border-radius:4px;background:var(--tz-ink);margin-right:auto}
  .names span{position:absolute;transform:translateX(-50%);white-space:nowrap;font-size:15px;color:var(--tz-ink2)}
  .names b{color:var(--tz-ink);font-weight:600}

  .steps{position:relative;margin-top:calc(-1*var(--stage));padding-left:max(var(--tz-pad),calc(50vw - var(--tz-max)/2));pointer-events:none}
  .step{min-height:125svh;display:flex;align-items:center}
  .step.first{min-height:var(--stage)}
  .step:last-child{min-height:var(--stage);margin-top:20svh}
  .step>div{pointer-events:auto;width:min(410px,35vw);box-sizing:border-box;padding:22px 26px;border-radius:14px;background:color-mix(in srgb,var(--tz-bg) 92%,transparent)}
  .step.first>div{width:min(500px,40vw);background:none;padding-left:0}
  h1{font:700 clamp(40px,5.6vw,64px)/1.02 var(--tz-head);margin:0 0 18px;text-wrap:balance}
  h2{font:700 clamp(34px,4vw,48px)/1 var(--tz-head);margin:0 0 12px}
  .step p{font:400 20px/1.55 var(--tz-serif);margin:0;text-wrap:pretty}
  .step p+p{margin-top:.8em}
  .step .lede{font-size:clamp(19px,2vw,22px);line-height:1.5;color:var(--tz-ink2)}
  .ref{font:600 .62em/0 var(--tz-font);margin:0 1px} /* as in the other stories */
  .ref a{color:var(--tz-accent-text);text-decoration:none}
  @media(pointer:coarse){.ref a{padding:12px 4px;margin:0 -3px}}
  .tz-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}

  .chart{position:absolute;left:max(46vw,calc(50vw - var(--tz-max)/2 + 460px));right:var(--tz-pad);top:14%;bottom:14%;pointer-events:none}
  svg{display:block;overflow:visible}
  svg text{font:15px var(--tz-font);fill:var(--tz-ink2)}
  svg text.on{fill:var(--tz-ink)}
  svg .name{font-weight:600}
  svg .year{fill:var(--tz-ink2)}
  svg .value{font:700 20px/1 var(--tz-head)}
  svg .value.tight{font-size:17px}
  svg .kick{fill:var(--tz-ink)}
  .band{fill:light-dark(#d9dadb,#2b2d30)}
  .axis,.row{stroke:light-dark(#b9babc,#4a4b4f)}
  .row{stroke-width:2}
  path{fill:none;stroke:light-dark(#8a8b8e,#85868a);stroke-width:2.5;stroke-linejoin:round}
  .hot path{stroke:var(--tz-accent)}
  path.busy{stroke-width:8;stroke-linecap:round}
  svg .hot text,svg text.hot{fill:var(--tz-accent-text)}
  circle{fill:light-dark(#77787b,#9b9ca0)}
  line.row.hot{stroke:var(--tz-accent)}
  svg .hot .year{fill:inherit}
  circle.hot,.hot circle{fill:var(--tz-accent)}

  footer{max-width:var(--tz-measure);margin:72px auto 0;padding:0 var(--tz-pad);font-size:14px;line-height:1.5;color:var(--tz-ink2)}
  footer p{margin:0 0 .8em}
  footer .try{font:400 20px/1.55 var(--tz-serif);color:var(--tz-ink)}
  .try a:hover{color:var(--tz-accent-text)}
  .sources-title{font-weight:600;color:var(--tz-ink);margin:28px 0 8px}
  .sources{margin:0;padding-left:1.6em}
  .sources li{margin:0 0 5px}
  .sources a{color:inherit}

  /* phones and tablets held upright: the scene stays on top and the text passes below it */
  @media(max-width:799px) and (min-height:501px),(max-width:1100px) and (min-height:501px) and (orientation:portrait){
    .story{--stage:46svh}
    .stage{z-index:2;border-bottom:1px solid var(--tz-line)}
    .steps{margin-top:0;padding:0 var(--tz-pad)}
    .step,.step:last-child{min-height:78svh;margin:0}
    .step.first{min-height:calc(54svh - var(--tz-header-h))}
    .step>div,.step.first>div{width:auto;max-width:var(--tz-measure);margin:0 auto;padding:16px 0;background:none}
    .step p{font-size:19px}
    h1{font-size:clamp(34px,10vw,48px);margin-bottom:12px}
    .step .lede{font-size:18px}
    .tag{top:10px;padding:5px 10px;font-size:14px}
    .tag b{font-size:21px}
    .chart{inset:16px var(--tz-pad) 6px}
    .names span{font-size:13px}
    svg text{font-size:13px}
  }
  /* phones held sideways: smaller text, and the charts start where the text ends */
  @media(max-height:500px){
    .step p{font-size:16px;line-height:1.4}
    .step>div{padding:12px 16px;width:min(410px,44vw)}
    h2{font-size:28px}
    .chart{left:calc(max(var(--tz-pad),50vw - var(--tz-max)/2) + min(410px,44vw) + 14px);top:4%;bottom:4%}
    svg text{font-size:13px}
  }
</style>
