<!--
  The numbers in a story's text and the list of sources they lead to:
    import Sources, { ref } from '#lib/site/Sources.svelte';
    …text{@render ref([1, 2])}.
    <Sources><li id="src-1">…</li> <li id="src-2">…</li>{#snippet more()}anything below the list{/snippet}</Sources>
  `wide` is for scroll stories: the full width of the page, in two columns. A story with colours of its own sets them in its
  styles, with `.tz-ref a` for the numbers and `.tz-sources` for the list.
-->
<script module lang="ts">
  export { ref };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import './sources.css';

  let { wide = false, children, more }: { wide?: boolean; children: Snippet; more?: Snippet } = $props();
</script>

{#snippet ref(n: number[])}<sup class="tz-ref">{#each n as i}<a href="#src-{i}" aria-label="Source {i}">[{i}]</a>{/each}</sup>{/snippet}

<div class="tz-sources" class:wide><h2>Sources</h2>
<ol>{@render children()}</ol>
{@render more?.()}</div>
