// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Reads flight-log exports (CSV or similar) into journey flights: { date, from, to, flight, airline, note }.
// Columns are recognised by their header names, so one reader covers myFlightradar24, OpenFlights,
// Flighty, myflight.life and most other logbooks that export a table with a header row.

const norm = (h) => h.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "");

// Header names per field, best match first (compared after norm()).
const COLUMNS = {
  date: ["date", "flightdate", "departuredate", "depdate", "datelocal", "day", "datum", "fecha", "data"],
  from: ["from", "origin", "fromairport", "originairport", "departureairport", "depairport", "fromiata", "origincode", "departureiata", "depiata", "dep", "departure", "src", "source", "von", "abflug", "start", "abflughafen", "de", "origen", "depart"],
  to: ["to", "destination", "toairport", "destinationairport", "arrivalairport", "arrairport", "toiata", "destinationcode", "arrivaliata", "arriata", "arr", "arrival", "dest", "dst", "nach", "ankunft", "ziel", "zielflughafen", "a", "destino", "arrivee"],
  flight: ["flightnumber", "flightno", "flightnum", "flight", "flightcode", "number", "flugnummer", "flug", "vuelo", "vol"],
  airline: ["airline", "airlinename", "carrier", "operator", "operatingairline", "fluggesellschaft", "airlinecompany", "aerolinea", "compagnie"],
  note: ["note", "notes", "comment", "comments", "remarks", "memo", "description", "notiz", "bemerkung", "kommentar"],
};
// When there's no date column, a departure timestamp works (e.g. Flighty's "Gate Departure (Scheduled)").
const DATE_FALLBACK = /depart|takeoff|scheduled|std|out/;
// Departure time: only used to order flights on the same day, never kept.
const TIME_COLUMNS = ["deptime", "departuretime", "scheduleddeparture", "gatedeparturescheduled", "gatedepartureactual",
  "takeofftime", "takeoffscheduled", "std", "etd", "atd", "time", "abflugzeit", "horasalida"];

/** "12:10", "12:10:00", "9:05 PM", "2025-01-01T10:00" → minutes after midnight, or null. */
function parseTime(v) {
  const m = v?.match(/(?:^|[T\s])(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp][Mm])?/);
  if (!m) return null;
  let h = +m[1];
  if (m[3]) h = (h % 12) + (/p/i.test(m[3]) ? 12 : 0);
  return h < 24 && +m[2] < 60 ? h * 60 + +m[2] : null;
}

/**
 * Same-day flights without times: order them so each leaves from where the previous one landed
 * (LHR→FRA, FRA→JFK), whatever order the file lists them in. Falls back to file order.
 */
function chainDay(day) {
  if (day.length < 2) return day;
  const left = [...day];
  const out = [];
  // Start with a flight whose departure isn't another flight's arrival.
  let i = left.findIndex((f) => !left.some((g) => g !== f && g.to === f.from));
  if (i < 0) i = 0;
  while (left.length) {
    const [f] = left.splice(i, 1);
    out.push(f);
    i = left.findIndex((g) => g.from === f.to);
    if (i < 0) i = left.findIndex((g) => !left.some((h) => h !== g && h.to === g.from));
    if (i < 0) i = 0;
  }
  return out;
}

/** Minimal CSV parser: quoted fields, "" escapes, any single-character delimiter. */
function parseDelimited(text, delim) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; } else quoted = false;
      } else field += c;
    } else if (c === '"' && field === "") quoted = true;
    else if (c === delim) { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.map((r) => r.map((f) => f.trim())).filter((r) => r.some((f) => f));
}

function detectDelimiter(firstLine) {
  const counts = [",", ";", "\t", "|"].map((d) => [d, firstLine.split(d).length]);
  return counts.sort((a, b) => b[1] - a[1])[0][0];
}

