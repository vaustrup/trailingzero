<!-- A story in a list: one row between thin rules, a small picture on the right. -->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import type { Story } from './content.ts';
  import StoryDates from './StoryDates.svelte';
  // level: the heading level, 2 straight under a page title, 3 inside a titled section
  let { story, showCategory = true, level = 3 }: { story: Story; showCategory?: boolean; level?: 2 | 3 } = $props();
</script>

<article class="tz-row">
  <div>
    {#if showCategory}<p class="tz-meta"><a href={at(`/stories/${story.cat.slug}/`)}>{story.cat.name}</a></p>{/if}
    <svelte:element this={`h${level}`}><a href={story.url}>{story.title}</a></svelte:element>
    <p class="tz-row-summary">{story.summary}</p>
    <StoryDates {story} />
  </div>
  {#if story.image}<a class="tz-row-img" href={story.url} tabindex="-1"><img class:tz-img-light={!!story.imageDark} src={story.image} alt={story.imageAlt ?? story.title} loading="lazy" />{#if story.imageDark}<img class="tz-img-dark" src={story.imageDark} alt={story.imageAlt ?? story.title} loading="lazy" />{/if}</a>{/if}
</article>
