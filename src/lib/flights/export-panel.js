// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// "Export" panel: saves the flights shown on the globe as an MP4 video or a GIF.
import { resolveFlights } from "./flights.js";
import { globeTheme } from "./style.js";

const $ = (id) => document.getElementById(id);

const slug = (s) => (s || "flights").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "flights";

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const fmtSize = (bytes) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.round(bytes / 1e3)} KB`);
const fmtDuration = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`);

/**
 * journey: { title, flights } as shown on the page
 * deps: { airports, show: { summary, counter }, worlds: { coarse, detailed: Promise } }
 */
export function setupExport(journey, deps) {
  const { flights, problems } = resolveFlights(journey.flights, deps.airports);
  if (!flights.length) return; // nothing to export: the button stays hidden

  const dialog = $("exporter"), openButton = $("export-open");
  const format = $("ex-format"), shape = $("ex-shape"), speed = $("ex-speed");
  const button = $("ex-start"), progress = $("ex-progress"), status = $("ex-status"), estimateEl = $("ex-estimate");
  let exporter = null; // loaded on first use, so the encoders don't slow down the page
  let running = null;  // AbortController while an export runs

  const load = async () => (exporter ??= await import("./export.js"));

  async function updateEstimate() {
    const m = await load().catch(() => null);
    if (!m) return;
    const { seconds, mb } = m.estimate(flights.length, +speed.value, format.value, shape.value, globeTheme(), mode);
    const size = mb < 1 ? "under 1 MB" : `roughly ${Math.round(mb)} MB`;
    estimateEl.textContent = `About ${fmtDuration(seconds)} long, ${size}`;
  }

  let checkedMp4 = false, mode = "quality";
  openButton.hidden = false;
  openButton.addEventListener("click", async () => {
    if (!running) status.textContent = "";
    dialog.showModal();
    // MP4 needs WebCodecs; check once and disable the option if missing.
    if (!checkedMp4) {
      checkedMp4 = true;
      const m = await load().catch(() => null);
      mode = m ? await m.mp4Mode() : null;
      if (m && !mode) {
        const opt = format.querySelector('option[value="mp4"]');
        opt.disabled = true;
        opt.textContent = "MP4 video (not supported in this browser)";
        format.value = "gif";
      }
    }
    updateEstimate();
  });
  for (const el of [format, shape, speed]) el.addEventListener("input", updateEstimate);
  // While an export runs the dialog stays open (Cancel stops it) and the page doesn't scroll.
  const closeButton = dialog.querySelector(".ed-close");
  const lock = (on) => {
    closeButton.disabled = on;
    for (const el of [format, shape, speed]) el.disabled = on;
    document.documentElement.classList.toggle("is-exporting", on);
  };
  dialog.addEventListener("cancel", (e) => { if (running) e.preventDefault(); }); // Escape
  // Browsers may close it anyway (Escape without a click since): open it again.
  dialog.addEventListener("close", () => { if (running) dialog.showModal(); });

  button.addEventListener("click", async () => {
    if (running) { running.abort(); return; }
    running = new AbortController();
    button.textContent = "Cancel";
    progress.hidden = false;
    progress.value = 0;
    status.textContent = "Preparing…";
    lock(true);
    const started = performance.now();
    try {
      const m = await load();
      const detailed = await Promise.race([deps.worlds.detailed.catch(() => null), new Promise((r) => setTimeout(() => r(null), 8000))]);
      const blob = await m.exportJourney({
        flights,
        journey,
        worlds: { coarse: deps.worlds.coarse, detailed },
        format: format.value,
        shape: shape.value,
        theme: globeTheme(),
        secondsPerFlight: +speed.value,
        show: deps.show,
        signal: running.signal,
        onProgress: (done, total) => {
          progress.value = done / total;
          status.textContent = `Rendering frame ${done} of ${total}…`;
        },
      });
      const name = `${slug(journey.title)}-${shape.value}.${format.value}`;
      download(blob, name);
      const secs = ((performance.now() - started) / 1000).toFixed(0);
      status.textContent = `Saved ${name} (${fmtSize(blob.size)}, made in ${secs} s).` +
        (problems.length ? ` ${problems.length} flight(s) with unknown airports were left out.` : "");
    } catch (err) {
      status.textContent = err.name === "AbortError" ? "Export cancelled." : `Export failed: ${err.message}`;
    } finally {
      running = null;
      button.textContent = "Export";
      progress.hidden = true;
      lock(false);
    }
  });
}
