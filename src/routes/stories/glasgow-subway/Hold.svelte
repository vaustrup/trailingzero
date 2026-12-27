<!--
  A button that works for as long as it is held down, by finger, mouse or keyboard. `on` hears true, then false.
  While `disabled` it does nothing but stays in reach of the keyboard, which would lose its place otherwise.
  `key` also works it from anywhere on the page (an arrow key, say), whenever `ready` says so.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  let { on, label, class: name = '', disabled = false, key, ready, children }: {
    on: (held: boolean) => void; label?: string; class?: string; disabled?: boolean; key?: string; ready?: () => boolean; children: Snippet;
  } = $props();

  let held = $state(false);
  function set(now: boolean, e?: Event) { e?.preventDefault(); if (now && disabled) return; held = now; on(now); }
  function down(e: PointerEvent & { currentTarget: HTMLButtonElement }) {
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
    set(true, e);
  }
  function keydown(e: KeyboardEvent) {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) set(true, e);
    else if (e.key === ' ') e.preventDefault();
  }
  const release = () => set(false);

  let keyed = false; // held down with `key`
  function pageDown(e: KeyboardEvent) {
    if (!key || e.key !== key) return;
    if (keyed) e.preventDefault(); // it repeats while held, which would scroll the page
    else if (!e.repeat && !disabled && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && ready?.()) { keyed = true; set(true, e); }
  }
  function pageUp(e?: KeyboardEvent) { if (keyed && (!e || e.key === key)) { keyed = false; set(false, e); } }
</script>

<svelte:window onkeydown={pageDown} onkeyup={pageUp} onblur={() => pageUp()} />

<button type="button" class="hold {name}" class:on={held} aria-disabled={disabled || undefined} aria-label={label} aria-keyshortcuts={key}
  onpointerdown={down} onpointerup={release} onpointercancel={release} onlostpointercapture={release} onblur={release}
  onkeydown={keydown} onkeyup={(e) => { if (e.key === ' ' || e.key === 'Enter') set(false, e); }}
  oncontextmenu={(e) => e.preventDefault()}>{@render children()}</button>
