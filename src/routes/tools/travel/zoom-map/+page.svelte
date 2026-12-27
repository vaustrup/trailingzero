<!--
  Place by place: a flight over a flat map, from place to place, to play, view as a scroll story or save as a video or GIF. The map is the
  one of the scroll stories (src/lib/zoom-map/); the flight, the export and the saved map are in journey.ts there.
-->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { onMount, tick } from 'svelte';
  import { closest, cuts, data, example, exportJourney, flightOf, isDraft, journeyMap, loadDraft, longest, longestIntro, mostPlaces, placeOfView, rough, saveDraft, shortNote, sizeOf, small, viewAt, viewOfPlace, widest, worldView, type Format, type Journey, type Pace, type Shape, type View } from '#lib/zoom-map/journey.ts';
  import { fly, glide } from '#lib/zoom-map/camera.js';
  import { kmWide, lonLat } from '#lib/zoom-map/map.js';
  import { mp4Mode } from '#lib/video/encode.js';
  import { meta } from './meta.ts';

  const palette = [['#e8561f', 'Orange'], ['#ffd02e', 'Yellow'], ['#2aa87a', 'Green'], ['#3f8fe0', 'Blue'], ['#8e6bd8', 'Purple'], ['#ff4f8b', 'Pink']];
  let j = $state<Journey>(structuredClone(example));
  let colour = $state(palette[0][0]);
  let countries = $state<{ code: string; name: string }[]>([]);
  let chosen = $state(''), painted = $state('');
  let playing = $state(false), failed = $state(false), said = $state('');
  let close = $state(false); // so close that the borders are only rough
  let current = $state(-1); // the place in view, if it is one from the list
  let stage: HTMLElement, canvas: HTMLCanvasElement;
  let map: ReturnType<typeof journeyMap> | undefined, view: View = { x: 0.5, y: 0.42, w: 1 }, size = { w: 0, h: 0 };
  let frame = 0;

  const nameOf = (code: string) => countries.find((c) => c.code === code)?.name ?? code;
  const draw = () => { map?.draw(view); close = view.w / kmWide(1, lonLat(view.x, view.y)[1]) < rough; };
  function stop() { cancelAnimationFrame(frame); frame = 0; playing = false; }
  /** Runs `step` with the seconds since the start, until it returns false. */
  function animate(step: (t: number) => boolean) {
    cancelAnimationFrame(frame); let start = 0;
    const next = (now: number) => { start ||= now; if (step((now - start) / 1000)) frame = requestAnimationFrame(next); else { frame = 0; playing = false; } };
    frame = requestAnimationFrame(next);
  }
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function flyTo(to: View, index = -1) {
    stop(); current = index; const from = { ...view }; if (index >= 0) loadDetail();
    if (still()) { view = to; draw(); return; }
    animate((t) => { view = t >= 1.2 ? to : fly(from, to, glide(t / 1.2)); draw(); return t < 1.2; });
  }
  const goTo = (i: number) => flyTo(viewOfPlace(j.places[i]), i);
  const showWorld = () => flyTo(worldView(size.w, size.h));
  function play() {
    if (playing) { stop(); return; }
    stop(); current = -1; playing = true; loadDetail();
    const whole = flightOf(j, size.w, size.h), flight = still() ? cuts(whole) : whole;
    animate((t) => { view = viewAt(flight, t); draw(); return t < flight.seconds; });
  }

  // ---- moving the map by hand
  function hold(v: View): View { // within the world, and no closer or wider than the borders allow
    const lat = lonLat(v.x, v.y)[1], w = Math.min(worldView(size.w, size.h).w * 1.05, kmWide(widest, 0) * 2, Math.max(kmWide(closest, lat), v.w));
    return { x: Math.min(1, Math.max(0, v.x)), y: Math.min(0.85, Math.max(0.06, v.y)), w };
  }
  const scale = () => Math.min(size.w, size.h) / view.w; // pixels per width of the world
  function zoom(by: number, px = size.w / 2, py = size.h / 2) {
    stop(); current = -1; loadDetail();
    const x = view.x + (px - size.w / 2) / scale(), y = view.y + (py - size.h / 2) / scale(), w = hold({ ...view, w: view.w * by }).w, k = w / view.w;
    view = hold({ x: x + (view.x - x) * k, y: y + (view.y - y) * k, w }); draw();
  }
  function pan(dx: number, dy: number) { stop(); current = -1; view = hold({ ...view, x: view.x - dx / scale(), y: view.y - dy / scale() }); draw(); }
  // The page scrolls past the map: the wheel zooms with Ctrl or Cmd, or after a click until the pointer leaves the map,
  // and on touch screens it takes two fingers. A line on the map says so when someone tries it otherwise.
  let clicked = false, tip = $state(''), tipTimer = 0;
  function hint(text: string) { tip = text; clearTimeout(tipTimer); tipTimer = window.setTimeout(() => (tip = ''), 1800); }
  const twoFingers = (e: TouchEvent) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
  const fingers = new Map<number, [number, number]>(); let moved = 0;
  const spot = (e: PointerEvent | WheelEvent): [number, number] => { const b = stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  function down(e: PointerEvent) { if (e.button) return; clicked = e.pointerType !== 'touch'; if (!fingers.size) moved = 0; else moved = 99; fingers.set(e.pointerId, spot(e)); canvas.setPointerCapture(e.pointerId); }
  function move(e: PointerEvent) {
    const was = fingers.get(e.pointerId); if (!was) return;
    const now = spot(e), other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    moved += Math.hypot(now[0] - was[0], now[1] - was[1]);
    if (moved < 5) return; // a click, perhaps
    if (e.pointerType === 'touch' && !other) return hint('Use two fingers to move the map');
    fingers.set(e.pointerId, now);
    if (other) {
      const far = (p: number[]) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]));
      zoom(far(was) / far(now), (now[0] + other[0]) / 2, (now[1] + other[1]) / 2); pan((now[0] - was[0]) / 2, (now[1] - was[1]) / 2);
    } else pan(now[0] - was[0], now[1] - was[1]);
  }
  function up(e: PointerEvent) {
    if (e.type === 'pointercancel' && e.pointerType === 'touch' && fingers.size === 1) hint('Use two fingers to move the map'); // the page scrolled
    if (!fingers.delete(e.pointerId) || e.type !== 'pointerup' || moved >= 5 || !map) return;
    const [px, py] = spot(e), code = map.countryAt(view.x + (px - size.w / 2) / scale(), view.y + (py - size.h / 2) / scale());
    if (code && code !== 'water') paint(code);
  }
  function wheel(e: WheelEvent) {
    if (!(clicked || e.ctrlKey || e.metaKey)) return hint(`Hold ${/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'} to zoom, or click the map first`);
    e.preventDefault(); tip = ''; zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaMode ? e.deltaY * 20 : e.deltaY)) * (e.ctrlKey ? 0.01 : 0.004)), ...spot(e));
  }
  function keys(e: KeyboardEvent) {
    const step = 60, to = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
    if (to) pan(to[0], to[1]); else if (e.key === '+' || e.key === '=') zoom(0.7); else if (e.key === '-') zoom(1.43); else return;
    e.preventDefault();
  }

  // ---- places and colours
  const colourName = () => palette.find(([c]) => c === colour)?.[1].toLowerCase();
  /** Clicking a country that has this colour already takes it away. */
  function paint(code: string) {
    if (j.colours[code] === colour) { delete j.colours[code]; said = `${nameOf(code)} is plain again.`; }
    else { j.colours[code] = colour; said = `${nameOf(code)} is ${colourName()} now.`; }
  }
  let picker: HTMLSelectElement, painter: HTMLSelectElement, list = $state<HTMLElement>();
  /** Keeps the keyboard's place when the button that was pressed goes away or is switched off. */
  async function focus(find: () => HTMLElement | null | undefined) { await tick(); find()?.focus({ preventScroll: true }); }
  const inPlace = (i: number, what: string) => list?.children[i]?.querySelector<HTMLElement>(what);
  async function addCountry() {
    const code = chosen; if (!code) return;
    if (!map?.viewOf(code)) { said = 'Loading…'; await loadDetail(); } // a small country, only in the detailed borders
    const v = map?.viewOf(code); if (!v) { said = `${nameOf(code)} couldn't be added.`; return; }
    const w = Math.max(v.w, kmWide(60, lonLat(v.x, v.y)[1])); // with something around a tiny country
    j.places.push(placeOfView(hold({ ...v, w }), nameOf(code))); j.colours[code] ??= colour;
    chosen = ''; goTo(j.places.length - 1);
    said = `${nameOf(code)} is added as place ${j.places.length}.`; focus(() => picker);
  }
  function colourChosen() {
    j.colours[painted] = colour; said = `${nameOf(painted)} is ${colourName()} now.`; painted = ''; focus(() => painter);
  }
  function plain(code: string, e: MouseEvent) {
    const i = Object.keys(j.colours).indexOf(code), chips = (e.currentTarget as HTMLElement).closest('ul');
    delete j.colours[code]; said = `${nameOf(code)} is plain again.`;
    focus(() => { const left = chips?.isConnected ? chips.querySelectorAll('button') : []; return left[Math.min(i, left.length - 1)] ?? painter; });
  }
  function addView() {
    const c = map?.countryAt(view.x, view.y);
    j.places.push(placeOfView(view, c && c !== 'water' ? nameOf(c) : `Place ${j.places.length + 1}`));
    current = j.places.length - 1; said = `${j.places[current].name} is added as place ${current + 1}. You can change its name in the list.`; draw();
  }
  function moveUp(i: number) { const [p] = j.places.splice(i, 1); j.places.splice(i - 1, 0, p); current = -1;
    said = `${p.name || 'The place'} is now place ${i}.`; focus(() => inPlace(i - 1, i > 1 ? '.up' : '.go')); }
  function remove(i: number) {
    said = `${j.places[i].name || 'The place'} is removed.`; j.places.splice(i, 1); current = -1;
    focus(() => inPlace(Math.min(i, j.places.length - 1), '.remove') ?? picker);
  }
  let cleared = $state<Journey | null>(null); // to bring back, until something new is there
  const blank = $derived(!j.title && !j.intro && !j.places.length && !Object.keys(j.colours).length);
  function bringBack() { if (cleared) { j = cleared; cleared = null; said = 'The map is back.'; } }
  function clear() { cleared = $state.snapshot(j) as Journey; stop(); j.title = j.intro = ''; j.places = []; j.colours = {}; showWorld(); said = 'The map is empty.'; }

  $effect(() => { const c = $state.snapshot(j.colours); map?.recolour(c); draw(); });
  $effect(() => { $state.snapshot(j.places); if (!playing) draw(); });

  // ---- the browser keeps the map, for the next visit and for the scroll story
  let known = '', unsaved = $state(false);
  $effect(() => {
    const now = JSON.stringify(j); if (!known) { known = now; return; } // as it was when the page opened
    if (now !== known) { known = now; unsaved = !saveDraft(now); }
  });
  /** Another tab changed the map: this one goes on from there, rather than overwriting it later. */
  function changedElsewhere(e: StorageEvent) {
    const now = isDraft(e) && !running && loadDraft(); if (!now) return;
    stop(); current = -1; known = JSON.stringify(now); j = now;
  }

  // ---- saving
  let dialog: HTMLDialogElement;
  let format = $state<Format>('mp4'), shape = $state<Shape>('square'), noMp4 = $state(false), mode = $state<'quality' | 'bitrate' | null>('quality'), light = $state(true);
  let running = $state.raw<AbortController | null>(null), progress = $state(0), status = $state('');
  let heard = $state(''); // for screen readers: the same as `status`, but only at every quarter of the pictures
  const flight = $derived(flightOf(j, 540, 540)), seconds = $derived(flight.seconds);
  const mb = $derived(sizeOf(flight, format, shape, light, mode));
  async function openExport() {
    stop(); light = document.documentElement.dataset.theme !== 'dark'; if (!running) status = heard = ''; dialog.showModal();
    mode = await mp4Mode(1080, 1920); if (!mode) { noMp4 = true; format = 'gif'; }
  }
  async function save() {
    if (running) { running.abort(); return; }
    running = new AbortController(); progress = 0; status = heard = 'Preparing…'; let quarter = 0;
    try {
      const blob = await exportJourney({ journey: $state.snapshot(j) as Journey, format, shape, look: stage, signal: running.signal,
        onProgress: (done, total) => { progress = done / total; status = `Drawing picture ${done} of ${total}…`;
          const q = Math.floor(progress * 4); if (q > quarter && q < 4) { quarter = q; heard = `${q * 25} per cent done.`; } } });
      const name = `${j.places.map((p) => p.name).join('-').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'map'}-${shape}.${format}`;
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
      document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
      status = `Saved ${name} (${blob.size > 1e6 ? `${(blob.size / 1e6).toFixed(1)} MB` : `${Math.round(blob.size / 1e3)} KB`}).`;
    } catch (e) {
      const err = e as Error; if (err.name !== 'AbortError') console.error(err);
      status = err.name === 'AbortError' ? 'Cancelled.' : `That didn't work: ${err.message}`;
    } finally { running = null; heard = status; }
  }

  const listCountries = () => { countries = [...new Set([...map!.codes(), ...small])].map((code: string) => ({ code, name: map!.label(code) as string })).sort((a, b) => a.name.localeCompare(b.name)); };
  // The detailed borders are 1.9 MB, so they only load once the map is zoomed, played or gets a place.
  let detail: Promise<void> | undefined;
  function loadDetail() {
    return detail ??= Promise.resolve(world).then(() => map!.load(data[1])).then(() => { failed = false; draw(); })
      .catch((e) => { console.error(e); failed = true; detail = undefined; }); // the next zoom tries again
  }
  let world: Promise<void> | undefined;

  onMount(() => {
    const saved = loadDraft();
    if (saved) { j = saved; known = JSON.stringify(saved); if (location.search || location.hash) unsaved = !saveDraft(known); }
    map = journeyMap(stage, () => j);
    let first = true;
    const measure = () => {
      const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
      size = { w, h }; map!.resize(w, h, { x: 0, y: 0, w, h });
      if (first) { view = worldView(w, h); first = false; }
      draw();
    };
    measure(); const fit = new ResizeObserver(measure);
    fit.observe(stage);
    const theme = new MutationObserver(() => { map!.restyle(); draw(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.fonts?.ready.then(draw);
    world = map.load(data[0]).then(() => { listCountries(); draw(); }).catch((e) => { console.error(e); failed = true; });
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('touchstart', twoFingers, { passive: false }); canvas.addEventListener('touchmove', twoFingers, { passive: false });
    return () => { stop(); clearTimeout(tipTimer); fit.disconnect(); theme.disconnect(); };
  });
</script>

<svelte:window onstorage={changedElsewhere} />
<svelte:head>
  <title>{meta.title} · trailingzero</title>
  <meta name="description" content={meta.summary}>
</svelte:head>

<header class="tz-wrap tz-tool-head">
  <p class="tz-crumbs"><a href={at('/tools/')}>Tools</a> › <a href={at('/tools/travel/')}>Travel &amp; Transport</a></p>
  <h1>{meta.title}</h1>
</header>
<main class="tz-wrap">
  <div class="left">
    <div class="stage journey" bind:this={stage}>
      <!-- the lists beside the map do the same without a mouse; the arrow keys and + and - move the map -->
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions, a11y_no_interactive_element_to_noninteractive_role -->
      <canvas class="map" bind:this={canvas} tabindex="0" role="application" aria-label="World map. Arrow keys move it, plus and minus zoom."
        onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onpointerleave={() => (clicked = false)} onkeydown={keys}></canvas>
      <div class="zoom"><button aria-label="Zoom in" onclick={() => zoom(0.6)}>+</button><button aria-label="Zoom out" onclick={() => zoom(1.67)}>−</button></div>
      <div class="scale" aria-hidden="true"><span></span><i></i></div><div class="where" hidden></div>
      {#if tip}<p class="tip" aria-hidden="true">{tip}</p>{/if}
      {#if failed}<p class="failed" role="status">Part of the map couldn't be loaded. Reload the page to try again.</p>{/if}
    </div>
    <div class="bar">
      <button class="main" onclick={play}>{playing ? 'Stop' : 'Play'}</button>
      <button onclick={openExport}>Save as video or GIF</button>
      <a class="button" href={at('/tools/travel/zoom-map/story/') }>View as a scroll story</a>
    </div>
    <p class="credit">Map: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Natural Earth.</p>
    {#if !unsaved}<p class="credit">Your map is saved in this browser and isn't sent anywhere. <a href={at('/privacy/')}>Privacy</a></p>
    {:else}<p class="credit" role="status">Your browser doesn't let this page save the map. It will be gone when you leave, and the scroll story can't show it.</p>{/if}
    {#if close}<p class="credit">This close, the borders are only rough.</p>{/if}
    <p class="sr" aria-live="polite">{said}</p>
  </div>

  <div class="panel">
    <section aria-labelledby="places"><h2 id="places">Places</h2>
      <input class="title" aria-label="Title of the scroll story" placeholder="Title (for the scroll story)" maxlength="60" bind:value={j.title}>
      <textarea class="intro" aria-label="Introduction of the scroll story" placeholder="Introduction (for the scroll story, optional)" rows="3" maxlength={longestIntro} bind:value={j.intro}></textarea>
      {#if j.places.length}
        <ol bind:this={list}>
          {#each j.places as p, i}
            <li class:current={current === i}>
              <button class="go" aria-current={current === i ? 'true' : undefined} aria-label="Show {p.name || `place ${i + 1}`}" onclick={() => goTo(i)}>{i + 1}</button>
              <input aria-label="Name of place {i + 1}" bind:value={p.name} maxlength="40">
              <button class="up" aria-label="Move {p.name || `place ${i + 1}`} up" disabled={!i} onclick={() => moveUp(i)}>↑</button>
              <button class="remove" aria-label="Remove {p.name || `place ${i + 1}`}" onclick={() => remove(i)}>×</button>
              <input class="heading" aria-label="Heading of the card for {p.name || `place ${i + 1}`}" placeholder="Card heading (optional)" maxlength="80" bind:value={p.heading}>
              <textarea aria-label="Note for {p.name || `place ${i + 1}`}" placeholder="Text (optional)" rows="3" maxlength={longest} bind:value={p.note} onfocus={() => { if (current !== i) goTo(i); }}></textarea>
              {#if p.note.trim() && shortNote(p) !== p.note.trim()}<p class="hint">The scroll story has all of this. The map and videos stop after “{shortNote(p).split(/\s+/).slice(-3).join(' ')}”</p>{/if}
            </li>
          {/each}
        </ol>
      {:else}<p class="hint">No places yet. Choose a country, or move the map and add what you see.</p>{/if}
      <div class="row">
        <select aria-label="Country to add" bind:this={picker} bind:value={chosen}><option value="">Choose a country…</option>{#each countries as c (c.code)}<option value={c.code}>{c.name}</option>{/each}</select>
        <button disabled={!chosen || j.places.length >= mostPlaces} onclick={addCountry}>Add</button>
      </div>
      <button class="wide" disabled={j.places.length >= mostPlaces} onclick={addView}>Add what the map shows now</button>
      <label class="check"><input type="checkbox" bind:checked={j.world}> Start and end with the whole world</label>
      <label class="field">Speed <select value={j.pace} onchange={(e) => (j.pace = e.currentTarget.value as Pace)}><option value="fast">Fast</option><option value="normal">Normal</option><option value="slow">Slow</option></select></label>
    </section>

    <section aria-labelledby="colours"><h2 id="colours">Colours</h2>
      <p class="hint">Pick a colour, then click a country on the map.</p>
      <div class="swatches" role="group" aria-label="Colour">
        {#each palette as [value, name]}<button style:--c={value} aria-label={name} aria-pressed={colour === value} onclick={() => (colour = value)}></button>{/each}
      </div>
      <div class="row">
        <select aria-label="Country to colour" bind:this={painter} bind:value={painted}><option value="">Or choose it here…</option>{#each countries as c (c.code)}<option value={c.code}>{c.name}</option>{/each}</select>
        <button disabled={!painted} onclick={colourChosen}>Colour</button>
      </div>
      {#if Object.keys(j.colours).length}
        <ul>{#each Object.entries(j.colours) as [code, value] (code)}<li><button aria-label="Take the colour off {nameOf(code)}" onclick={(e) => plain(code, e)}><i style:--c={value}></i>{nameOf(code)} <span aria-hidden="true">×</span></button></li>{/each}</ul>
      {/if}
    </section>
    <!-- one button, so that the keyboard keeps its place -->
    <button class="wide" onclick={!blank ? clear : cleared ? bringBack : () => (j = structuredClone(example))}>{!blank ? 'Start with an empty map' : cleared ? 'Bring the last map back' : 'Show the example'}</button>
  </div>
</main>

<dialog bind:this={dialog} aria-labelledby="save-title" oncancel={(e) => { if (running) e.preventDefault(); }} onclose={() => { if (running) dialog.showModal(); }}>
  <h2 id="save-title">Save as video or GIF</h2>
  <div class="fields">
    <label class="field">Format <select bind:value={format} disabled={!!running}><option value="mp4" disabled={noMp4}>{noMp4 ? 'MP4 video (not in this browser)' : 'MP4 video'}</option><option value="gif">GIF</option></select></label>
    <label class="field">Shape <select bind:value={shape} disabled={!!running}><option value="square">Square</option><option value="portrait">Portrait (stories)</option><option value="landscape">Landscape</option></select></label>
  </div>
  <p class="hint">About {Math.round(seconds)} seconds long, {mb < 1 ? 'under 1 MB' : `roughly ${Math.round(mb)} MB`}.</p>
  {#if running}<progress max="1" value={progress}></progress>{/if}
  <p class="status" aria-hidden={!!running}>{status}</p><p class="sr" aria-live="polite">{heard}</p>
  <div class="row end"><button disabled={!!running} onclick={() => dialog.close()}>Close</button><button class="main" onclick={save}>{running ? 'Cancel' : 'Save'}</button></div>
</dialog>

<style>
  main{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:16px clamp(20px,3vw,40px);margin-top:14px;align-items:start}
  .stage{position:relative;height:clamp(300px,calc(100svh - var(--tz-header-h) - 210px),820px);overflow:hidden;border:1px solid var(--tz-line);border-radius:10px;font-family:var(--tz-font)}
  .map{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-x pan-y;cursor:grab}
  .map:active{cursor:grabbing}
  .map:focus-visible{outline:2px solid var(--tz-focus);outline-offset:-4px}
  .zoom{position:absolute;right:12px;top:12px;display:grid;gap:6px}
  .zoom button{width:44px;padding:0;font-size:22px}
  .scale{position:absolute;left:12px;top:12px;font-size:13px;text-align:center;color:var(--tz-ink);background:var(--tz-bg);padding:3px 8px 6px;border-radius:5px;pointer-events:none}
  .scale i{display:block;height:5px;border:2px solid currentColor;border-top:0}
  .tip{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:max-content;max-width:calc(100% - 24px);margin:0;padding:10px 16px;font-size:16px;line-height:1.4;text-align:center;background:var(--tz-ink);color:var(--tz-bg);border-radius:8px;pointer-events:none}
  .failed{position:absolute;left:12px;right:70px;top:60px;margin:0;padding:8px 12px;background:var(--tz-bg);border-radius:8px}
  .bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
  .button,button,select,input:not([type=checkbox]){font:500 15px/1.2 var(--tz-font);min-height:44px;padding:0 14px;border:1px solid var(--tz-line);border-radius:8px;background:var(--tz-bg);color:var(--tz-ink)}
  select,input:not([type=checkbox]),textarea{font-size:16px;border-color:var(--tz-field)} /* smaller text makes iPhones zoom in */
  .button{display:inline-flex;align-items:center;text-decoration:none}
  .title{width:100%;margin-bottom:4px}
  .intro{display:block;width:100%;margin-bottom:14px}
  input::placeholder{color:var(--tz-ink2);opacity:1}
  button{cursor:pointer}
  .button:hover,button:hover:not(:disabled){color:var(--tz-accent-text);border-color:var(--tz-accent-text)}
  button:disabled{color:var(--tz-ink2);opacity:.55;cursor:default}
  .main{background:var(--tz-ink);color:var(--tz-bg);border-color:var(--tz-ink);min-width:84px}
  .main:hover:not(:disabled){background:var(--tz-accent-text);color:var(--tz-bg)}
  .credit,.hint{font-size:14px;line-height:1.5;color:var(--tz-ink2);margin:10px 0}
  .credit a{color:inherit}
  h2{font:700 24px/1.1 var(--tz-head);margin:0 0 10px}
  .panel{display:grid;gap:26px}
  ol,ul{list-style:none;margin:0;padding:0}
  ol{display:grid;gap:14px;margin-bottom:10px}
  ol li{display:grid;grid-template-columns:44px minmax(0,1fr) 44px 44px;gap:4px}
  ol button{padding:0}
  ol input{width:100%;padding:0 10px}
  ol .heading{grid-column:2/-1}
  ol .hint{grid-column:2/-1;margin:2px 0 0}
  textarea{grid-column:2/-1;font:16px/1.4 var(--tz-font);padding:8px 10px;border:1px solid var(--tz-field);border-radius:8px;background:var(--tz-bg);color:var(--tz-ink);resize:vertical;min-height:60px;field-sizing:content}
  textarea::placeholder{color:var(--tz-ink2);opacity:1}
  li.current .go{background:var(--tz-ink);color:var(--tz-bg);border-color:var(--tz-ink)}
  .row{display:flex;gap:6px}
  .row select{flex:1;width:0}
  .row.end{justify-content:flex-end}
  .wide{width:100%;margin-top:6px}
  .check,.field{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:6px}
  .check input{width:20px;height:20px;accent-color:var(--tz-ink)}
  .field select{flex:1}
  .swatches{display:flex;gap:6px;margin:0 0 10px}
  .swatches button{flex:1;max-width:48px;padding:0;background:var(--c);border:3px solid var(--tz-bg);outline:1px solid var(--tz-line)}
  .swatches button[aria-pressed=true]{outline:3px solid var(--tz-ink)}
  .swatches button:focus-visible{outline:3px solid var(--tz-focus);outline-offset:3px}
  ul{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
  ul button{display:inline-flex;align-items:center;gap:8px;padding:0 12px}
  ul i{width:14px;height:14px;border-radius:50%;background:var(--c)}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  dialog{width:min(460px,calc(100vw - 32px));padding:22px;border:1px solid var(--tz-line);border-radius:14px;background:var(--tz-bg);color:var(--tz-ink)}
  dialog::backdrop{background:#0008}
  progress{width:100%;accent-color:var(--tz-accent)}
  .status{min-height:1.5em;margin:8px 0;font-size:14px;overflow-wrap:anywhere}
  @media(max-width:900px){main{grid-template-columns:minmax(0,1fr)}.stage{height:46svh;min-height:260px}}
  @media(max-height:500px){.stage{height:calc(100svh - var(--tz-header-h) - 16px);min-height:220px}}
</style>
