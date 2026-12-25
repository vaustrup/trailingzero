<!--
  Five World Cup balls in a wind tunnel: choose a ball and a wind speed. The scene is the one from the story
  /stories/world-cup-balls/ (src/lib/ball/tunnel.ts). ?ball=trionda&speed=43 opens it with that ball and speed;
  the share button makes such links.
-->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { onMount, tick } from 'svelte';
  import Share from '#lib/site/Share.svelte';
  import { ballIds, balls, dragCoefficient, dragForce, lowestAt, maxSpeed, minSpeed, narrowing, type BallId } from '#lib/ball/drag.ts';
  import type { Tunnel, View } from '#lib/ball/tunnel.ts';
  import { meta } from './meta.ts';

  // only balls with measurements: the 1930 Tiento has none, so it appears in the story but not here
  const measured = ballIds.filter((id) => balls[id].cd);
  const views: [View, string][] = [['side', 'From the side'], ['angled', 'At an angle']];
  const kmh = (v: number) => v * 3.6;
  const slowest = Math.ceil(kmh(minSpeed)), fastest = Math.floor(kmh(maxSpeed));

  let ball = $state<BallId>('jabulani');
  let speedKmh = $state(50);
  let view = $state<View>('side');
  let playing = $state(true);
  let failed = $state(false), ready = $state(false);
  let start = $state(0); // goes up when the 3D has to start again, which needs a new canvas
  let canvas = $state<HTMLCanvasElement>()!;
  let tunnel: Tunnel | undefined;

  const b = $derived(balls[ball]);
  const speed = $derived(speedKmh / 3.6);
  const range = $derived(narrowing(ball));
  const wake = $derived(speed < range[0] ? 'wide' : speed < range[1] ? 'narrowing' : 'narrow');
  const note = $derived({
    wide: "The air lets go of the ball near its widest point and leaves a wide wake.",
    narrowing: 'The wake is going from wide to narrow. At these speeds, a ball that hardly spins can wobble.',
    narrow: 'The air stays on the ball until well past its widest point, and the wake is narrow.'
  }[wake]);

  onMount(() => {
    const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
    const dark = () => root.dataset.theme === 'dark';
    const asked = new URLSearchParams(location.search), id = measured.find((m) => m === asked.get('ball')), v = Number(asked.get('speed'));
    if (id) ball = id;
    if (v) speedKmh = Math.max(slowest, Math.min(fastest, Math.round(v)));
    let gone = false, losses = 0, awake = () => {};
    if (still.matches) playing = false;
    const calm = () => { if (still.matches) setPlaying(false); };
    still.addEventListener('change', calm);
    const theme = new MutationObserver(() => tunnel?.set({ dark: dark() }));
    theme.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    async function begin() {
      try {
        const { createTunnel } = await import('#lib/ball/tunnel.ts');
        if (gone) return;
        const mine = tunnel = createTunnel(canvas, { ball, speed, dark: dark(), playing }), since = performance.now();
        mine.set({ view });
        canvas.addEventListener('webglcontextlost', () => { if (tunnel === mine) again(performance.now() - since); }, { once: true });
        mine.started.then(() => { if (tunnel === mine) ready = true; });
      } catch (e) { console.error(e); failed = true; }
    }
    /** The browser has dropped the 3D, as phones do to save memory: start it again once the page is on screen (as in the story). */
    async function again(lasted: number) {
      tunnel?.destroy(); tunnel = undefined; ready = false;
      losses = lasted < 10000 ? losses + 1 : 1;
      if (losses > 3) { failed = true; return; }
      start++; await tick();
      if (document.hidden) await new Promise<void>((done) => {
        awake = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', awake); done(); } };
        document.addEventListener('visibilitychange', awake);
      });
      if (!gone) begin();
    }
    begin();
    return () => { gone = true; still.removeEventListener('change', calm); document.removeEventListener('visibilitychange', awake); theme.disconnect(); tunnel?.destroy(); };
  });

  function setPlaying(p: boolean) { playing = p; tunnel?.set({ playing: p }); }
  function setBall(id: BallId) { ball = id; tunnel?.set({ ball: id }); }
  function setView(v: View) { view = v; tunnel?.set({ view: v }); }
  // (read before the ?. so the effect follows it even while the scene is still loading)
  $effect(() => { const v = speed; tunnel?.set({ speed: v }); });

  // ---- the chart, drawn like the ones in the story
  let W = $state(560);
  const H = 300, L = 58, R = 12, T = 30, B = 54;
  const x = (k: number) => L + ((k - 25) / (126 - 25)) * (W - L - R);
  const y = (cd: number) => H - B - (cd / 0.65) * (H - B - T);
  // Pointing at a line (or tapping it) shows its ball's name, and a click chooses that ball: the line nearest to the pointer, if one is close enough.
  let pointed = $state<{ id: BallId; x: number; y: number } | null>(null);
  function point(e: PointerEvent & { currentTarget: SVGSVGElement }) {
    const box = e.currentTarget.getBoundingClientRect(), px = e.clientX - box.left, py = e.clientY - box.top;
    let best = e.pointerType === 'mouse' ? 16 : 28, found: typeof pointed = null;
    for (const id of measured) for (let i = 0; i < 160; i++) {
      const v = minSpeed + ((maxSpeed - minSpeed) * i) / 159, cx = x(kmh(v)), cy = y(dragCoefficient(id, v)), d = Math.hypot(cx - px, cy - py);
      if (d < best) { best = d; found = { id, x: cx, y: cy }; }
    }
    pointed = found;
  }
  const curve = (id: BallId, from = minSpeed, to = maxSpeed) => Array.from({ length: 160 }, (_, i) => from + ((to - from) * i) / 159)
    .map((v, i) => `${i ? 'L' : 'M'}${x(kmh(v)).toFixed(1)} ${y(dragCoefficient(id, v)).toFixed(1)}`).join('');
