// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// Share links: the whole journey lives in the URL fragment (after "#"), which browsers never
// send to the server, so nothing is stored or even seen server-side.
//
// Format:  #<base64url payload>
//
// The payload is packed to be as short as possible. It has two parts:
//   1. A bit stream with the structure of the journey, each value in as few bits as practical:
//      - dates written YYYY-MM-DD: days since the previous flight's date (usually a few bits)
//      - `from`: 1 bit when it's the previous flight's `to` (the common case)
//      - airports: a short back-reference to a recently used airport (move-to-front list),
//        or a new three-letter code in 15 bits
//      - flight numbers like "BA117": the airline prefix (back-reference, or 11 bits) + 14 bits
//      - airline names: back-reference to an earlier one when repeated
//      - km (optional): a whole number in a few bits
//   2. Free text (title, notes, airline names, anything that doesn't fit the patterns above),
//      one string per line, deflate-compressed when that makes it shorter.
// Anything unusual (other date formats, four-letter codes, inline airports) falls back to text,
// so any journey round-trips exactly.

const FIELDS = ["date", "from", "to", "flight", "airline", "note", "km"];

const trimEnd = (arr) => {
  let n = arr.length;
  while (n && (arr[n - 1] === "" || arr[n - 1] == null)) n--;
  return arr.slice(0, n);
};
const round = (v) => Math.round(+v * 1e4) / 1e4;

// ---- journey <-> compact form ----
// { t: "title", f: [[date, from, to, flight, airline, note, km], ...], a: { CODE: [lat, lon, name, country, city] } }
// Airports given inline with coordinates are moved into `a` once; the flight keeps "@CODE"
// (an inline airport) while bare codes stay bare, so decoding reproduces the input exactly.

function toCompact(title, flights) {
  const a = {};
  let anon = 0;
  const ref = (ep) => {
    if (typeof ep === "string") return ep;
    if (!ep || ep.lat == null || ep.lon == null) return ep?.code ?? "";
    const key = ep.code ? String(ep.code) : `~${++anon}`;
    a[key] = trimEnd([round(ep.lat), round(ep.lon), ep.name ?? "", ep.country ?? "", ep.city ?? ""]);
    return "@" + key;
  };
  const field = (fl, k) => (k === "from" || k === "to" ? ref(fl[k]) : k === "km" ? fl.km ?? "" : String(fl[k] ?? ""));
  const f = flights.map((fl) => FIELDS.map((k) => field(fl, k)));
  return { t: String(title ?? ""), f, a };
}

function fromCompact(c) {
  const ep = (ref) => {
    if (!ref.startsWith("@")) return ref;
    const key = ref.slice(1);
    const v = c.a[key];
    if (!v) return key;
    const [lat, lon, name, country, city] = v;
    // Same key order as people write it: code and name first, coordinates last.
    const o = {};
    if (!key.startsWith("~")) o.code = key;
    if (name) o.name = name;
    if (country) o.country = country;
    if (city) o.city = city;
    o.lat = lat;
    o.lon = lon;
    return o;
  };
  const flights = c.f.map((row) => {
    const fl = {};
    FIELDS.forEach((k, i) => {
      const v = row[i];
      if (v === "") return;
      fl[k] = k === "from" || k === "to" ? ep(v) : v;
    });
    return fl;
  });
  return { title: c.t, flights };
}

// ---- bits ----
class BitWriter {
  bits = [];
  put(value, n) { for (let i = n - 1; i >= 0; i--) this.bits.push(Math.floor(value / 2 ** i) % 2); }
  bit(b) { this.bits.push(b ? 1 : 0); }
  // Elias gamma: small numbers in few bits (0 → 1 bit, 1–2 → 3 bits, 3–6 → 5 bits, …)
  gamma(n) { const x = n + 1, len = Math.floor(Math.log2(x)); this.put(0, len); this.put(x, len + 1); }
  // Exp-Golomb with k low bits: suits numbers that are usually below about 2^k
  eg(n, k) { this.gamma(Math.floor(n / 2 ** k)); this.put(n % 2 ** k, k); }
  signed(n, k) { this.eg(n >= 0 ? 2 * n : -2 * n - 1, k); }
  bytes() {
    const out = new Uint8Array(Math.ceil(this.bits.length / 8));
    this.bits.forEach((b, i) => { if (b) out[i >> 3] |= 128 >> (i & 7); });
    return out;
  }
}
class BitReader {
  constructor(bytes) { this.bytes = bytes; this.i = 0; }
  bit() { const b = (this.bytes[this.i >> 3] >> (7 - (this.i & 7))) & 1; this.i++; return b; }
  get(n) { let v = 0; for (let k = 0; k < n; k++) v = v * 2 + this.bit(); return v; }
  gamma() {
    let len = 0;
    while (!this.bit()) if (++len > 40) throw new Error("bad data");
    return 2 ** len + this.get(len) - 1;
  }
  eg(k) { return this.gamma() * 2 ** k + this.get(k); }
  signed(k) { const z = this.eg(k); return z % 2 ? -(z + 1) / 2 : z / 2; }
  get byteLength() { return Math.ceil(this.i / 8); }
}

