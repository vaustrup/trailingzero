// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// "Edit & share" panel: a list of flights to add, edit, delete or import, with a JSON view for
// power users, then "Show on globe" or "Copy share link".
import { shareUrl } from "./share.js";
import { NOTE_MAX, TITLE_MAX, charCount, normalizeJourney, fmtDate } from "./flights.js";
import { importFlights } from "./import.js";

const $ = (id) => document.getElementById(id);
const clone = (x) => JSON.parse(JSON.stringify(x));
const byDate = (a, b) => String(a.date ?? "").localeCompare(String(b.date ?? ""));

// The JSON view shows { "title": …, "flights": [ one flight per line ] }.
const pretty = ({ title = "", flights = [] }) =>
  `{\n  "title": ${JSON.stringify(title)},\n  "flights": [\n` +
  flights.map((f) => "    " + JSON.stringify(f)).join(",\n") +
  "\n  ]\n}";

function parseJourney(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    throw new Error(`That isn't valid JSON: ${err.message}`);
  }
  if (!Array.isArray(data) && (!data || typeof data !== "object" || !Array.isArray(data.flights))) {
    throw new Error('Expected { "title": "…", "flights": [ {…}, {…} ] } or just a list of flights.');
  }
  if (data.title != null && typeof data.title !== "string") throw new Error('"title" should be text in quotes.');
  const journey = normalizeJourney(data);
  journey.flights.forEach((f, i) => {
    if (!f || typeof f !== "object" || Array.isArray(f)) throw new Error(`Entry ${i + 1} should be an object like {"from": "LHR", "to": "JFK"}.`);
  });
  return journey;
}

// An endpoint is an airport code ("LHR") or an object { code?, name, lat, lon } for airports not in the list.
const epLabel = (ep) => (typeof ep === "string" ? ep : ep?.code || ep?.name || "?");

/** Checks a whole journey before sharing; returns an error message or "". */
function checkJourney(j, known) {
  if (j.title && charCount(j.title.trim()) > TITLE_MAX) return `The title is too long; the limit is ${TITLE_MAX} characters.`;
  if (!j.flights.length) return "Add at least one flight.";
  for (const [i, f] of j.flights.entries()) {
    const where = `Flight ${i + 1}${f.from && f.to ? ` (${epLabel(f.from)} → ${epLabel(f.to)})` : ""}`;
    if (!f.from || !f.to) return `${where} needs both "from" and "to".`;
    for (const ep of [f.from, f.to]) if (!known(ep)) return `${where}: ${epLabel(ep)} isn't in the airport list. Edit the flight to say where it is.`;
    if (f.km != null && !(typeof f.km === "number" && f.km >= 0 && f.km < 100000)) return `${where}: the distance should be a number of km.`;
    if (f.note != null && typeof f.note !== "string") return `${where}: the note should be text.`;
    const n = f.note ? charCount(f.note.trim()) : 0;
    if (n > NOTE_MAX) return `${where}: the note is ${n} characters; the limit is ${NOTE_MAX}.`;
  }
  return "";
}

// ---------- airport search ----------

