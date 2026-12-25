<!--
  A chart for a blog post on this site:
    <GoalsChart league="england/premier-league" view="?from=1950-51&to=1990-91&pin=1960-61:tottenham-hotspur" />
  league    country/league, as in the tool's address (/tools/sports/goalsforagainst/england/premier-league/)
  view      the query string of the full chart's address (everything from the ?)
  features  what readers may do, e.g. "zoom,tooltip" (the default) or "zoom,tooltip,label"; see features.ts
  height    the chart's height (default 520px)
  children  optional caption below the chart, e.g. <GoalsChart ...>Figure 1. The 1936/37 season.</GoalsChart>
  The data is loaded in the browser; the post's address is never changed.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import GoalsScatter from './GoalsScatter.svelte';
  import type { Row } from './data';
  import { leagueByPath, leagues } from './leagues';
  import { loadLeague } from './loadLeague';
  import { parseFeatures, type Feature } from './features';

  import type { Snippet } from 'svelte';
  let { league, view = '', features = 'zoom,tooltip', height = '520px', children }:
    { league: string; view?: string; features?: string | Feature[]; height?: string; children?: Snippet } = $props();

  const lg = $derived(leagueByPath(...(league.split('/') as [string, string])));
  const feats = $derived((typeof features === 'string' ? parseFeatures(features) : features)
    .filter((f) => f !== 'controls' && f !== 'url'));
  let rows = $state<Row[] | null>(null), failed = $state(false);

  onMount(load);
  async function load() {
    failed = false;
    try {
      if (!lg) return;
      rows = await loadLeague(lg);
    } catch { failed = true; }
  }
</script>

<figure class="post-chart" style:--h={height}>
  {#if !lg || failed}
    <p class="hint" role="status">Couldn't load the chart{lg ? '' : ` (unknown league "${league}")`}.
      {#if lg}<button type="button" class="reset" onclick={load}>Try again</button>{/if}</p>
  {:else if rows}
    <GoalsScatter {rows} league={lg} {leagues} features={feats} search={view} />
  {:else}
    <div class="loading" aria-busy="true">Loading {lg.name}…</div>
  {/if}
  {#if children}<figcaption>{@render children()}</figcaption>{/if}
</figure>
