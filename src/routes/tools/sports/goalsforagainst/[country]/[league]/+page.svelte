<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { onMount } from 'svelte';
  import { meta } from '../../meta.ts';
  import GoalsScatter from '#lib/football/GoalsScatter.svelte';
  import { toRows } from '#lib/football/data.ts';
  import { leagues } from '#lib/football/leagues.ts';
  import { loadLive, withLive } from '#lib/football/live.ts';

  let { data } = $props();
  let live = $state.raw<Awaited<ReturnType<typeof loadLive>>>(null);
  onMount(async () => { live = await loadLive(); });
  const rows = $derived(toRows(withLive(data.data, live)));
</script>

<svelte:head>
  <title>{data.preview.title} · trailingzero</title>
  <meta name="description" content={data.preview.summary}>
</svelte:head>

<header class="tz-wrap tz-tool-head">
  <p class="tz-crumbs"><a href={at('/tools/')}>Tools</a> › <a href={at('/tools/sports/')}>Sports &amp; Entertainment</a></p>
  <!-- the league is chosen in the menus right below, so the heading leaves it out -->
  <h1>{meta.title}</h1>
</header>
<main class="band">
  {#key data.league.id}
    <GoalsScatter {rows} league={data.league} {leagues} />
  {/key}
</main>

<style>
  /* the chart's own band, as on the old chart page */
  .band { padding: 14px max(4vw, 16px) 0; max-width: var(--tz-max); margin: 0 auto; }
</style>
