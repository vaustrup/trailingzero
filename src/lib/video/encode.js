// @ts-nocheck: plain JS, from the flight globe
// Turns frames drawn on a canvas into an MP4 video or an animated GIF, entirely in the browser. Used by the flight
// globe and the zoom map. The encoders are in ../flights/vendor/ and only loaded when needed.
export const MP4_FPS = 30;
// The globe is mostly flat colour, so a low bitrate looks clean: ~1.6 Mbit/s for 1080×1080.
const MP4_BITS_PER_PIXEL = 0.045; // fallback when the browser can't encode at constant quality
// Constant quality (H.264 quantizer; lower = better). Simple, still frames then cost almost
// nothing, and moving frames get what they need: about a third of the size of a fixed bitrate.
const MP4_QUANTIZER = 32;
const MP4_KEYFRAME_S = 10;
// GIF pixels that changed by at most this much (per colour channel) keep the previous frame's colour.
const GIF_TOLERANCE = 4;

// Firefox says it supports constant quality, but ignores it and writes files several times too large. So this encodes the
// same noisy picture at a good and at a poor quality: only if the sizes differ clearly does the setting work.
async function quantizerWorks(codec) {
  const size = 256, canvas = new OffscreenCanvas(size, size), cx = canvas.getContext("2d"), sizes = [];
  for (let y = 0; y < size; y += 4) for (let x = 0; x < size; x += 4) { cx.fillStyle = `hsl(${(x * 37 + y * 91) % 360} 80% ${20 + ((x * 13 + y * 29) % 60)}%)`; cx.fillRect(x, y, 4, 4); }
  for (const quantizer of [15, 48]) {
    let bytes = 0;
    const encoder = new VideoEncoder({ output: (chunk) => { bytes += chunk.byteLength; }, error: () => {} });
    try {
      encoder.configure({ codec, width: size, height: size, framerate: MP4_FPS, bitrateMode: "quantizer" });
      const frame = new VideoFrame(canvas, { timestamp: 0 });
      encoder.encode(frame, { keyFrame: true, avc: { quantizer } });
      frame.close();
      await encoder.flush();
    } catch { return false; } finally { if (encoder.state !== "closed") encoder.close(); }
    sizes.push(bytes);
  }
  return sizes[1] > 0 && sizes[0] > sizes[1] * 1.5;
}

// Picks an H.264 profile the browser can encode at this size.
// Returns { codec, quantizer } (quantizer: constant quality is supported) or null.
async function pickAvcCodec(width, height) {
  if (typeof VideoEncoder === "undefined") return null;
  const ok = async (config) => {
    try { return (await VideoEncoder.isConfigSupported({ width, height, framerate: MP4_FPS, ...config })).supported; } catch { return false; }
  };
  for (const codec of ["avc1.640028", "avc1.4d0028", "avc1.42e028"]) {
    if ((await ok({ codec, bitrateMode: "quantizer" })) && (await quantizerWorks(codec))) return { codec, quantizer: true };
    if (await ok({ codec, bitrate: 8e6 })) return { codec, quantizer: false };
  }
  return null;
}

/** How this browser makes MP4 files of this size: "quality" (constant quality), "bitrate", or null if it can't. */
export async function mp4Mode(width, height) {
  const picked = await pickAvcCodec(width, height);
  return picked && (picked.quantizer ? "quality" : "bitrate");
}
/** MB per second of a moving picture in "bitrate" mode. */
export const bitrateMB = (width, height) => (width * height * MP4_FPS * MP4_BITS_PER_PIXEL) / 8e6;

// Yields to the browser between frames without the heavy throttling setTimeout gets in background tabs.
const yieldToBrowser = () =>
  globalThis.scheduler?.yield ? scheduler.yield() : new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });

/**
 * render(t) draws the picture for second t on the canvas. seconds: the whole length; for the last `endHold` of them the
 * picture stands still. gifDelayMs: time between GIF frames. onProgress(done, total). Returns a Blob.
 */
export async function encode({ canvas, ctx, width: W, height: H, format, seconds, endHold, gifDelayMs, render, onProgress, signal }) {
  const checkAbort = () => { if (signal?.aborted) throw new DOMException("Export cancelled", "AbortError"); };
  if (format === "gif") {
    const { GIFEncoder, quantize, applyPalette } = await import("../flights/vendor/gifenc.js");
    const moving = seconds - endHold;
    const total = Math.ceil((moving * 1000) / gifDelayMs) + 1;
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
      render(Math.min(moving, (i * gifDelayMs) / 1000));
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
      if (pending && changed === 0) pending.delay += gifDelayMs;
      else {
        flush();
        pending = { index, palette: [...palette, [0, 0, 0]], transparentIndex: T, delay: gifDelayMs };
      }
      onProgress?.(i + 1, total);
      await yieldToBrowser();
    }
    pending.delay += endHold * 1000; // pause on the overview before looping
    flush();
    gif.finish();
    return new Blob([gif.bytes()], { type: "image/gif" });
  }

  // MP4: WebCodecs H.264 + mp4-muxer
  const picked = await pickAvcCodec(W, H);
  if (!picked) throw new Error("This browser can't create MP4 videos. Try GIF, or a recent Chrome, Edge, Safari or Firefox.");
  const { Muxer, ArrayBufferTarget } = await import("../flights/vendor/mp4-muxer.js");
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
