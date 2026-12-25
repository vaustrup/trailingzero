<!-- Category links above a list: "All" plus each category that has entries; the current one gets the ember dot. -->
<script lang="ts">
  import type { Category } from './categories.ts';
  import { at } from './at.ts';
  let { base, cats, current = '' }: { base: `/${string}`; cats: Category[]; current?: string } = $props();
</script>

<nav class="tz-cats" aria-label="Categories">
  <a href={at(base)} aria-current={current === '' ? 'page' : undefined}>All</a>
  {#each cats as c (c.slug)}<a href={at(`${base}${c.slug}/`)} aria-current={current === c.slug ? 'page' : undefined}>{c.name}</a>{/each}
</nav>
