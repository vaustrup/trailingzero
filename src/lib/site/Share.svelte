<!--
  The site's share button and panel, the same in stories and tools: a link to copy, messengers and social
  media (their own share addresses: no scripts or tracking from them on this page), and the device's share
  sheet where the browser has one ("More…").

    <Share title="…" />                                   shares the page's address without query or #hash
    <Share title="…" url={() => location.href} />          shares whatever url() returns when the panel opens
    <Share … class="txt" align="right" />                  the button's class; the panel opens below, aligned to
                                                           the button's left (default) or right edge
    <Share … icon id="share-link" />                       share icon before the label; id for the button

  Styles: .tz-share in site.css.
-->
<script lang="ts">
  import { siBluesky, siReddit, siTelegram, siWhatsapp } from 'simple-icons'; // brand logos (Simple Icons, CC0)

  let {
    title,
    url = () => location.origin + location.pathname,
    label = 'Share',
    heading = 'Link to this page',
    class: cls = '',
    id = undefined,
    icon = false,
    align = 'left'
  }: {
    title: string; url?: () => string; label?: string; heading?: string;
    class?: string; id?: string; icon?: boolean; align?: 'left' | 'right';
  } = $props();

  const MAIL = 'M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm1 2.2V17h16V7.2l-8 5.3-8-5.3ZM5.6 7l6.4 4.2L18.4 7H5.6Z';
  const MORE = 'M18 16a3 3 0 0 0-2.2 1L8.9 13a3 3 0 0 0 0-2l6.9-4A3 3 0 1 0 15 5a3 3 0 0 0 .1.7L8.2 9.7a3 3 0 1 0 0 4.6l6.9 4A3 3 0 1 0 18 16Z';

  let open = $state(false), copied = $state(false), link = $state(''), said = $state('');
  let linkIn = $state<HTMLInputElement>();
  let panel = $state<HTMLElement>(), btn = $state<HTMLButtonElement>();
  const canNativeShare = typeof navigator !== 'undefined' && 'share' in navigator;

  function toggle() {
    if (!open) link = url(); // the link as it is now (a tool's current view, say)
    open = !open;
    copied = false; said = '';
  }
  // a click or tap anywhere outside the panel (and its button) closes it; so does Escape
  function outside(e: PointerEvent) {
    if (open && !panel?.contains(e.target as Node) && !btn?.contains(e.target as Node)) open = false;
  }
  function onkeydown(e: KeyboardEvent) {
    if (open && e.key === 'Escape') { open = false; btn?.focus(); }
  }

  const socials = $derived.by(() => {
    const u = encodeURIComponent(link), t = encodeURIComponent(title), tu = encodeURIComponent(`${title} ${link}`);
    return [
      { name: 'WhatsApp', path: siWhatsapp.path, hex: siWhatsapp.hex, href: `https://wa.me/?text=${tu}` },
      { name: 'Telegram', path: siTelegram.path, hex: siTelegram.hex, href: `https://t.me/share/url?url=${u}&text=${t}` },
      { name: 'Bluesky', path: siBluesky.path, hex: siBluesky.hex, href: `https://bsky.app/intent/compose?text=${tu}` },
      { name: 'Reddit', path: siReddit.path, hex: siReddit.hex, href: `https://www.reddit.com/submit?url=${u}&title=${t}` },
      { name: 'Email', path: MAIL, hex: '', href: `mailto:?subject=${t}&body=${u}` }
    ];
  });
  async function nativeShare() {
    try { await navigator.share({ title, url: link }); } catch { /* cancelled */ }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(link); copied = true; said = 'Link copied'; setTimeout(() => { copied = false; said = ''; }, 1500); }
    catch { linkIn?.select(); said = 'Copying is blocked here. The link is selected, so you can copy it yourself.'; }
  }
</script>

<svelte:window onpointerdown={outside} {onkeydown} />

<span class="tz-share">
  <button type="button" class={cls} {id} bind:this={btn} aria-label={icon ? label : undefined} aria-expanded={open} aria-haspopup="dialog" onclick={toggle}>
    {#if icon}<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/></svg><span>{label}</span>{:else}{label}{/if}
  </button>
  {#if open}
    <div class="tz-share-panel" class:right={align === 'right'} bind:this={panel} role="dialog" aria-label="Share">
      <label class="f">{heading}
        <span class="row"><input type="text" readonly value={link} bind:this={linkIn} onfocus={(e) => e.currentTarget.select()} />
        <button type="button" onclick={copy}>{copied ? 'Copied' : 'Copy'}</button></span>
      </label>
      <p class={said && !copied ? 'said' : 'tz-sr-only'} role="status">{said}</p>
      <div class="f">Share via
        <span class="soc">
          {#each socials as s (s.name)}
            <a href={s.href} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={s.path} fill={s.hex ? `#${s.hex}` : 'currentColor'} /></svg>{s.name}</a>
          {/each}
          {#if canNativeShare}<button type="button" onclick={nativeShare}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={MORE} fill="currentColor" /></svg>More…</button>{/if}
        </span>
      </div>
      <button type="button" class="close" aria-label="Close" onclick={() => (open = false)}>×</button>
    </div>
  {/if}
</span>
