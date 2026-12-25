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
  // link previews (messengers, social media): the title and description.
  // A preview image needs the site's final address (og:image must be absolute); add it once that is known.
  const title = $derived(`${data.league.name}: goals scored and conceded per game`);
  const description = $derived(`Every ${data.league.name} team's goals scored and conceded per game, season by season. Pick a team and compare it with champions and relegated sides.`);
</script>

<svelte:head>
  <title>{title} · trailingzero</title>
  <meta name="description" content={description}>
  <meta property="og:type" content="website">
  <meta property="og:title" content={title}>
  <meta property="og:description" content={description}>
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
  <p class="src">Data: <a href="https://www.football-data.co.uk/">football-data.co.uk</a>, <a href="https://github.com/jalapic/engsoccerdata">engsoccerdata</a>
    and <a href="https://en.wikipedia.org/">Wikipedia</a> (<a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>).</p>
</main>

<style>
  /* the chart's own band, as on the old chart page */
  .band { padding: 14px max(4vw, 16px) 0; max-width: var(--tz-max); margin: 0 auto; }
  .src { margin: 16px 0 0; font-size: 13px; color: var(--tz-ink2); }
  .src a { color: inherit; }
</style>