// Move-to-front list: a value used recently gets a small index, so it costs few bits.
class Recent {
  list = [];
  find(v) { return this.list.indexOf(v); }
  use(i) { const [v] = this.list.splice(i, 1); this.list.unshift(v); return v; }
  add(v) { this.list.unshift(v); }
}

const DAY = 864e5;
const EPOCH = Date.UTC(2000, 0, 1);
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const ALNUM = LETTERS + "0123456789";
const IATA = /^[A-Z]{3}$/;
const FLIGHT = /^([A-Z0-9]{2})([1-9]\d{0,3})$/;

// Day number of a YYYY-MM-DD date, or null if the text isn't exactly a valid date in that form.
function dayOf(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = Date.parse(date + "T00:00:00Z");
  if (isNaN(t) || new Date(t).toISOString().slice(0, 10) !== date) return null;
  return Math.round((t - EPOCH) / DAY);
}

// Writes the bit stream; strings that don't fit a pattern go to `texts`, in reading order.
function pack({ t, f, a }, w, texts) {
  const opt = (s) => { w.bit(s !== ""); if (s !== "") texts.push(s); };

  opt(t);
  const keys = Object.keys(a);
  w.gamma(keys.length);
  for (const key of keys) {
    const [lat, lon, name = "", country = "", city = ""] = a[key];
    texts.push(key);
    w.signed(Math.round(lat * 1e4), 16);
    w.signed(Math.round(lon * 1e4), 16);
    opt(name); opt(country); opt(city);
  }

  const airports = new Recent(), prefixes = new Recent(), airlines = new Recent();
  const airport = (code) => {
    const i = airports.find(code);
    w.bit(i >= 0);
    if (i >= 0) { w.gamma(i); airports.use(i); return; }
    airports.add(code);
    const iata = IATA.test(code);
    w.bit(iata);
    if (iata) w.put([...code].reduce((v, ch) => v * 26 + LETTERS.indexOf(ch), 0), 15);
    else texts.push(code);
  };

  w.gamma(f.length);
  const anyKm = f.some((row) => row[6] !== ""); // most journeys have none: then 1 bit in total
  w.bit(anyKm);
  let prevDay = 0, prevTo = null;
  for (const [date, from, to, flight, airline, note, km] of f) {
    // date: "1" + days since previous, "01" + days back, "00" + optional other text
    const day = dayOf(date);
    if (day != null && day >= prevDay) { w.bit(1); w.eg(day - prevDay, 2); }
    else if (day != null) { w.put(1, 2); w.eg(prevDay - day - 1, 2); }
    else { w.put(0, 2); opt(date); }
    if (day != null) prevDay = day;

    w.bit(from === prevTo);
    if (from !== prevTo) airport(from);
    airport(to);
    prevTo = to;

    // flight: "0" none, "10" + prefix + number, "11" + other text
    w.bit(flight !== "");
    if (flight !== "") {
      const m = FLIGHT.exec(flight);
      w.bit(!m);
      if (m) {
        const i = prefixes.find(m[1]);
        w.bit(i >= 0);
        if (i >= 0) { w.gamma(i); prefixes.use(i); }
        else { prefixes.add(m[1]); w.put(ALNUM.indexOf(m[1][0]) * 36 + ALNUM.indexOf(m[1][1]), 11); }
        w.put(+m[2], 14);
      } else texts.push(flight);
    }

    w.bit(airline !== "");
    if (airline !== "") {
      const i = airlines.find(airline);
      w.bit(i >= 0);
      if (i >= 0) { w.gamma(i); airlines.use(i); }
      else { airlines.add(airline); texts.push(airline); }
    }
    opt(note);

    // km: "0" none, "10" + whole number, "11" + other number as text
    if (anyKm) w.bit(km !== "");
    if (km !== "") {
      const whole = Number.isInteger(km) && km >= 0;
      w.bit(!whole);
      if (whole) w.eg(km, 7); else texts.push(String(km));
    }
  }
}

