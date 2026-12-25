<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { stories, storyCategories } from '#lib/site/content.ts';
  import StoryRow from '#lib/site/StoryRow.svelte';
  import CategoryNav from '#lib/site/CategoryNav.svelte';

  let { data } = $props();
  const list = $derived(stories.filter((s) => s.category === data.category.slug));
</script>

<svelte:head>
  <title>{data.category.name} stories · trailingzero</title>
  <meta name="description" content="Data stories in {data.category.name}.">
</svelte:head>

<main class="tz-wrap tz-page">
  <p class="tz-crumbs"><a href={at('/stories/')}>Stories</a></p>
  <h1>{data.category.name}</h1>
  <CategoryNav base="/stories/" cats={storyCategories} current={data.category.slug} />
  <div class="tz-rows">
    {#each list as s (s.slug)}<StoryRow showCategory={false} story={s} level={2} />{/each}
  </div>
</main>