</script>

<svelte:head>
  <title>{meta.title} · trailingzero</title>
  <meta name="description" content={meta.summary}>
  <meta property="og:type" content="website">
  <meta property="og:title" content={meta.title}>
  <meta property="og:description" content={meta.summary}>
</svelte:head>

<header class="tz-wrap tz-tool-head">
  <p class="tz-crumbs"><a href={at('/tools/')}>Tools</a> › <a href={at('/tools/sports/')}>Sports &amp; Entertainment</a></p>
  <h1>{meta.title}</h1>
</header>
<main>
  <div class="stage">
    <div role="img" aria-label="The {b.name} in a wind tunnel at {speedKmh} km/h. {note}">{#key start}<canvas bind:this={canvas} class:ready></canvas>{/key}</div>
    {#if failed}<p class="failed">This browser can't show the 3D scene, but the chart below still works.</p>{/if}
    <div class="views">
      <div role="group" aria-label="View">
        {#each views as [v, label]}<button aria-pressed={view === v} onclick={() => setView(v)}>{label}</button>{/each}
      </div>
      <button onclick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>
    </div>
  </div>

  <div class="tz-wrap panel">
    <div>
      <div class="balls" role="group" aria-label="Ball">
        {#each measured as id}<button aria-pressed={ball === id} onclick={() => setBall(id)}><small>{balls[id].year}</small> {balls[id].name}</button>{/each}
      </div>
      <label for="speed">Wind speed <output for="speed">{speedKmh} km/h</output></label>
      <input id="speed" type="range" min={slowest} max={fastest} step="1" bind:value={speedKmh} aria-valuetext="{speedKmh} km/h, {wake === 'narrowing' ? 'wake narrowing' : `${wake} wake`}">
      <p class="note">{note}</p>
      <dl>
        <div><dt>Drag</dt><dd>{dragForce(ball, speed).toFixed(1)} newtons</dd></div>
        <div><dt>Panels</dt><dd>{b.panels}</dd></div>
        <div><dt>Seams</dt><dd>{b.seamLength?.toFixed(1)} m long, {b.seamsMeasured ? '' : 'roughly '}{b.seamDepth} mm deep</dd></div>
      </dl>
      <div class="share"><Share title={meta.title} class="share-button" icon heading="Link to this ball and wind speed" url={() => `${location.origin}${location.pathname}?ball=${ball}&speed=${speedKmh}`} /></div>
    </div>
    <figure>
      <div bind:clientWidth={W}>
        <!-- the buttons above do the same for the keyboard -->
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
        <svg class:pick={pointed && pointed.id !== ball} width={W} height={H} role="img" onclick={() => { if (pointed) setBall(pointed.id); }} onpointermove={point} onpointerdown={point} onpointerleave={(e) => { if (e.pointerType === 'mouse') pointed = null; }} aria-label="Chart: drag coefficient of five balls at wind speeds from 25 to 125 km/h. The {b.name}'s wake goes from wide to narrow between about {Math.round(kmh(range[0]))} and {Math.round(kmh(lowestAt(ball)))} km/h. At {speedKmh} km/h, its drag coefficient is {dragCoefficient(ball, speed).toFixed(2)}.">
          <rect class="band" x={x(80)} width={x(89) - x(80)} y={T} height={H - T - B} />
          <text class="on" x={x(84.5)} y={T - 11} text-anchor="middle">Typical World Cup kicks</text>
          {#each [0, 0.2, 0.4, 0.6] as c}<text x={L - 10} y={y(c) + 5} text-anchor="end">{c}</text>{/each}
          {#each [40, 60, 80, 100, 120] as k}<text x={x(k)} y={H - B + 21} text-anchor="middle">{k}</text>{/each}
          <text class="on" transform="translate(14 {(T + H - B) / 2}) rotate(-90)" text-anchor="middle">Drag coefficient</text>
          <text class="on" x={(L + W - R) / 2} y={H - 6} text-anchor="middle">Speed (km/h)</text>
          <line class="axis" x1={L} x2={W - R} y1={H - B} y2={H - B} />
          {#each measured.filter((id) => id !== ball) as id (id)}<path d={curve(id)} />{/each}
          <path class="hot" d={curve(ball)} />
          <path class="hot busy" d={curve(ball, ...range)} />
          <line class="now" x1={x(speedKmh)} x2={x(speedKmh)} y1={T} y2={H - B} />
          <circle cx={x(speedKmh)} cy={y(dragCoefficient(ball, speed))} r="7" />
          {#if pointed}
            {#if pointed.id !== ball}<path class="pointed" d={curve(pointed.id)} />{/if}
            <text class="name" class:hot={pointed.id === ball} x={Math.min(Math.max(pointed.x, L + 34), W - 38)} y={pointed.y - 14} text-anchor="middle">{balls[pointed.id].name}</text>
          {/if}
        </svg>
      </div>
      <figcaption><b>{b.name}</b> in orange, the other four balls in grey. The thick part shows the speeds at which its wake goes from wide to narrow.</figcaption>
    </figure>
  </div>

  <section class="tz-wrap about">
    <p class="sources-title">Sources</p>
    <ul>
      <li><a href="https://doi.org/10.1038/srep05068">Effect of panel shape of soccer ball on its flight characteristics</a>, Hong and Asai, Scientific Reports, 2014 (Telstar, Teamgeist).</li>
      <li><a href="https://doi.org/10.3390/app16062808">Trionda: Enhanced Surface Roughness Relative to Previous FIFA World Cup Match Balls</a>, Goff, Hong, Leung and Asai, Applied Sciences, 2026 (Jabulani, Brazuca, Trionda).</li>
    </ul>
  </section>
</main>

<style>
  .stage{position:relative;height:clamp(320px,calc(100svh - var(--tz-header-h) - 440px),760px);margin-top:14px;overflow:hidden;
   background:radial-gradient(ellipse 70% 90% at 42% 45%,light-dark(#ffffff,#1d2024),light-dark(#e9eaea,#0c0d0e))}
  canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab;opacity:0;transition:opacity .5s}
  canvas.ready{opacity:1}
  canvas:active{cursor:grabbing}
  .failed{position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:24px;margin:0}
  .views{position:absolute;left:0;right:0;bottom:14px;box-sizing:border-box;max-width:var(--tz-max);margin:0 auto;padding:0 var(--tz-pad);display:flex;justify-content:space-between;gap:8px;pointer-events:none}
  .views>*{pointer-events:auto}
  .views>div,.balls{display:flex;flex-wrap:wrap;gap:8px}
  button,.share :global(.share-button){font:500 15px/1 var(--tz-font);min-height:36px;padding:0 14px;border:1px solid var(--tz-line);border-radius:8px;background:var(--tz-bg);color:var(--tz-ink2);cursor:pointer}
  button[aria-pressed=true]{color:var(--tz-ink);border-color:var(--tz-ink);font-weight:600}
  button:hover,.share :global(.share-button:hover){color:var(--tz-accent-text);border-color:var(--tz-accent-text)}
  .balls small{font-size:13px;font-weight:400;color:var(--tz-ink2);margin-right:2px}
  .panel{padding-top:20px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:24px clamp(28px,5vw,72px)}
  label{display:flex;justify-content:space-between;align-items:baseline;margin-top:18px;font-weight:500}
  output{font:700 26px/1 var(--tz-head)}
  input{width:100%;margin:8px 0 0;accent-color:light-dark(#111113,#eeeeef);height:28px}
  .note{margin:6px 0 0;min-height:3.1em;max-width:52ch}
  dl{margin:10px 0 0;display:grid;gap:4px}
  dl div{display:flex;gap:12px}
  dt{width:4.2em;color:var(--tz-ink2)}
  dd{margin:0}
  .share{margin-top:18px}
  .share :global(.share-button){display:inline-flex;align-items:center;gap:7px}
  .share :global(.share-button svg){width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}

  figure{margin:0;min-width:0}
  svg{display:block;overflow:visible}
  svg.pick{cursor:pointer}
  svg text{font:14px var(--tz-font);fill:var(--tz-ink2)}
  svg text.on{fill:var(--tz-ink)}
  svg text.name{fill:var(--tz-ink);font-weight:600;stroke:var(--tz-bg);stroke-width:5;stroke-linejoin:round;paint-order:stroke;pointer-events:none}
  svg text.name.hot{fill:var(--tz-accent-text)}
  .band{fill:light-dark(#d9dadb,#2b2d30)}
  .axis{stroke:light-dark(#b9babc,#4a4b4f)}
  path{fill:none;stroke:light-dark(#a9aaac,#606166);stroke-width:2;stroke-linejoin:round}
  path.hot{stroke:var(--tz-accent);stroke-width:2.5}
  path.pointed{stroke:var(--tz-ink);stroke-width:2.5}
  path.busy{stroke-width:8;stroke-linecap:round}
  .now{stroke:var(--tz-ink2);stroke-dasharray:2 3}
  circle{fill:var(--tz-ink);stroke:var(--tz-bg);stroke-width:2}
  figcaption{margin-top:10px;font-size:14px;line-height:1.5;color:var(--tz-ink2)}
  figcaption b{color:var(--tz-accent-text);font-weight:600}

  .about{margin-top:40px}
  .about p{max-width:var(--tz-measure);margin:0 0 .8em}
  .about .sources-title{margin:24px 0 6px;font-weight:600;font-size:15px}
  .about ul{max-width:var(--tz-measure);margin:0;padding-left:1.2em;font-size:14px;line-height:1.5;color:var(--tz-ink2)}
  .about li{margin:0 0 5px}

  @media(max-width:760px){.panel{grid-template-columns:minmax(0,1fr);padding-top:16px}.stage{height:40svh;min-height:260px}}
  @media(max-height:500px){.stage{height:calc(100svh - var(--tz-header-h));min-height:220px}}
  @media(pointer:coarse){button,.share :global(.share-button){min-height:44px}input{height:44px}}
</style>
