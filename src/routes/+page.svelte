<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { stories, tools } from '#lib/site/content.ts';
  import StoryLead from '#lib/site/StoryLead.svelte';
  import StoryRow from '#lib/site/StoryRow.svelte';
  import ToolExhibit from '#lib/site/ToolExhibit.svelte';

  const [lead, ...more] = stories;
  const latest = more.slice(0, 4);
  const featured = tools.filter((t) => t.featured);
</script>

<svelte:head>
  <title>trailingzero: Visualising Significant Figures</title>
  <meta name="description" content="Visualising Significant Figures: data stories and interactive visualisation tools.">
</svelte:head>

<main class="tz-wrap tz-page">
  <h1 class="tz-visually-hidden">trailingzero</h1>

  <section class="tz-section" aria-labelledby="h-latest">
    <div class="tz-section-head"><h2 id="h-latest">Latest Stories</h2><a href={at('/stories/')}>All stories →</a></div>
    <StoryLead story={lead} />
    <div class="tz-rows tz-after-lead">{#each latest as s (s.slug)}<StoryRow story={s} />{/each}</div>
  </section>

  <section class="tz-section" aria-labelledby="h-tools">
    <div class="tz-section-head"><h2 id="h-tools">Tools</h2><a href={at('/tools/')}>All tools →</a></div>
    <div class="tz-exhibits">
      {#each featured as t (t.url)}<ToolExhibit tool={t} />{/each}
    </div>
  </section>
</main>

<style>
  .tz-visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  /* the hidden h1 isn't a title on screen: no dot */
  .tz-visually-hidden::after { display: none; }
</style>
