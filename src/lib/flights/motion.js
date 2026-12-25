// @ts-nocheck: plain JS, not type-checked
// Movement the page starts by itself, and the visitor's reduced-motion setting. Shared by the tool
// (main.js) and the stories (scrolly.js).

/** The system's "reduce motion" setting; .matches follows it while the page is open. */
export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// The opening globe turns for this long, slowing to a stop over the last part. Movement that starts by
// itself and lasts more than 5 s needs a pause button (WCAG 2.2.2), so keep SPIN_MS below that.
const SPIN_MS = 4500, SPIN_SLOWING = 2000, SPIN_SPEED = 0.004; // degrees per ms

/** The opening globe's turn. step(ms, share) returns how many degrees to turn in this frame. */
export function createSpin() {
  let t = 0;
  return {
    restart() { t = 0; },
    step(ms, share = 1) {
      if (reducedMotion.matches || share <= 0 || t >= SPIN_MS) return 0;
      t += ms;
      // the clock runs in real time, but a slow frame never makes the globe jump
      return Math.min(64, ms) * SPIN_SPEED * share * Math.max(0, Math.min(1, (SPIN_MS - t) / SPIN_SLOWING));
    },
  };
}
