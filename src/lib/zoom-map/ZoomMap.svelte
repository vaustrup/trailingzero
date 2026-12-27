<!--
  A map that stays behind the text and flies from place to place as the cards scroll by. The cards go inside, one
  <section class="step"><div class="card">…</div></section> per stop. How to make a story with it: README.md.
-->
<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import './zoom-map.css';
  import { setupScrolly } from './scrolly.js';
  import type { ZoomMapOptions } from './types';

  let { map, data, class: name = '', label = 'Map that zooms to each place as you scroll', failed = $bindable(false), children, after }: {
    map: ZoomMapOptions;
    /** Addresses of the border files, coarsest first (written with at()). */
    data: string[];
    class?: string;
    /** What the map is, for screen readers. */
    label?: string;
    /** Turns true when some of the borders couldn't be loaded. */
    failed?: boolean;
    children: Snippet;
    /** Below the last card, over the map: sources, for example. */
    after?: Snippet;
  } = $props();

  let root: HTMLElement;
  onMount(() => { setupScrolly(root, { ...map, data }).catch((e) => { console.error('map:', e); failed = true; }); });
</script>

<svelte:head>
  <!-- the first view's borders start loading with the page, not only once its scripts have run -->
  {#if data.length}<link rel="preload" href={data[0]} as="fetch" crossorigin="anonymous">{/if}
</svelte:head>

<div class="zoom-map {name}" bind:this={root}>
<div class="stage">
<!-- svelte-ignore a11y_no_interactive_element_to_noninteractive_role (a drawing, nothing to operate) -->
<canvas class="map" role="img" aria-label={label}></canvas></div>
<!-- the points on the overview; map.js puts each in its place -->
<nav class="points" aria-label="Jump to a place">{#each map.points ?? [] as { id, name } (id)}<a href="#{id}"><span>{name}</span></a>{/each}</nav>
<div class="status" aria-hidden="true"><div class="where"></div><div class="scale"><span></span><i></i></div></div>
<main>{@render children()}</main>
{#if after}<div class="after">{@render after()}</div>{/if}
<!-- in the bottom right corner of the window, except at the top of the page -->
<div class="corner"><a class="to-top" href="#top" aria-label="Back to the top"><span aria-hidden="true">↑</span><span class="words">Back to the top</span></a></div>
</div>
