// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Export the story as an MP4 video or animated GIF, entirely in the browser.
// Frames are rendered off-screen at a fixed size by stepping the story position over time
// (so the result doesn't depend on scrolling or machine speed). Flight details ride next to the
// marker (as on the page); a title and running distance sit at the top.
import { createGlobe, THEMES } from "./globe.js";
import { createStory } from "./story.js";
import { summarize, yearSpan, fmtKm, count } from "./flights.js";
import { bitrateMB, encode, MP4_FPS, mp4Mode as modeFor } from "../video/encode.js";
import { loadLogo } from "../video/logo.ts";


// Output sizes in pixels. GIF is kept small because GIF files grow very quickly with size.
// textScale sets text size relative to the frame (portrait is larger: it's watched full-screen on phones).
export const SHAPES = {
  square: { mp4: [1080, 1080], gif: [400, 400], textScale: (W, H) => W / 540 },
  portrait: { mp4: [1080, 1920], gif: [360, 640], textScale: (W, H) => W / 430 },
  landscape: { mp4: [1920, 1080], gif: [640, 360], textScale: (W, H) => H / 540 },
};

// Top bar for the title and counter, a strip at the bottom for the intro and closing text,
// and the globe in between.
function frameLayout(spec, W, H) {
  const u = spec.textScale(W, H);
  const pad = 22 * u;
  const top = 50 * u;
  const bottom = 70 * u;
  return { u, pad, top, globeBox: { x: 0, y: top, w: W, h: H - top - bottom } };
}
const END_HOLD_S = 1.5;  // pause on the final overview

// Timing for a speed. Very fast exports (under 1 s per flight) get a shorter intro and outro,
// and GIFs at 25 instead of 12.5 fps so each flight still has a dozen frames.
function timing(secondsPerFlight) {
  const quick = secondsPerFlight < 1;
  return {
    flightLabels: !quick,         // too quick to read: very fast exports show only the routes
    gifDelayMs: quick ? 40 : 80, // GIF delays are stored in 1/100 s
    introS: quick ? 1.0 : 1.6,     // intro: the whole globe, then one smooth move in to the first departure
    introHoldS: quick ? 0.3 : 0.4, // still frame at the start (the GIF/video thumbnail): globe and title
    outroS: quick ? 1.4 : 2.2,     // zoom out to the overview
  };
}

const OVERLAY = {
  dark: { fg: "#e8eef8", muted: "#a9b8cf", halo: "rgba(6, 10, 18, 0.85)" },
  light: { fg: "#142033", muted: "#44546b", halo: "rgba(255, 255, 255, 0.9)" },
};
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
// The text over the globe, in the same colours and type as the globe theme's own labels.
const overlayFor = (theme) => {
  const t = THEMES[theme];
  return OVERLAY[theme] ?? { fg: t.labelText, muted: t.labelMuted, halo: t.labelHalo, font: t.font };
};

/** How this browser makes MP4 files: "quality", "bitrate", or null if it can't (see ../video/encode.js). */
export const mp4Mode = () => modeFor(...SHAPES.portrait.mp4);

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Rough file size per second per megapixel, measured on the sample journey (dark theme).
const MB_PER_MPX_SECOND = { mp4: 0.065, gif: 0.85 };
// The vintage themes' paper grain and extra lines compress less well (measured: 2.2 to 2.4 times the size).
const GRAIN_SIZE_FACTOR = 2.3;

/** Length and rough file size of the result for N flights at `secondsPerFlight`. */
export function estimate(N, secondsPerFlight, format, shape = "square", theme = "dark", mode = "quality") {
  const tm = timing(secondsPerFlight);
  const seconds = tm.introS + N * secondsPerFlight + tm.outroS + END_HOLD_S;
  const fps = format === "gif" ? 1000 / tm.gifDelayMs : MP4_FPS;
  const [w, h] = (SHAPES[shape] ?? SHAPES.square)[format];
  // Twice the GIF frame rate costs roughly 1.6× per second (each frame changes less).
  const rate = format === "gif" && tm.gifDelayMs < 80 ? 1.6 : 1;
  const mb = format === "mp4" && mode === "bitrate" ? seconds * bitrateMB(w, h) : seconds * ((w * h) / 1e6) * MB_PER_MPX_SECOND[format] * rate * (THEMES[theme]?.grain ? GRAIN_SIZE_FACTOR : 1);
  return { seconds, frames: Math.round(seconds * fps), mb };
}

