<script lang="ts">
  // fonts served by this site (no requests to Google); only the weights in use.
  // Each file covers several character sets, and browsers only download the ones a page needs.
  import '@fontsource/barlow/400.css';
  import '@fontsource/barlow/400-italic.css'; // ship and aircraft names in captions
  import '@fontsource/barlow/500.css';
  import '@fontsource/barlow/600.css';
  import '@fontsource/barlow-condensed/700.css';
  // serif for story text and intros; variable weight and optical size (tighter, crisper at large sizes)
  import '@fontsource-variable/newsreader/opsz.css';
  import '#lib/site/site.css';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import { countVisit } from '#lib/site/count.ts';
  import LinkPreview from '#lib/site/LinkPreview.svelte';
  import Header from '#lib/site/Header.svelte';
  import Footer from '#lib/site/Footer.svelte';

  let { children } = $props();
  // embeds (charts inside iframes on other sites) get no header or footer
  const bare = $derived(page.route.id?.startsWith('/embed') ?? false);
  // links load pages in full, so this runs once per page
  onMount(() => { if (!bare && page.status === 200) countVisit(); });
</script>

{#if bare}
  {@render children()}
{:else}
  <LinkPreview />
  <a class="tz-skip" href="#main">Skip to content</a>
  <Header />
  <div id="main">{@render children()}</div>
  <Footer />
{/if}
