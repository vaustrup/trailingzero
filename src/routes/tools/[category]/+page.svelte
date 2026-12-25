<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { tools, toolCategories } from '#lib/site/content.ts';
  import ToolExhibit from '#lib/site/ToolExhibit.svelte';
  import CategoryNav from '#lib/site/CategoryNav.svelte';

  let { data } = $props();
  const list = $derived(tools.filter((t) => t.category === data.category.slug));
</script>

<svelte:head>
  <title>{data.category.name} tools · trailingzero</title>
  <meta name="description" content="Interactive visualisation tools in {data.category.name}.">
</svelte:head>

<main class="tz-wrap tz-page">
  <p class="tz-crumbs"><a href={at('/tools/')}>Tools</a></p>
  <h1>{data.category.name}</h1>
  <CategoryNav base="/tools/" cats={toolCategories} current={data.category.slug} />
  <div class="tz-exhibits">
    {#each list as t (t.url)}<ToolExhibit tool={t} showCategory={false} level={2} />{/each}
  </div>
</main>
