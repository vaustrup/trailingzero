<script lang="ts">
  import { at } from '#lib/site/at.ts';
</script>

<footer class="tz-footer">
  <div class="tz-wrap tz-footer-in">
    <div>
      <a class="tz-footer-name" href={at('/')}>trailing<span class="tz-zero">zero</span></a>
      <p>Visualising Significant Figures.</p>
    </div>
    <nav aria-label="Footer">
      <a href={at('/stories/')}>Stories</a>
      <a href={at('/tools/')}>Tools</a>
      <a href={at('/privacy/')}>Privacy</a>
    </nav>
  </div>
</footer>
