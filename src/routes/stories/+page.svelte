<script lang="ts">
  import { stories } from '#lib/site/content.ts';
  import StoryRow from '#lib/site/StoryRow.svelte';
</script>

<svelte:head>
  <title>Stories · trailingzero</title>
  <!-- no topics here, so it stays true as new ones are added -->
  <meta name="description" content="Data stories told with interactive charts and maps, each made for its subject.">
</svelte:head>

<main class="tz-wrap tz-page">
  <h1>Stories</h1>
  <!-- no category links for now; the category pages (/stories/travel/ etc.) still exist -->
  <div class="tz-rows tz-after-title">
    {#each stories as s (s.slug)}<StoryRow story={s} level={2} />{/each}
  </div>
</main>