// ---------- values ----------

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const iso = (y, m, d) => (m >= 1 && m <= 12 && d >= 1 && d <= 31 && y > 1900 ? `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null);

/** Dates like 2024-10-12, 2024-10-12T10:00, 12/10/2024, 12.10.2024, 12 Oct 2024. dayFirst decides xx/yy/zzzz. */
function parseDate(v, dayFirst) {
  if (!v) return null;
  let m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = v.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (m) {
    const y = +m[3] < 100 ? 2000 + +m[3] : +m[3];
    const dotted = v[m[1].length] === "."; // 12.10.2024 is always day first
    return dayFirst || dotted ? iso(y, +m[2], +m[1]) : iso(y, +m[1], +m[2]);
  }
  m = v.match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})/);
  if (m && MONTHS[m[2].toLowerCase()]) return iso(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  m = v.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && MONTHS[m[1].toLowerCase()]) return iso(+m[3], MONTHS[m[1].toLowerCase()], +m[2]);
  const t = Date.parse(v);
  if (!isNaN(t)) { const d = new Date(t); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  return null;
}

// Slash dates are ambiguous; decide for the whole file: day first if any first number is above 12.
function guessDayFirst(values) {
  let dayFirst = 0, monthFirst = 0;
  for (const v of values) {
    const m = v?.match(/^(\d{1,2})\/(\d{1,2})\/\d{2,4}/);
    if (!m) continue;
    if (+m[1] > 12) dayFirst++;
    if (+m[2] > 12) monthFirst++;
  }
  return dayFirst >= monthFirst; // ties (all ≤ 12): day first, as most of the world writes it
}

/** "Amsterdam / Schiphol (AMS/EHAM)", "AMS", "EHAM", "(AMS)" → IATA code, or null. */
export function makeAirportFinder(airports) {
  let byIcao = null;
  const icao = (c) => {
    if (!byIcao) {
      byIcao = {};
      for (const [code, a] of Object.entries(airports)) if (a.icao) byIcao[a.icao] = code;
    }
    return byIcao[c] ?? null;
  };
  const one = (c) => {
    c = c.toUpperCase();
    if (c.length === 3 && airports[c]) return c;
    if (c.length === 4) return icao(c);
    return null;
  };
  return (v) => {
    if (!v) return null;
    const bracket = v.match(/\(([A-Za-z0-9]{3,4})(?:\s*\/\s*([A-Za-z0-9]{3,4}))?\)\s*$/);
    if (bracket) return one(bracket[1]) ?? (bracket[2] ? one(bracket[2]) : null);
    const bare = v.match(/^([A-Za-z0-9]{3,4})$/);
    if (bare) return one(bare[1]);
    const lead = v.match(/^([A-Z]{3})\b/); // "LHR - London Heathrow"
    if (lead) return one(lead[1]);
    return null;
  };
}

const cleanFlight = (v) => v.replace(/\s+/g, "").toUpperCase();
// "Delta Air Lines (DL/DAL)" → "Delta Air Lines"; a bare code ("DL") is dropped: the flight number says it.
const cleanAirline = (v) => {
  const name = v.replace(/\s*\([^)]*\)\s*$/, "").trim();
  return /^[A-Z0-9]{2,3}$/.test(name) ? "" : name;
};

// ---------- whole file ----------

/**
 * Returns { flights, skipped: [{ row, reason }], columns } or throws with a readable message.
 * `airports` is the loaded airport list (keyed by IATA code).
 */
export function importFlights(text, airports) {
  text = text.replace(/^﻿/, "");
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const rows = parseDelimited(text, detectDelimiter(firstLine));
  if (rows.length < 2) throw new Error("That file has no rows of flights.");
  const [header, ...body] = rows;
  const names = header.map(norm);
  const findAirport = makeAirportFinder(airports);

  // How well a column's values fit, over the first rows.
  const sample = body.slice(0, 50);
  const share = (i, test) => sample.filter((r) => test(r[i] ?? "")).length / Math.max(1, sample.length);

  const pick = (field, fits) => {
    for (const want of COLUMNS[field]) {
      const i = names.indexOf(want);
      if (i >= 0 && (!fits || share(i, fits) >= 0.5)) return i;
    }
    return -1;
  };
  const isAirport = (v) => !!findAirport(v);
  const isDate = (v) => !!(parseDate(v, true) || parseDate(v, false));

  const col = {
    date: pick("date", isDate),
    from: pick("from", isAirport),
    to: pick("to", isAirport),
    flight: pick("flight"),
    airline: pick("airline"),
    note: pick("note"),
    time: -1,
  };
  for (const want of TIME_COLUMNS) {
    const i = names.indexOf(want);
    if (i >= 0 && share(i, (v) => parseTime(v) != null) >= 0.5) { col.time = i; break; }
  }
  if (col.date < 0) col.date = names.findIndex((n, i) => DATE_FALLBACK.test(n) && share(i, isDate) >= 0.5);
  if (col.from === col.to) col.to = -1;
  // Unknown header names: the first two columns that hold airports are departure and arrival.
  if (col.from < 0 || col.to < 0) {
    const airportCols = names.map((_, i) => i).filter((i) => share(i, isAirport) >= 0.5);
    if (airportCols.length >= 2) [col.from, col.to] = airportCols;
  }
  if (col.from < 0 || col.to < 0) {
    throw new Error(`Couldn't find the departure and arrival columns. The file's columns are: ${header.join(", ")}.`);
  }

  const dayFirst = col.date >= 0 ? guessDayFirst(body.map((r) => r[col.date])) : true;
  const flights = [];
  const skipped = [];
  body.forEach((r, k) => {
    const rowNo = k + 2; // 1-based, after the header
    const from = findAirport(r[col.from]);
    const to = findAirport(r[col.to]);
    if (!from || !to) {
      const unknown = [!from && (r[col.from] || "(empty)"), !to && (r[col.to] || "(empty)")].filter(Boolean).join(" and ");
      skipped.push({ row: rowNo, reason: `unknown airport ${unknown}` });
      return;
    }
    const f = { date: col.date >= 0 ? parseDate(r[col.date], dayFirst) ?? "" : "", from, to };
    if (!f.date) delete f.date;
    const flight = col.flight >= 0 ? cleanFlight(r[col.flight] ?? "") : "";
    if (flight) f.flight = flight;
    const airline = col.airline >= 0 ? cleanAirline(r[col.airline] ?? "") : "";
    if (airline) f.airline = airline;
    const note = col.note >= 0 ? (r[col.note] ?? "").trim() : "";
    if (note) f.note = note;
    // Sorting only: from the time column, or a time in the date column ("2025-01-01T10:00").
    const time = parseTime(col.time >= 0 ? r[col.time] : "") ?? parseTime(col.date >= 0 ? r[col.date] : "");
    flights.push({ f, time, row: k });
  });
  const used = Object.fromEntries(Object.entries(col).filter(([, i]) => i >= 0).map(([k, i]) => [k === "time" ? "time (for order only)" : k, header[i]]));
  // A file listed newest first (as many logbooks export) is read in reverse, so that ties keep
  // their real order.
  let down = 0, up = 0;
  for (let i = 1; i < flights.length; i++) {
    const a = flights[i - 1].f.date ?? "", b = flights[i].f.date ?? "";
    if (a && b) { if (b < a) down++; else if (b > a) up++; }
  }
  if (down > up) for (const x of flights) x.row = -x.row;

  // Oldest first. Same day: by departure time where known, else chained by route.
  const days = new Map();
  for (const x of flights) {
    const d = x.f.date ?? "";
    if (!days.has(d)) days.set(d, []);
    days.get(d).push(x);
  }
  const ordered = [];
  for (const d of [...days.keys()].sort()) {
    const day = days.get(d);
    if (day.every((x) => x.time != null)) day.sort((a, b) => a.time - b.time || a.row - b.row);
    else {
      day.sort((a, b) => a.row - b.row);
      // Chain by route on the flights themselves, keeping the wrapper for nothing else.
      const chained = chainDay(day.map((x) => x.f));
      day.splice(0, day.length, ...chained.map((f) => ({ f })));
    }
    ordered.push(...day.map((x) => x.f));
  }
  return { flights: ordered, skipped, columns: used };
}
