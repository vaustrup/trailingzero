<!--
  What messengers and social networks show for a link to a story or tool: title, text and picture. In the layout, so
  every page with a meta.ts gets it. A page with a title of its own returns { preview: { title, summary } } from its load().
  There is no og:url: it would make them drop what comes after the ?, and with it people's own maps and flights.
-->
<script lang="ts">
  import { page } from '$app/state';
  import { SITE } from './at.ts';
  import { stories, tools } from './content.ts';

  const parts = $derived((page.route.id ?? '').split('/')); // '', stories, <slug> or '', tools, <category>, <tool>
  const story = $derived(parts[1] === 'stories' ? stories.find((s) => s.slug === parts[2]) : undefined);
  const about = $derived(story ?? (parts[1] === 'tools' ? tools.find((t) => t.category === parts[2] && t.slug === parts[3]) : undefined));
  const own = $derived((page.data as { preview?: { title: string; summary: string } }).preview);
</script>

<svelte:head>
  {#if about}
    <meta property="og:site_name" content="trailingzero">
    <meta property="og:type" content={story ? 'article' : 'website'}>
    <meta property="og:title" content={own?.title ?? about.title}>
    <meta property="og:description" content={own?.summary ?? about.summary}>
    {#if about.preview}
      <meta property="og:image" content={SITE + about.preview}>
      <meta property="og:image:alt" content={about.imageAlt}>
      <meta name="twitter:card" content="summary_large_image">
    {/if}
  {/if}
</svelte:head>