/** Story position for time t (seconds) into the export. */
function storyAt(t, N, spf) {
  const { introS, outroS } = timing(spf);
  if (t < introS) return { p: 0 };
  t -= introS;
  if (t < N * spf) return { p: 1 + t / spf };
  t -= N * spf;
  return { p: N + 1 + 0.999 * clamp01(t / outroS) };
}

// ---------- text overlay ----------

// Fits a single line by shrinking the font if needed.
function fitFont(ctx, text, weight, size, maxWidth, font = FONT) {
  let s = size;
  ctx.font = `${weight} ${s}px ${font}`;
  while (s > size * 0.6 && ctx.measureText(text).width > maxWidth) {
    s -= 1;
    ctx.font = `${weight} ${s}px ${font}`;
  }
}

// Text with a halo, like the labels on the globe: readable over land, sea and arcs without a box.
function haloText(ctx, str, x, y, colors, u, color = colors.fg) {
  ctx.lineJoin = "round";
  ctx.lineWidth = 4 * u;
  ctx.strokeStyle = colors.halo;
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawOverlay(ctx, W, H, lay, colors, journey, flights, summary, st, p, hudFrom, show, logo) {
  const { u, pad } = lay;
  // the site's logo, bottom right; the texts at the bottom left keep clear of it
  logo.draw(ctx, W - pad - logo.width, H - pad - logo.height);
  const room = W - 2 * pad - logo.width - 16 * u;
  const font = colors.font ?? FONT;
  const N = flights.length;
  const title = journey.title || "";
  const span = yearSpan(flights);

  // Top bar: running distance (right), fading in once as the first departure airport appears,
  // and, after the intro, the title (left). Each fades in once, so nothing in it blinks.
  ctx.save();
  ctx.textBaseline = "alphabetic";
  const hudAlpha = show.counter ? clamp01((p - hudFrom + 0.05) / 0.1) : 0;
  if (hudAlpha > 0) {
    ctx.globalAlpha = hudAlpha;
    ctx.textAlign = "right";
    ctx.font = `700 ${22 * u}px ${font}`;
    haloText(ctx, `${fmtKm(st.km)} km`, W - pad, pad + 20 * u, colors, u);
    ctx.font = `500 ${11 * u}px ${font}`;
    haloText(ctx, `${st.done} of ${count(N, "flight")}`, W - pad, pad + 36 * u, colors, u, colors.muted);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = "left";
  const titleAlpha = clamp01((p - 1) / 0.2);
  if (title && titleAlpha > 0) {
    ctx.globalAlpha = titleAlpha;
    fitFont(ctx, title, 600, 15 * u, W * 0.55, font);
    haloText(ctx, title, pad, pad + 20 * u, colors, u);
    ctx.globalAlpha = 1;
  }

  // Intro: the title, large, until the first flight sets off (one fade, at the start).
  const introAlpha = !show.intro ? 0 : p <= 0 ? 1 : 1 - clamp01((p - 1) / 0.2);
  if (introAlpha > 0) {
    ctx.globalAlpha = introAlpha;
    const heading = title || (span ? `Flights ${span}` : "Flights");
    const sub = show.summary ? `${count(N, "flight")}, ${count(summary.airports, "airport")}, ${fmtKm(summary.km)} km` : "";
    fitFont(ctx, heading, 700, 34 * u, room, font);
    haloText(ctx, heading, pad, H - pad - (sub ? 26 * u : 0), colors, u);
    if (sub) {
      fitFont(ctx, sub, 500, 15 * u, room, font);
      haloText(ctx, sub, pad, H - pad, colors, u, colors.muted);
    }
    ctx.globalAlpha = 1;
  }

  // Overview: the totals, fading in once.
  const outroAlpha = show.summary ? clamp01((p - (N + 1) - 0.1) / 0.2) : 0;
  if (outroAlpha > 0) {
    ctx.globalAlpha = outroAlpha;
    const stats = [
      count(summary.count, "flight"),
      count(summary.airports, "airport"),
      `${fmtKm(summary.km)} km`,
      `${(summary.km / 40075).toFixed(1)}× around the Earth`,
    ];
    ctx.font = `600 ${15 * u}px ${font}`;
    // on one line, or on two if that is too long
    const lines = ctx.measureText(stats.join(", ")).width <= room ? [stats.join(", ")] : [stats.slice(0, 2).join(", ") + ",", stats.slice(2).join(", ")];
    lines.forEach((line, i) => {
      fitFont(ctx, line, 600, 15 * u, room, font);
      haloText(ctx, line, pad, H - pad - (lines.length - 1 - i) * 20 * u, colors, u, colors.muted);
    });
  }
  ctx.restore();
}

// ---------- export ----------

/**
 * flights: resolved flights (resolveFlights), journey: { title }, worlds: { coarse, detailed? },
 * format: "mp4" | "gif", shape: key of SHAPES, theme: key of THEMES in globe.js.
 * onProgress(done, total) is called as frames are rendered. Returns a Blob.
 */
export async function exportJourney({ flights, journey, worlds, format, shape, theme, secondsPerFlight, onProgress, signal, show = { intro: true, summary: true, counter: true } }) {
  const spec = SHAPES[shape] ?? SHAPES.square;
  const [W, H] = spec[format];
  const lay = frameLayout(spec, W, H);
  const canvas = document.createElement("canvas");
  const globe = createGlobe(canvas, { frame: { width: W, height: H, globeBox: lay.globeBox, ui: lay.u * 0.9, readback: format === "gif", gridStrokes: format === "mp4" ? 2 : 1 } });
  globe.setTheme(theme);
  globe.setWorld(worlds.coarse);
  if (worlds.detailed) globe.setDetailedWorld(worlds.detailed);
  const story = createStory(globe, flights);
  const N = flights.length;
  const summary = summarize(flights);
  const colors = overlayFor(theme);
  const ctx = globe.ctx;
  const logo = await loadLogo({ height: 32 * lay.u, ink: colors.fg, halo: colors.halo });

  // Opening move: from the whole globe straight to the first departure in one continuous
  // zoom-and-pan. (The page zooms in, spins, then flies on as you scroll; played back as video
  // that reads as zoom, stop, pan.)
  const far = story.camera(0, 0).view;
  const firstDep = story.camera(story.firstAirportAt).view;
  const tm = timing(secondsPerFlight);
  const moveEnd = tm.introS + (story.firstAirportAt - 1) * secondsPerFlight;

  function render(t) {
    const { p } = storyAt(t, N, secondsPerFlight);
    let { view, frac } = story.camera(p);
    if (t < moveEnd) {
      const u = clamp01((t - tm.introHoldS) / (moveEnd - tm.introHoldS));
      view = globe.interpolateView(far, firstDep, (1 - Math.cos(Math.PI * u)) / 2);
      frac = 0;
    }
    const st = story.frameState(p, frac);
    globe.draw(view, st.arcs, st.airports, tm.flightLabels ? st.labels : [], lay.top);
    drawOverlay(ctx, W, H, lay, colors, journey, flights, summary, st, p, story.firstAirportAt, show, logo);
  }

  const { seconds } = estimate(N, secondsPerFlight, format);
  return encode({ canvas, ctx, width: W, height: H, format, seconds, endHold: END_HOLD_S, gifDelayMs: tm.gifDelayMs, render, onProgress, signal });

}
