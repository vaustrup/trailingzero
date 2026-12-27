<!--
  What the site records and stores. Keep it true: it has to change with the site, for example when src/lib/site/count.ts
  sends something else, a page loads something from another server, or a new setting is saved. A tool that saves something in the
  browser needs a note on its own page, like the one in src/routes/tools/travel/zoom-map/.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { optedOut, setOptedOut } from '#lib/site/count.ts';

  let off = $state(false);
  let failed = $state(false);
  onMount(() => { off = optedOut(); });
  function toggle() {
    failed = !setOptedOut(!off);
    off = optedOut();
  }
</script>

<svelte:head>
  <title>Privacy · trailingzero</title>
  <meta name="description" content="What trailingzero records about visitors and what it stores in your browser.">
</svelte:head>

<main class="tz-article">
  <header><h1>Privacy</h1></header>
  <section>
    <p>trailingzero has no adverts and no accounts. It doesn't use cookies, and I can't see who you are.</p>
  </section>
  <section>
    <h2>Visitor numbers</h2>
    <p>I count how often each page is opened, to see which stories and tools people like. For this I use
      <a href="https://www.goatcounter.com/">GoatCounter</a>, a small service based in Ireland that keeps its data in Finland and Germany.
      It counts the page, the site you came from, and your browser, operating system, screen width, language and country.
      These are only kept as totals.</p>
    <p>GoatCounter doesn't store your IP address. It keeps it in memory for up to eight hours, so that opening the same page twice
      isn't counted twice. The settings and journeys in the addresses of the tools are never sent. There is more in its
      <a href="https://www.goatcounter.com/help/privacy">privacy policy</a>.</p>
    <p class="choice"><button type="button" onclick={toggle}>{off ? 'Count my visits again' : "Don't count my visits"}</button>
      <span role="status">{failed ? "Your browser doesn't let this site remember your choice." : off ? "Your visits aren't counted in this browser." : ''}</span></p>
  </section>
  <section>
    <h2>Hosting</h2>
    <p>The site runs on GitHub Pages, and the latest football results are loaded from GitHub too. GitHub receives your IP address
      when you open a page and <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection">stores it for security purposes</a>.
      I can't see it. GitHub explains how it uses data in its
      <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">privacy statement</a>.</p>
  </section>
  <section>
    <h2>On your device</h2>
    <p>If you choose the light or dark theme, your browser remembers it for your next visit. If you ask not to be
      counted, it remembers that too. It also remembers that the logo animation has played until you close the tab.</p>
    <p>Some tools and games also save what they need to work in your browser.
      Tools that do this say so on their page. None of this is sent anywhere.</p>
  </section>
  <section>
    <h2>Contact</h2>
    <p>If you have a question about your data, write to <a href="mailto:info@trailingzero.net">info@trailingzero.net</a>.
      If you write to me, I use your address only to reply.</p>
  </section>
</main>

<style>
  .choice { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
  .choice button { font: 500 16px/1 var(--tz-font); color: var(--tz-ink); background: var(--tz-card); border: 1px solid var(--tz-line); border-radius: 8px; padding: 11px 16px; cursor: pointer; }
  .choice button:hover { color: var(--tz-accent-text); border-color: var(--tz-accent-text); }
  .choice button:focus-visible { outline: 2px solid var(--tz-focus); outline-offset: 2px; }
  .choice span { font: 15px/1.4 var(--tz-font); color: var(--tz-ink2); }
</style>
