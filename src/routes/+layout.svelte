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
  import { page } from '$app/state';
  import Header from '#lib/site/Header.svelte';
  import Footer from '#lib/site/Footer.svelte';

  let { children } = $props();
  // embeds (charts inside iframes on other sites) get no header or footer
  const bare = $derived(page.route.id?.startsWith('/embed') ?? false);
</script>

{#if bare}
  {@render children()}
{:else}
  <a class="tz-skip" href="#main">Skip to content</a>
  <Header />
  <div id="main">{@render children()}</div>
  <Footer />
{/if}
