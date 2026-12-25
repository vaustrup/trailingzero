// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Export the story as an MP4 video or animated GIF, entirely in the browser.
// Frames are rendered off-screen at a fixed size by stepping the story position over time
// (so the result doesn't depend on scrolling or machine speed). Flight details ride next to the
// marker (as on the page); a title and running distance sit at the top.
import { createGlobe, THEMES } from "./globe.js";
import { createStory } from "./story.js";
import { summarize, yearSpan, fmtKm, count } from "./flights.js";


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
const MP4_FPS = 30;
// The globe is mostly flat colour, so a low bitrate looks clean: ~1.6 Mbit/s for 1080×1080.
const MP4_BITS_PER_PIXEL = 0.045; // fallback when the browser can't encode at constant quality
// Constant quality (H.264 quantizer; lower = better). Simple, still frames then cost almost
// nothing, and moving frames get what they need: about a third of the size of a fixed bitrate.
const MP4_QUANTIZER = 32;
const MP4_KEYFRAME_S = 10;
// GIF pixels that changed by at most this much (per colour channel) keep the previous frame's colour.
const GIF_TOLERANCE = 4;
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

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// Rough file size per second per megapixel, measured on the sample journey (dark theme).
const MB_PER_MPX_SECOND = { mp4: 0.065, gif: 0.85 };
// The vintage themes' paper grain and extra lines compress less well (measured: 2.2 to 2.4 times the size).
const GRAIN_SIZE_FACTOR = 2.3;

/** Length and rough file size of the result for N flights at `secondsPerFlight`. */
export function estimate(N, secondsPerFlight, format, shape = "square", theme = "dark") {
  const tm = timing(secondsPerFlight);
  const seconds = tm.introS + N * secondsPerFlight + tm.outroS + END_HOLD_S;
  const fps = format === "gif" ? 1000 / tm.gifDelayMs : MP4_FPS;
  const [w, h] = (SHAPES[shape] ?? SHAPES.square)[format];
  // Twice the GIF frame rate costs roughly 1.6× per second (each frame changes less).
  const rate = format === "gif" && tm.gifDelayMs < 80 ? 1.6 : 1;
  const mb = seconds * ((w * h) / 1e6) * MB_PER_MPX_SECOND[format] * rate * (THEMES[theme]?.grain ? GRAIN_SIZE_FACTOR : 1);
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

// Picks an H.264 profile the browser can encode at this size.
// Returns { codec, quantizer } (quantizer: constant quality is supported) or null.
async function pickAvcCodec(width, height) {
  if (typeof VideoEncoder === "undefined") return null;
  const ok = async (config) => {
    try { return (await VideoEncoder.isConfigSupported({ width, height, framerate: MP4_FPS, ...config })).supported; } catch { return false; }
  };
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028"]) {
    if (await ok({ codec, bitrateMode: "quantizer" })) return { codec, quantizer: true };
    if (await ok({ codec, bitrate: 8e6 })) return { codec, quantizer: false };
  }
  return null;
}

/** Whether this browser can make MP4 files (WebCodecs H.264 encoding). */
export async function mp4Supported() {
  return (await pickAvcCodec(...SHAPES.portrait.mp4)) !== null;
}

// Yields to the browser between frames without the heavy throttling setTimeout gets in background tabs.
const yieldToBrowser = () =>
  globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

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

