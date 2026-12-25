<!-- A tool, shown as an exhibit: a large screenshot with a caption underneath. -->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import type { Tool } from './content.ts';
  // level: the heading level, 2 straight under a page title, 3 inside a titled section
  let { tool, showCategory = true, level = 3 }: { tool: Tool; showCategory?: boolean; level?: 2 | 3 } = $props();
</script>

<article class="tz-exhibit">
  {#if tool.image}
    <!-- a screenshot per theme: CSS shows the one matching <html data-theme> -->
    <a class="tz-exhibit-img" href={tool.url} tabindex="-1">
      <img class:tz-img-light={!!tool.imageDark} src={tool.image} alt={tool.imageAlt ?? ''} loading="lazy" />
      {#if tool.imageDark}<img class="tz-img-dark" src={tool.imageDark} alt={tool.imageAlt ?? ''} loading="lazy" />{/if}
    </a>
  {/if}
  {#if showCategory}<p class="tz-meta"><a href={at(`/tools/${tool.cat.slug}/`)}>{tool.cat.name}</a></p>{/if}
  <svelte:element this={`h${level}`}><a href={tool.url}>{tool.title}</a></svelte:element>
  <p class="tz-caption">{tool.summary}</p>
</article>
