<script lang="ts">
  import { at } from '#lib/site/at.ts';
  import { page } from '$app/state';
  import Logo from './Logo.svelte';
  import ThemeSwitch from './ThemeSwitch.svelte';

  const section = $derived(page.route.id?.split('/')[1]);
  let play = $state(true); // the logo's animation: plays once as the page loads (it is in the prerendered HTML)
</script>

<header class="tz-header">
  <div class="tz-header-in">
    <a class="tz-home" href={at('/')} aria-label="trailingzero, home"><Logo bind:play /></a>
    <nav aria-label="Sections">
      <a href={at('/stories/')} aria-current={section === 'stories' ? 'page' : undefined}>Stories</a>
      <a href={at('/tools/')} aria-current={section === 'tools' ? 'page' : undefined}>Tools</a>
    </nav>
    <ThemeSwitch />
  </div>
</header>
