<!--
  A map made with Place by place, as a scroll story: each place's name and note on a card, and the map flies along. The
  map is the one the tool keeps in this browser (loadDraft in src/lib/zoom-map/journey.ts); without one, it is the example.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { at } from '#lib/site/at.ts';
  import ZoomMap from '#lib/zoom-map/ZoomMap.svelte';
  import type { ZoomMapOptions } from '#lib/zoom-map/types.ts';
  import { data, detailed, example, loadDraft, type Journey } from '#lib/zoom-map/journey.ts';

  let j = $state.raw<Journey>(), failed = $state(false);
  const nameOf = (i: number) => j!.places[i].name.trim() || `Place ${i + 1}`;
  const headingOf = (i: number) => j!.places[i].heading?.trim() || nameOf(i);
  const paragraphs = (text: string) => text.split('\n').map((s) => s.trim()).filter(Boolean);
  /** Several cards can be about one place: only the first one gets a dot, and none if there is only a heading. */
  const hasPoint = (p: Journey['places'][number], i: number) => p.name.trim() ? j!.places.findIndex((o) => o.name.trim() === p.name.trim()) === i : !p.heading?.trim();
  /** A longer way to scroll before a card if the map moves far for it. */
  function isFar(i: number) {
    const a = j!.places[i - 1], b = j!.places[i]; if (!a) return true;
    const km = Math.hypot((a.at[0] - b.at[0]) * Math.cos((b.at[1] * Math.PI) / 180), a.at[1] - b.at[1]) * 111.2;
    return km > 2 * Math.max(a.km, b.km) || Math.abs(Math.log2(a.km / b.km)) > 3;
  }
  const heading = $derived(j ? j.title.trim() || j.places.map((_, i) => nameOf(i)).join(', ') || 'An empty map' : '');

  /** The names on the world map go below their dots, or wherever else they don't cover another place. */
  function labels(places: Journey['places'], W: number): [number, number][] {
    const taken: number[][] = [];
    const spots = places.map(({ at: [lon, lat] }) => [(lon / 360) * W, (-Math.asinh(Math.tan((lat * Math.PI) / 180)) / (2 * Math.PI)) * W]);
    spots.forEach(([x, y]) => taken.push([x - 8, y - 8, x + 8, y + 8]));
    return spots.map(([x, y], i) => {
      if (!hasPoint(places[i], i)) return [0, 27];
      const half = nameOf(i).length * 4.5 + 10, side = half + 12;
      const box = ([dx, dy]: number[]) => [x + dx - half, y + dy - 14, x + dx + half, y + dy + 14];
      const options: [number, number][] = [[0, 27], [0, -27], [side, 0], [-side, 0], [0, 56], [0, -56]];
      const free = options.find((o) => { const b = box(o); return !taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]); }) ?? options[0];
      taken.push(box(free));
      return free;
    });
  }
  const map = $derived.by((): ZoomMapOptions | undefined => {
    if (!j) return;
    const where = labels(j.places, innerWidth);
    return {
      colours: j.colours, detailed,
      overview: { wide: { lon: 0, across: 1 }, narrow: { lon: 11, across: 1 } },
      // the opening, the places, and the whole world again unless that is switched off
      stops: [{}, ...j.places.map((p) => ({ at: p.at, km: p.km })), ...(j.world || !j.places.length ? [{}] : [])],
      points: j.places.flatMap((p, i) => hasPoint(p, i) ? [{ id: `place-${i + 1}`, name: nameOf(i), at: p.at, label: where[i] }] : [])
    };
  });
  onMount(() => { j = loadDraft() ?? example; }); // only known in the browser
</script>

<svelte:head>
  <title>{heading || 'Place by place'} · trailingzero</title>
  <meta name="description" content="A map that flies from place to place as you scroll, made with Place by place.">
  <meta name="robots" content="noindex"><!-- one page for everyone's maps -->
</svelte:head>

{#if j && map}
  <ZoomMap {map} {data} bind:failed class="journey">
    <section class="step"><div class="card intro"><h1>{heading}</h1>{#each paragraphs(j.intro) as text}<p>{text}</p>{/each}<p>{j.places.length ? 'Scroll to go from place to place.' : 'It has no places yet.'}</p>
      {#if failed}<p role="status">Part of the map couldn't be loaded. Reload the page to try again.</p>{/if}</div></section>
    {#each j.places as p, i}
      <section class="step" class:far={isFar(i)} id="place-{i + 1}"><div class="card"><h2>{headingOf(i)}</h2>{#each paragraphs(p.note) as text}<p>{text}</p>{/each}</div></section>
    {/each}
    {#if j.world || !j.places.length}<section class="step far"><div></div></section>{/if}
    {#snippet after()}
      <div class="tz-wrap below">
        <div class="bar">
          <a href={at('/tools/travel/zoom-map/') }>Change this map</a>
        </div>
        <p>Map: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>, Natural Earth.</p>
      </div>
    {/snippet}
  </ZoomMap>
{:else}
  <div class="wait"><noscript><p class="tz-wrap">This page needs JavaScript to draw its map.</p></noscript></div>
{/if}

<style>
  :global(.journey h1),:global(.journey h2){font-family:var(--tz-head);font-weight:700;overflow-wrap:anywhere}
  :global(.journey .card p){overflow-wrap:anywhere}
  .wait{min-height:100vh}
  .below{padding-top:28px;padding-bottom:28px;color:var(--tz-ink)}
  .below p{margin:16px 0 0;font-size:14px;color:var(--tz-ink2)}
  .below p a{color:inherit}
  @media(max-width:760px){.below p{padding-right:60px}} /* clear of the button in the corner */
  .bar{display:flex;flex-wrap:wrap;gap:8px}
  .bar a{display:inline-flex;align-items:center;gap:7px;font:500 15px/1.2 var(--tz-font);min-height:44px;padding:0 14px;border:1px solid var(--tz-line);border-radius:8px;background:var(--tz-bg);color:var(--tz-ink);text-decoration:none;cursor:pointer}
  .bar a:hover{color:var(--tz-accent-text);border-color:var(--tz-accent-text)}
</style>