function drawOverlay(ctx, W, H, lay, colors, journey, flights, summary, st, p, hudFrom, show) {
  const { u, pad } = lay;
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
    fitFont(ctx, heading, 700, 34 * u, W - 2 * pad, font);
    haloText(ctx, heading, pad, H - pad - (sub ? 26 * u : 0), colors, u);
    if (sub) {
      ctx.font = `500 ${15 * u}px ${font}`;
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
    ].join(", ");
    fitFont(ctx, stats, 600, 15 * u, W - 2 * pad, font);
    haloText(ctx, stats, pad, H - pad, colors, u, colors.muted);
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
    drawOverlay(ctx, W, H, lay, colors, journey, flights, summary, st, p, story.firstAirportAt, show);
  }

  const checkAbort = () => { if (signal?.aborted) throw new DOMException("Export cancelled", "AbortError"); };
  const { seconds } = estimate(N, secondsPerFlight, format);

  if (format === "gif") {
    const { GIFEncoder, quantize, applyPalette } = await import("./vendor/gifenc.js");
    const moving = seconds - END_HOLD_S;
    const total = Math.ceil((moving * 1000) / tm.gifDelayMs) + 1;
    const gif = GIFEncoder();
    // Each frame is held back one step: if the next frame is identical (the camera is holding
    // still), its time is added to the held frame instead of storing the same picture again.
    // Only pixels that visibly changed are stored; the rest are transparent ("keep what's there"),
    // which compresses to almost nothing. Frames with no change at all just lengthen the previous
    // frame. Each frame is held back one step so its delay can still grow.
    let pending = null;
    const flush = () => {
      if (pending) gif.writeFrame(pending.index, W, H, { palette: pending.palette, delay: pending.delay, repeat: 0, transparent: true, transparentIndex: pending.transparentIndex, dispose: 1 });
    };
    const shown = new Int16Array(W * H * 3).fill(-999); // what the viewer currently sees
    for (let i = 0; i < total; i++) {
      checkAbort();
      render(Math.min(moving, (i * tm.gifDelayMs) / 1000));
      const { data } = ctx.getImageData(0, 0, W, H);
      const palette = quantize(data, 255); // the 256th entry is "transparent"
      const index = applyPalette(data, palette);
      const T = palette.length;
      let changed = 0;
      for (let p = 0, q = 0; p < index.length; p++, q += 3) {
        const c = palette[index[p]];
        if (Math.abs(c[0] - shown[q]) > GIF_TOLERANCE || Math.abs(c[1] - shown[q + 1]) > GIF_TOLERANCE || Math.abs(c[2] - shown[q + 2]) > GIF_TOLERANCE) {
          shown[q] = c[0]; shown[q + 1] = c[1]; shown[q + 2] = c[2];
          changed++;
        } else index[p] = T;
      }
      if (pending && changed === 0) pending.delay += tm.gifDelayMs;
      else {
        flush();
        pending = { index, palette: [...palette, [0, 0, 0]], transparentIndex: T, delay: tm.gifDelayMs };
      }
      onProgress?.(i + 1, total);
      await yieldToBrowser();
    }
    pending.delay += END_HOLD_S * 1000; // pause on the overview before looping
    flush();
    gif.finish();
    return new Blob([gif.bytes()], { type: "image/gif" });
  }

  // MP4: WebCodecs H.264 + mp4-muxer
  const picked = await pickAvcCodec(W, H);
  if (!picked) throw new Error("This browser can't create MP4 videos. Try GIF, or a recent Chrome, Edge, Safari or Firefox.");
  const { Muxer, ArrayBufferTarget } = await import("./vendor/mp4-muxer.js");
  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: "avc", width: W, height: H, frameRate: MP4_FPS },
    fastStart: "in-memory",
  });
  let encodeError = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { encodeError = e; },
  });
  const { codec, quantizer } = picked;
  encoder.configure({
    codec, width: W, height: H, framerate: MP4_FPS,
    ...(quantizer ? { bitrateMode: "quantizer" } : { bitrate: Math.round(W * H * MP4_FPS * MP4_BITS_PER_PIXEL) }),
  });
  const total = Math.round(seconds * MP4_FPS);
  try {
    for (let i = 0; i < total; i++) {
      checkAbort();
      if (encodeError) throw encodeError;
      render(i / MP4_FPS);
      const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / MP4_FPS), duration: Math.round(1e6 / MP4_FPS) });
      encoder.encode(frame, { keyFrame: i % (MP4_FPS * MP4_KEYFRAME_S) === 0, ...(quantizer ? { avc: { quantizer: MP4_QUANTIZER } } : {}) });
      frame.close();
      onProgress?.(i + 1, total);
      if (encoder.encodeQueueSize > 6) await new Promise((r) => encoder.addEventListener("dequeue", r, { once: true }));
      else await yieldToBrowser();
    }
    await encoder.flush();
    if (encodeError) throw encodeError;
  } finally {
    if (encoder.state !== "closed") encoder.close();
  }
  muxer.finalize();
  return new Blob([muxer.target.buffer], { type: "video/mp4" });
}
