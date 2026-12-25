<!-- The lead story on the home page: a large picture running off the left edge, the text beside it.
     With a picture per theme, CSS shows the matching one; lazy loading keeps the browser from fetching the other. -->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import type { Story } from './content.ts';
  import StoryDates from './StoryDates.svelte';
  let { story }: { story: Story } = $props();
</script>

<article class="tz-lead">
  {#if story.image}<a class="tz-lead-img" href={story.url} tabindex="-1"><img class:tz-img-light={!!story.imageDark} loading={story.imageDark ? 'lazy' : 'eager'} fetchpriority="high" src={story.image} alt={story.imageAlt ?? story.title} />{#if story.imageDark}<img class="tz-img-dark" src={story.imageDark} alt={story.imageAlt ?? story.title} loading="lazy" />{/if}</a>{/if}
  <div>
    <p class="tz-meta"><a href={at(`/stories/${story.cat.slug}/`)}>{story.cat.name}</a></p>
    <h3><a href={story.url}>{story.title}</a></h3>
    <p class="tz-lead-summary">{story.summary}</p>
    <StoryDates {story} />
  </div>
</article>
