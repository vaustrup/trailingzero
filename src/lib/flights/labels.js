// @ts-nocheck: plain JS from the flight-globe project, not type-checked
// The flight label drawn next to the plane marker: airport codes, full airport names,
// then date, flight number and distance, then the note. Plain text with a halo (no box), so it reads over land, sea and arcs.

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

export function wrapText(ctx, text, maxWidth, maxLines) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth || !line) line = test;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    kept[maxLines - 1] = last.trimEnd() + "…";
    return kept;
  }
  return lines;
}

/**
 * Which side of the marker the label goes on: the direction the flight is heading
 * ("right" for eastbound, "left" westbound, "above" northbound, "below" southbound).
 * The arc trails behind the plane, so that side is always clear, both in flight and after
 * landing. It is fixed per flight so the label never jumps.
 */
export function labelSide(f) {
  const [lon1, lat1] = f.from.coords;
  const [lon2, lat2] = f.to.coords;
  const dLon = ((lon2 - lon1 + 540) % 360) - 180;
  const dx = dLon * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
  const dy = lat2 - lat1;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? "right" : "left";
  return dy >= 0 ? "above" : "below";
}

/**
 * ctx: canvas context; at: [x, y] of the marker; text: { route, places, meta, note };
 * colors: { text, muted, halo, font? }; ui: size multiplier; bounds: { W, H, top } keeps it on screen.
 */
export function drawFlightLabel(ctx, { at, text, side, alpha, colors, ui, bounds }) {
  if (alpha <= 0) return;
  const lines = [
    { str: text.route, font: `700 ${15 * ui}px ${colors.font ?? FONT}`, color: colors.text, h: 19 * ui },
  ];
  if (text.places) {
    ctx.font = `600 ${11.5 * ui}px ${colors.font ?? FONT}`;
    for (const str of wrapText(ctx, text.places, 260 * ui, 2)) lines.push({ str, font: ctx.font, color: colors.text, h: 15 * ui });
  }
  lines.push({ str: text.meta, font: `500 ${11.5 * ui}px ${colors.font ?? FONT}`, color: colors.muted, h: 16 * ui, gap: 1 * ui });
  if (text.note) {
    ctx.font = `400 ${11.5 * ui}px ${colors.font ?? FONT}`;
    const noteLines = wrapText(ctx, text.note, 230 * ui, 4);
    noteLines.forEach((str, i) => lines.push({ str, font: ctx.font, color: colors.text, h: 15 * ui, gap: i === 0 ? 3 * ui : 0 }));
  }

  let width = 0, height = 0;
  for (const l of lines) {
    ctx.font = l.font;
    width = Math.max(width, ctx.measureText(l.str).width);
    height += l.h + (l.gap ?? 0);
  }

  const [hx, hy] = at;
  const gap = 14 * ui;
  let x, y;
  if (side === "right") { x = hx + gap; y = hy - height / 2; }
  else if (side === "left") { x = hx - gap - width; y = hy - height / 2; }
  else if (side === "above") { x = hx - width / 2; y = hy - gap - height; }
  else { x = hx - width / 2; y = hy + gap; }
  const m = 10 * ui;
  x = Math.max(m, Math.min(bounds.W - width - m, x));
  y = Math.max(bounds.top + m, Math.min(bounds.H - height - m, y));

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textBaseline = "top";
  const align = side === "left" ? "right" : "left"; // westbound labels hug the marker with their right edge
  ctx.textAlign = align;
  if (align === "right") x += width;
  ctx.lineJoin = "round";
  ctx.lineWidth = 4 * ui;
  ctx.strokeStyle = colors.halo;
  for (const l of lines) {
    y += l.gap ?? 0;
    ctx.font = l.font;
    ctx.strokeText(l.str, x, y);
    ctx.fillStyle = l.color;
    ctx.fillText(l.str, x, y);
    y += l.h;
  }
  ctx.restore();
}
