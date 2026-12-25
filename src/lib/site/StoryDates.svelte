<!-- "Posted …", and "Updated …" when a later update date is set -->
<script lang="ts">
  import { fmtDate, type Story } from './content.ts';
  let { story }: { story: Story } = $props();
  const updated = $derived(story.updated && story.updated > story.date ? story.updated : null);
</script>

<p class="tz-dates">
  <span>Posted <time datetime={story.date}>{fmtDate(story.date)}</time></span>
  {#if updated}<span>Updated <time datetime={updated}>{fmtDate(updated)}</time></span>{/if}
</p>
