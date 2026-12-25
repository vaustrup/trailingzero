<!--
  The flight globe (from the flight-globe project): plain JS in src/lib/flights/, started once the page has loaded.
  Its markup is in src/lib/flights/tool.html, its styles in src/lib/flights/tool.css.
-->
<script lang="ts">
  import { mount, onMount, unmount } from 'svelte';
  import Share from '#lib/site/Share.svelte';
  import '#lib/flights/tool.css';
  import markup from '#lib/flights/tool.html?raw';
  import { meta } from './meta';

  onMount(() => {
    import('#lib/flights/main.js').catch((e) => {
      console.error('flight globe:', e);
      const status = document.getElementById('status');
      if (status) status.textContent = "The globe couldn't be loaded. Check your connection and reload the page.";
    });
    // the site's share button, in the globe's toolbar: shares the journey on screen (its flights are in the address)
    const slot = document.getElementById('share-slot');
    const share = slot && mount(Share, { target: slot, props: { title: document.title, icon: true, id: 'share-link', heading: 'Link to these flights', url: () => location.href } });
    // How much of the site footer has scrolled into view (--tz-footer-in), so the globe's km counter and its
    // final summary card can move out of its way at the end of the page (see the styles below).
    const footer = document.querySelector<HTMLElement>('.tz-footer'), root = document.documentElement;
    if (!footer) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const footerTop = footer.getBoundingClientRect().top, footerIn = Math.max(0, innerHeight - footerTop);
      root.style.setProperty('--tz-footer-in', `${footerIn}px`);
      // The summary card (last step): once the footer comes in, keep the card between the globe's toolbar and
      // the footer. Measured each frame, so it works at any window height; if both don't fit, the top wins.
      const card = document.querySelector<HTMLElement>('.card.outro');
      if (!card) return;
      if (!footerIn) { card.style.translate = ''; return; }
      const r = card.getBoundingClientRect(), shift = parseFloat(card.style.translate) || 0;
      const top = r.top - shift, bottom = r.bottom - shift; // where it would be without the shift
      const bar = document.querySelector('.toolbar')?.getBoundingClientRect().bottom ?? 0;
      const minTop = Math.max(bar, document.querySelector('.tz-header')?.getBoundingClientRect().bottom ?? 0) + 14;
      let want = Math.min(footerIn, Math.max(0, footerTop - 14 - bottom)); // follow the footer down, not past it
      want = Math.max(want, minTop - top); // never under the toolbar
      card.style.translate = `0 ${Math.round(want)}px`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
    update();
    return () => {
      if (share) unmount(share);
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
      root.style.removeProperty('--tz-footer-in');
    };
  });
</script>

<svelte:head>
  <title>{meta.title} · trailingzero</title>
  <meta name="description" content={meta.summary}>
  <!-- the style chosen in the edit panel (src/lib/flights/style.js), set before first paint -->
  {@html `<script>{ const s = new URLSearchParams(location.search).get("style"); if (s === "modern" || s === "vintage") document.documentElement.classList.add(s); }<\/script>`}
</svelte:head>

{@html markup}

<style>
  /* The globe fills the window behind the page. The globe's own buttons and notices sit just below the
     site's sticky header. */
  :global(.toolbar) { top: calc(var(--tz-header-h) + 14px) !important; }
  :global(#problems) { top: calc(var(--tz-header-h) + 12px) !important; }
  @media (max-width: 899px) {
    :global(#hud) { top: calc(var(--tz-header-h) + 12px) !important; }
  }
  :global(.tz-footer) { margin-top: 0; }
  /* At the end of the page the footer scrolls in over the globe. The km counter (bottom right) rises with it,
     and the summary card is kept between the toolbar and the footer (in the script above). */
  @media (min-width: 900px) {
    :global(#hud) { bottom: calc(20px + var(--tz-footer-in, 0px)) !important; }
  }

  /* the header takes the globe page's background (tool.css --bg), a shade darker */
  :global(:root) { --tz-page-bg: var(--bg); }
  /* the share button and panel take the globe's colours (tool.css) too */
  :global(:root) { --tz-page-ink: var(--fg); --tz-page-ink2: var(--muted); --tz-page-line: var(--line); --tz-page-card: color-mix(in srgb, var(--bg), var(--fg) 3%); }
</style>
