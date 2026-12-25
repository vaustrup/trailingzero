<!-- Any address that doesn't exist, and anything that goes wrong while a page loads. -->
<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { page } from '$app/state';
  const missing = $derived(page.status === 404);
</script>

<svelte:head><title>{missing ? 'Page not found' : 'Something went wrong'} · trailingzero</title></svelte:head>

<main class="tz-wrap tz-page">
  <h1>{missing ? 'Page not found' : 'Something went wrong'}</h1>
  <p class="tz-lede">{missing
    ? "There's nothing at this address. It may have been mistyped or cut short."
    : "This page couldn't be loaded. Reloading it may help."}</p>
  <p class="tz-lede"><a href={at('/stories/')}>All stories</a> or <a href={at('/tools/')}>all tools</a></p>
</main>
