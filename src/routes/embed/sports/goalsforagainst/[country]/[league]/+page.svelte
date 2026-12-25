<!--
  The chart alone, for an <iframe>: /embed/sports/goalsforagainst/<country>/<league>/?<view>. Set up from the address like the full page, plus
    features=zoom,tooltip   what readers may do (default zoom,tooltip; see src/lib/football/features.ts)
    theme=light|dark        fix the colours (default: the visitor's choice on this site, else their system)
  The address is never changed, so readers explore without altering the view that was shared.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import GoalsScatter from '#lib/football/GoalsScatter.svelte';
  import { toRows } from '#lib/football/data.ts';
  import { leagues } from '#lib/football/leagues.ts';
  import { loadLive, withLive } from '#lib/football/live.ts';
  import { parseFeatures, type Feature } from '#lib/football/features.ts';

  let { data } = $props();
  let live = $state.raw<Awaited<ReturnType<typeof loadLive>>>(null);
  const rows = $derived(toRows(withLive(data.data, live)));
  // known only in the browser: the page is prerendered without a query string
  let features = $state<Feature[] | null>(null);
  onMount(() => {
    const q = new URLSearchParams(location.search);
    const t = q.get('theme');
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
    features = parseFeatures(q.get('features')).filter((f) => f !== 'controls' && f !== 'url');
    loadLive().then((l) => { live = l; });
  });
</script>

<svelte:head>
  <title>{data.league.name} goals scatter</title>
  <meta name="robots" content="noindex">
</svelte:head>

<main class="embed">
  {#if features}
    <GoalsScatter {rows} league={data.league} {leagues} {features} />
  {/if}
</main>
