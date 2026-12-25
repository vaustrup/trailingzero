<script lang="ts">
  import { tools } from '#lib/site/content.ts';
  import ToolExhibit from '#lib/site/ToolExhibit.svelte';
</script>

<svelte:head>
  <title>Tools · trailingzero</title>
  <!-- no topics here, so it stays true as new ones are added -->
  <meta name="description" content="Interactive visualisation tools to explore and share.">
</svelte:head>

<!-- all tools in one grid, several per row; no category links or headings for now
     (the category pages, /tools/sports/ etc., still exist) -->
<main class="tz-wrap tz-page">
  <h1>Tools</h1>
  <div class="tz-exhibits tz-after-title">
    {#each tools as t (t.url)}<ToolExhibit tool={t} level={2} />{/each}
  </div>
</main>