// "Zürich" → "zurich", so searches and comparisons ignore accents and case.
const fold = (s) => (s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
// "Zürich" + "Zurich" → "Zürich"; "London Heathrow" + "London" → "London Heathrow"; else "Name, City".
const withCity = (name, city) => (city && !fold(name).includes(fold(city)) ? `${name}, ${city}` : name);

function makeSearch(airports) {
  let list = null;
  const build = () => Object.entries(airports).map(([code, a]) => ({
    code,
    icao: a.icao || "",
    name: a.name || "",
    city: a.city || "",
    country: a.country || "",
    size: a.size ?? 9,
    n: fold(a.name),
    c: fold(a.city),
  }));
  return (q) => {
    q = q.trim();
    if (!q) return [];
    const n = Object.keys(airports).length;
    if (list?.length !== n) list = build(); // first search, or the full airport list has arrived since
    const lq = fold(q), uq = q.toUpperCase();
    const wordStart = (s) => s.startsWith(lq) || s.includes(" " + lq) || s.includes("-" + lq) || s.includes("/" + lq);
    const scored = [];
    for (const a of list) {
      let s = 9;
      if (a.code === uq) s = 0;
      else if (a.icao === uq) s = 1;
      else if (a.c === lq) s = 2;
      else if (q.length <= 3 && a.code.startsWith(uq)) s = 3;
      else if (a.c.startsWith(lq)) s = 4;
      else if (a.n.startsWith(lq)) s = 5;
      else if (wordStart(a.c) || wordStart(a.n)) s = 6;
      else if (q.length >= 3 && (a.n.includes(lq) || a.c.includes(lq))) s = 7;
      if (s < 9) scored.push([s, a]);
    }
    scored.sort((x, y) => x[0] - y[0] || x[1].size - y[1].size || x[1].n.length - y[1].n.length);
    return scored.slice(0, 8).map((x) => x[1]);
  };
}

// ---------- the panel ----------

// loadAirports: fetches the full airport list into `airports`; called when the panel is opened.
export function setupEditor(journey, airports = {}, loadAirports = async () => {}) {
  const dialog = $("editor");
  const listEl = $("ed-list"), emptyEl = $("ed-empty"), countEl = $("ed-count");
  const titleEl = $("ed-title"), json = $("ed-json");
  const error = $("ed-error"), importInfo = $("ed-import-info");
  const tpl = $("fl-form-tpl");
  const search = makeSearch(airports);

  let draft = clone(normalizeJourney(journey));
  draft.flights.sort(byDate);
  let jsonMode = false;
  let form = null; // the open add/edit form: { el, index } (index -1 = new)

  // Airports defined inline anywhere in the draft can be used by bare code elsewhere.
  const inlineAirports = () => {
    const m = {};
    for (const f of draft.flights) for (const ep of [f.from, f.to]) {
      if (ep && typeof ep === "object" && ep.code && ep.lat != null && ep.lon != null) m[String(ep.code).toUpperCase()] = ep;
    }
    return m;
  };
  const known = (ep, inline = inlineAirports()) => {
    if (typeof ep === "string") return !!(airports[ep.toUpperCase()] || inline[ep.toUpperCase()]);
    if (ep && typeof ep === "object") return (ep.lat != null && ep.lon != null) || !!(ep.code && (airports[ep.code.toUpperCase()] || inline[ep.code.toUpperCase()]));
    return false;
  };
  const placeName = (ep) => {
    if (ep && typeof ep === "object") return ep.name || ep.code || "";
    const a = airports[String(ep).toUpperCase()];
    if (!a) return "";
    return withCity(a.name, a.city);
  };

  // ---- list ----

  function render() {
    closeForm();
    titleEl.value = draft.title ?? "";
    listEl.innerHTML = "";
    const inline = inlineAirports();
    draft.flights.forEach((f, i) => {
      const li = document.createElement("li");
      li.className = "fl-row";
      const ok = known(f.from, inline) && known(f.to, inline);
      if (!ok) li.classList.add("fl-bad");
      const main = document.createElement("div");
      main.className = "fl-main";
      const top = document.createElement("div");
      top.className = "fl-top";
      top.innerHTML = `<b></b><span class="fl-date"></span><span class="fl-no"></span>`;
      top.children[0].textContent = `${epLabel(f.from)} → ${epLabel(f.to)}`;
      top.children[1].textContent = f.date ? fmtDate(f.date) : "no date";
      top.children[2].textContent = [f.flight, f.airline].filter(Boolean).join(", ");
      const sub = document.createElement("div");
      sub.className = "fl-sub";
      sub.textContent = ok
        ? [`${placeName(f.from) || epLabel(f.from)} → ${placeName(f.to) || epLabel(f.to)}`, f.note].filter(Boolean).join(" — ")
        : "Unknown airport: edit to say where it is.";
      main.append(top, sub);
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "ed-small";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => openForm(i, li));
      const del = document.createElement("button");
      del.type = "button";
      del.className = "ed-small fl-del";
      del.setAttribute("aria-label", `Delete ${epLabel(f.from)} → ${epLabel(f.to)}`);
      del.textContent = "×";
      del.addEventListener("click", () => {
        draft.flights.splice(i, 1);
        render();
        // the button is gone: keep the keyboard in the list
        (listEl.querySelectorAll(".fl-del")[Math.min(i, draft.flights.length - 1)] ?? $("ed-add")).focus();
      });
      li.append(main, edit, del);
      listEl.append(li);
    });
    const n = draft.flights.length;
    countEl.textContent = `${n.toLocaleString()} ${n === 1 ? "flight" : "flights"}`;
    emptyEl.hidden = n > 0;
    $("ed-clear").hidden = n === 0;
  }

  titleEl.addEventListener("input", () => { draft.title = titleEl.value; });

  // ---- add / edit form ----

  function closeForm() {
    form?.el.remove();
    form = null;
  }

  /** Back to a flight's Edit button once its form has closed (or to "Add flight"). */
  const focusRow = (i) => (listEl.children[i]?.querySelector("button") ?? $("ed-add")).focus();

  function openForm(index, afterEl) {
    closeForm();
    error.textContent = "";
    const f = index >= 0 ? draft.flights[index] : {};
    const el = tpl.content.firstElementChild.cloneNode(true);
    const field = (name) => el.querySelector(`[name="${name}"]`);
    form = { el, index };

    field("date").value = f.date ?? (draft.flights.at(-1)?.date ?? "");
    field("flight").value = f.flight ?? "";
    field("airline").value = f.airline ?? "";
    field("km").value = typeof f.km === "number" ? f.km : "";
    field("note").value = f.note ?? "";
    const noteCount = el.querySelector(".fl-note-count");
    const updateNote = () => {
      const n = charCount(field("note").value.trim());
      noteCount.textContent = n ? `${n}/${NOTE_MAX}` : "";
      noteCount.classList.toggle("over", n > NOTE_MAX);
    };
    field("note").addEventListener("input", updateNote);
    updateNote();

    // A new flight starts where the last one landed.
    for (const side of ["from", "to"]) setupAirportField(el, side, f[side] ?? (index < 0 && side === "from" ? draft.flights.at(-1)?.to : null));

    el.querySelector('[data-act="cancel"]').addEventListener("click", () => { closeForm(); focusRow(index); });
    el.querySelector('[data-act="save"]').addEventListener("click", () => saveForm());
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && !e.target.closest(".fl-airport")) { e.preventDefault(); saveForm(); }
    });

    if (afterEl) afterEl.after(el); else listEl.parentElement.prepend(el);
    el.scrollIntoView({ block: "nearest" });
    (index >= 0 ? field("date") : el.querySelector(`[name="${field("from").value ? "to" : "from"}"]`)).focus();
  }

  // From/To: type a code, city or airport name and pick from the suggestions. Anything not in the
  // list opens fields for its name and position.
  function setupAirportField(el, side, ep) {
    const input = el.querySelector(`[name="${side}"]`);
    const picked = input.parentElement.querySelector(".fl-picked");
    const box = input.parentElement.querySelector(".fl-suggest");
    const custom = el.querySelector(`.fl-custom[data-for="${side}"]`);
    const cf = (k) => custom.querySelector(`[name="${side}-${k}"]`);
    let options = [], active = -1;

    if (ep && typeof ep === "object") {
      input.value = ep.code ?? ep.name ?? "";
      if (ep.lat != null) { cf("name").value = ep.name ?? ""; cf("lat").value = ep.lat; cf("lon").value = ep.lon; }
    } else if (ep) input.value = ep;
    const ownCode = ep && typeof ep === "object" && ep.lat != null ? String(ep.code ?? "").toUpperCase() : "";

    const refresh = () => {
      const v = input.value.trim();
      const code = v.toUpperCase();
      if (!v) { picked.textContent = ""; custom.hidden = true; return; }
      if (airports[code]) { picked.textContent = placeName(code); custom.hidden = true; return; }
      const inline = inlineAirports();
      if (inline[code] && code !== ownCode) { picked.textContent = inline[code].name ?? ""; custom.hidden = true; return; }
      picked.textContent = "";
      custom.hidden = false;
      if (!cf("name").value && v.length > 4) cf("name").value = v;
    };
    const show = () => {
      box.innerHTML = "";
      options.forEach((a, i) => {
        const li = document.createElement("li");
        li.setAttribute("role", "option");
        li.id = `${box.id}-${i}`;
        li.setAttribute("aria-selected", String(i === active));
        li.className = i === active ? "active" : "";
        li.innerHTML = `<b></b><span></span>`;
        li.children[0].textContent = a.code;
        li.children[1].textContent = `${withCity(a.name, a.city)}, ${a.country}`;
        li.addEventListener("mousedown", (e) => { e.preventDefault(); choose(a); });
        box.append(li);
      });
      box.hidden = !options.length;
      input.setAttribute("aria-expanded", String(!box.hidden));
      if (active >= 0 && !box.hidden) input.setAttribute("aria-activedescendant", `${box.id}-${active}`);
      else input.removeAttribute("aria-activedescendant");
    };
    const choose = (a) => {
      input.value = a.code;
      options = []; active = -1;
      show();
      refresh();
      el.querySelector(side === "from" ? '[name="to"]' : '[name="flight"]')?.focus();
    };
    input.addEventListener("input", () => {
      options = search(input.value);
      active = options.length ? 0 : -1;
      show();
      picked.textContent = "";
    });
    input.addEventListener("keydown", (e) => {
      if (box.hidden) return;
      if (e.key === "ArrowDown") { active = (active + 1) % options.length; show(); e.preventDefault(); }
      else if (e.key === "ArrowUp") { active = (active - 1 + options.length) % options.length; show(); e.preventDefault(); }
      else if (e.key === "Enter" && active >= 0) { choose(options[active]); e.preventDefault(); }
      else if (e.key === "Escape") { options = []; show(); e.preventDefault(); e.stopPropagation(); }
    });
    input.addEventListener("blur", () => { options = []; show(); refresh(); });
    refresh();
  }

  function readEndpoint(el, side) {
    const v = el.querySelector(`[name="${side}"]`).value.trim();
    if (!v) return { err: `Choose the ${side === "from" ? "departure" : "arrival"} airport.` };
    const code = v.toUpperCase();
    if (airports[code]) return { ep: code };
    const custom = el.querySelector(`.fl-custom[data-for="${side}"]`);
    const cf = (k) => custom.querySelector(`[name="${side}-${k}"]`).value.trim();
    const lat = cf("lat"), lon = cf("lon");
    if (custom.hidden && inlineAirports()[code]) return { ep: code };
    const la = +lat, lo = +lon;
    if (lat === "" || lon === "" || !(la >= -90 && la <= 90) || !(lo >= -180 && lo <= 180)) {
      return { err: `${v} isn't in the airport list: give its latitude and longitude (e.g. from its Wikipedia page).` };
    }
    const ep = { name: cf("name") || v, lat: la, lon: lo };
    if (/^[A-Z0-9]{3,4}$/.test(code)) ep.code = code;
    return { ep: ep.code ? { code: ep.code, name: ep.name, lat: la, lon: lo } : ep };
  }

  function saveForm() {
    const { el, index } = form;
    const msg = el.querySelector(".fl-error");
    const field = (name) => el.querySelector(`[name="${name}"]`).value.trim();
    const from = readEndpoint(el, "from"), to = readEndpoint(el, "to");
    const err = from.err || to.err ||
      (field("km") !== "" && !(+field("km") >= 0 && +field("km") < 100000) ? "The distance should be a number of km." : "") ||
      (charCount(field("note")) > NOTE_MAX ? `The note is too long; the limit is ${NOTE_MAX} characters.` : "");
    if (err) { msg.textContent = err; return; }

    // Keep any fields this form doesn't show (e.g. added in the JSON view).
    const f = index >= 0 ? { ...draft.flights[index] } : {};
    const set = (k, v) => { if (v === "" || v == null) delete f[k]; else f[k] = v; };
    set("date", field("date"));
    f.from = from.ep;
    f.to = to.ep;
    set("flight", field("flight").replace(/\s+/g, "").toUpperCase());
    set("airline", field("airline"));
    set("km", field("km") === "" ? null : Math.round(+field("km")));
    set("note", field("note"));
    // Key order as in flights.json.
    const ordered = Object.fromEntries(["date", "from", "to", "flight", "airline", "km", "note"].filter((k) => k in f).map((k) => [k, f[k]]));
    const out = { ...ordered, ...f };
    if (index >= 0) draft.flights[index] = out; else draft.flights.push(out);
    draft.flights.sort(byDate);
    render();
    focusRow(draft.flights.indexOf(out));
  }

  $("ed-add").addEventListener("click", () => {
    if (jsonMode && !leaveJson()) return;
    openForm(-1, null);
  });

  // ---- clear all: empties the list (the title stays), with a way back ----
  $("ed-clear").addEventListener("click", () => {
    if (jsonMode && !leaveJson()) return;
    const before = draft.flights;
    if (!before.length) return;
    draft.flights = [];
    render();
    importInfo.innerHTML = "";
    const msg = document.createElement("span");
    const n = before.length;
    msg.textContent = `Removed ${n.toLocaleString()} ${n === 1 ? "flight" : "flights"}. `;
    const back = document.createElement("button");
    back.type = "button";
    back.className = "ed-small";
    back.textContent = "Undo";
    back.addEventListener("click", () => {
      draft.flights = before;
      render();
      importInfo.innerHTML = "";
    });
    const actions = document.createElement("div");
    actions.className = "ed-inline-actions"; // as after an import: compact buttons, not full width
    actions.append(back);
    importInfo.append(msg, actions);
  });

  // ---- import ----

  const fileInput = $("ed-file");
  $("ed-import").addEventListener("click", () => {
    if (jsonMode && !leaveJson()) return;
    fileInput.value = "";
    fileInput.click();
  });
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    if (file) importText(await file.text(), file.name);
  });

  function importText(text, name) {
    importInfo.innerHTML = "";
    let result;
    try {
      result = importFlights(text, airports);
    } catch (err) {
      importInfo.textContent = `Couldn't import ${name}: ${err.message}`;
      return;
    }
    const key = (f) => [f.date ?? "", epLabel(f.from), epLabel(f.to), f.flight ?? ""].join("|").toUpperCase();
    const have = new Set(draft.flights.map(key));
    const added = [];
    let dupes = 0;
    for (const f of result.flights) {
      if (f.note && charCount(f.note) > NOTE_MAX) f.note = [...f.note].slice(0, NOTE_MAX - 1).join("").trimEnd() + "…";
      if (have.has(key(f))) { dupes++; continue; }
      have.add(key(f));
      added.push(f);
    }
    const before = clone(draft.flights);
    draft.flights.push(...added);
    draft.flights.sort(byDate);
    render();

    const say = (text, cls) => {
      const p = document.createElement("span");
      p.textContent = text;
      if (cls) p.className = cls;
      importInfo.append(p);
    };
    say(`Imported ${added.length.toLocaleString()} ${added.length === 1 ? "flight" : "flights"} from ${name}.` +
      (dupes ? ` ${dupes} ${dupes === 1 ? "was" : "were"} already in your list.` : ""));
    if (result.skipped.length) {
      const shown = result.skipped.slice(0, 5).map((s) => `row ${s.row} (${s.reason})`).join("; ");
      say(`Skipped ${result.skipped.length}: ${shown}${result.skipped.length > 5 ? "; …" : ""}.`, "ed-warn");
    }
    say(`Columns used: ${Object.entries(result.columns).map(([k, v]) => `${k} = “${v}”`).join(", ")}.`);

    const actions = document.createElement("div");
    actions.className = "ed-inline-actions";
    const button = (label, onClick) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "ed-small";
      b.textContent = label;
      b.addEventListener("click", onClick);
      actions.append(b);
      return b;
    };
    if (before.length && added.length) {
      const only = button("Keep only the imported flights", () => {
        draft.flights = clone(added).sort(byDate);
        render();
        only.remove();
      });
    }
    button("Undo import", () => {
      draft.flights = before;
      render();
      importInfo.innerHTML = "";
    });
    importInfo.append(actions);
  }

  // ---- JSON view ----

  const modeBtn = $("ed-mode");
  function enterJson() {
    closeForm();
    json.value = pretty(draft);
    $("ed-list-view").hidden = true;
    $("ed-json-view").hidden = false;
    modeBtn.textContent = "Back to list";
    jsonMode = true;
  }
  // Reads the JSON back into the draft; false (with an error shown) if it doesn't parse.
  function leaveJson() {
    try {
      draft = parseJourney(json.value);
    } catch (err) {
      error.textContent = err.message;
      return false;
    }
    error.textContent = "";
    draft.flights.sort(byDate);
    $("ed-list-view").hidden = false;
    $("ed-json-view").hidden = true;
    modeBtn.textContent = "Edit as JSON";
    jsonMode = false;
    render();
    return true;
  }
  modeBtn.addEventListener("click", () => (jsonMode ? leaveJson() : enterJson()));

  // ---- open, show, share ----

  const openBtn = $("edit-open"), openText = openBtn.querySelector("span");
  // Start loading as soon as someone reaches for the button.
  for (const type of ["pointerenter", "focus"]) openBtn.addEventListener(type, () => { loadAirports().catch(() => {}); });
  let opening = false;
  openBtn.addEventListener("click", async () => {
    if (opening) return;
    opening = true;
    const text = openText.textContent;
    const slow = setTimeout(() => { openText.textContent = "Loading…"; openBtn.setAttribute("aria-busy", "true"); }, 250);
    let msg = "";
    try { await loadAirports(); }
    catch { msg = "The airport list couldn't be loaded, so some airports won't be found. Close this panel and open it again to retry."; }
    clearTimeout(slow);
    openText.textContent = text;
    openBtn.removeAttribute("aria-busy");
    opening = false;
    if (!jsonMode) render();
    error.textContent = msg;
    dialog.showModal();
  });

  // The journey to show or share, or null (with an error shown).
  const read = () => {
    error.textContent = "";
    if (jsonMode) {
      try { draft = parseJourney(json.value); } catch (err) { error.textContent = err.message; return null; }
    }
    const j = { title: (draft.title ?? "").trim(), flights: draft.flights };
    const inline = inlineAirports();
    const msg = checkJourney(j, (ep) => known(ep, inline));
    if (msg) { error.textContent = msg; return null; }
    return j;
  };

  $("ed-show").addEventListener("click", async () => {
    const j = read();
    if (!j) return;
    const url = new URL(await shareUrl(j));
    if (url.hash === location.hash) location.reload();
    else location.hash = url.hash; // the page reloads itself on a new journey
  });


  // Dropping a file anywhere on the panel imports it too.
  dialog.addEventListener("dragover", (e) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); });
  dialog.addEventListener("drop", async (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file) return;
    e.preventDefault();
    if (jsonMode && !leaveJson()) return;
    importText(await file.text(), file.name);
  });

  render();
}
