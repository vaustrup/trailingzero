<!--
  Colour theme button, in the site header. It shows the current mode's icon; each click moves on:
  Auto (follow the system setting) → Light → Dark → Auto. Light or Dark is saved in localStorage ("theme").
  The script in app.html applies it before first paint and sets <html data-theme> (the theme in effect)
  and <html data-theme-choice> (auto, light or dark), so the right icon shows before this component starts.
-->
<script lang="ts">
  import { onMount } from 'svelte';

  type Choice = 'auto' | 'light' | 'dark';
  const ORDER: Choice[] = ['auto', 'light', 'dark'];
  const NAME: Record<Choice, string> = { auto: 'Auto', light: 'Light', dark: 'Dark' };
  let choice = $state<Choice>('auto');
  const next = $derived(ORDER[(ORDER.indexOf(choice) + 1) % 3]);
  // the tooltip is just the mode's name; screen readers also hear what a click does
  const label = $derived(`Colour theme: ${NAME[choice]}. Switch to ${NAME[next]}`);

  // follow <html data-theme-choice>, which also changes when the theme is switched in another tab
  onMount(() => {
    const root = document.documentElement;
    const read = () => { const c = root.dataset.themeChoice; choice = c === 'light' || c === 'dark' ? c : 'auto'; };
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ['data-theme-choice'] });
    return () => obs.disconnect();
  });

  function cycle() {
    const c = next;
    choice = c;
    try { if (c === 'auto') localStorage.removeItem('theme'); else localStorage.setItem('theme', c); }
    catch { /* storage blocked: the choice lasts for this page only */ }
    const root = document.documentElement;
    const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.dataset.themeChoice = c;
    root.dataset.theme = c === 'auto' ? system : c;
  }
</script>

<button type="button" class="tz-theme" aria-label={label} title={NAME[choice]} onclick={cycle}>
  <!-- all three icons; CSS shows the one for <html data-theme-choice> -->
  <svg class="i-auto" aria-hidden="true" viewBox="-8 -8 16 16"><circle r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M0,-6A6,6 0 0 1 0,6Z" fill="currentColor"/></svg>
  <svg class="i-light" aria-hidden="true" viewBox="-8 -8 16 16"><circle r="3.2" fill="currentColor"/>{#each [0, 45, 90, 135, 180, 225, 270, 315] as a (a)}<line y1="-5" y2="-6.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" transform="rotate({a})"/>{/each}</svg>
  <svg class="i-dark" aria-hidden="true" viewBox="-8 -8 16 16"><path d="M2.5,-6.2A6.5,6.5 0 1 0 6.2,2.5A5,5 0 0 1 2.5,-6.2Z" fill="currentColor"/></svg>
</button>