// Reads what pack() wrote. With texts = [] it still walks the whole stream (texts read as "").
function unpack(r, texts) {
  let ti = 0;
  const text = () => texts[ti++] ?? "";
  const opt = () => (r.bit() ? text() : "");

  const c = { t: opt(), f: [], a: {} };
  for (let n = r.gamma(); n > 0; n--) {
    const key = text();
    const lat = r.signed(16) / 1e4, lon = r.signed(16) / 1e4;
    c.a[key] = trimEnd([lat, lon, opt(), opt(), opt()]);
  }

  const airports = new Recent(), prefixes = new Recent(), airlines = new Recent();
  const airport = () => {
    if (r.bit()) return airports.use(r.gamma());
    let code = "";
    if (r.bit()) {
      let v = r.get(15);
      for (let k = 0; k < 3; k++) { code = LETTERS[v % 26] + code; v = Math.floor(v / 26); }
    } else code = text();
    airports.add(code);
    return code;
  };

  let prevDay = 0, prevTo = null;
  let n = r.gamma();
  const anyKm = r.bit();
  for (; n > 0; n--) {
    let date;
    if (r.bit()) prevDay += r.eg(2);
    else if (r.bit()) prevDay -= r.eg(2) + 1;
    else date = opt();
    date ??= new Date(EPOCH + prevDay * DAY).toISOString().slice(0, 10);

    const from = r.bit() ? prevTo : airport();
    const to = airport();
    prevTo = to;

    let flight = "";
    if (r.bit()) {
      if (r.bit()) flight = text();
      else {
        let prefix;
        if (r.bit()) prefix = prefixes.use(r.gamma());
        else { const v = r.get(11); prefix = ALNUM[Math.floor(v / 36)] + ALNUM[v % 36]; prefixes.add(prefix); }
        flight = prefix + r.get(14);
      }
    }

    let airline = "";
    if (r.bit()) {
      if (r.bit()) airline = airlines.use(r.gamma());
      else { airline = text(); airlines.add(airline); }
    }
    const note = opt();
    let km = "";
    if (anyKm && r.bit()) km = r.bit() ? Number(text()) : r.eg(7);
    c.f.push([date, from ?? "", to, flight, airline, note, km]);
  }
  return c;
}

// ---- free text: one string per line ----
const joinTexts = (list) => list.map((s) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n")).join("\n");
const splitTexts = (s) => s.split("\n").map((v) => v.replace(/\\(.)/g, (_, ch) => (ch === "n" ? "\n" : ch)));

// ---- bytes <-> base64url ----
function toB64url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(str) {
  const b = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (ch) => ch.charCodeAt(0));
}

async function pipe(bytes, stream) {
  const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await res.arrayBuffer());
}
const canCompress = typeof CompressionStream !== "undefined";

/** Returns the fragment value (without "#"). */
export async function encodeJourney({ title = "", flights }) {
  const w = new BitWriter();
  const texts = [];
  w.bit(0); // placeholder: is the text deflated?
  pack(toCompact(title, flights), w, texts);
  const raw = new TextEncoder().encode(joinTexts(texts));
  let body = raw;
  if (raw.length && canCompress) {
    const packed = await pipe(raw, new CompressionStream("deflate-raw"));
    if (packed.length < raw.length) { body = packed; w.bits[0] = 1; }
  }
  const bits = w.bytes();
  const out = new Uint8Array(bits.length + body.length);
  out.set(bits);
  out.set(body, bits.length);
  return toB64url(out);
}

export async function decodeJourney(value) {
  const bytes = fromB64url(value);
  // The bit stream doesn't record its own length in bytes, so walk it once without the texts
  // to find where the text starts, then read it again with them.
  const probe = new BitReader(bytes);
  const deflated = probe.bit();
  unpack(probe, []);
  let body = bytes.subarray(probe.byteLength);
  if (deflated) body = await pipe(body, new DecompressionStream("deflate-raw"));
  const r = new BitReader(bytes);
  r.bit();
  return fromCompact(unpack(r, splitTexts(new TextDecoder().decode(body))));
}

/** Full share URL for this page. */
export async function shareUrl(journey) {
  const url = new URL(location.href);
  url.hash = await encodeJourney(journey);
  return url.toString();
}

/** The encoded journey in the current URL, or null. */
export function journeyInUrl() {
  return location.hash.slice(1) || null;
}
