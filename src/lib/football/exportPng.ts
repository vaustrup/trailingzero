// Download the chart as a PNG: the chart SVG as it is on screen (current theme, filters, zoom and labels), at twice the size,
// with a legend drawn on top in the page's font.
import { shapePath, type Kind } from './chart';

export type LegendItem = { k: Kind; label: string; col: string };

// computed styles copied onto each element, since the SVG is drawn as a standalone image without the page's CSS
const PROPS = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linejoin',
  'stroke-linecap', 'opacity', 'visibility', 'font-family', 'font-size', 'font-weight', 'paint-order', 'text-anchor'];

function standalone(svg: SVGSVGElement, w: number, h: number): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const src = [svg, ...svg.querySelectorAll('*')], dst = [clone, ...clone.querySelectorAll('*')];
  src.forEach((el, i) => {
    const cs = getComputedStyle(el);
    dst[i].setAttribute('style', PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';'));
  });
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(w));
  clone.setAttribute('height', String(h));
  return new XMLSerializer().serializeToString(clone);
}

/** A CSS colour (custom properties and light-dark() included) as the browser resolves it right now. */
export function resolveColor(css: string): string {
  const el = document.createElement('span');
  el.style.color = css;
  document.body.appendChild(el);
  const c = getComputedStyle(el).color;
  el.remove();
  return c;
}

export async function downloadPng(o: {
  svg: SVGSVGElement; w: number; h: number; legend: LegendItem[]; filename: string;
  plotRight: number; plotTop: number; // the legend goes in the plot's top-right corner
}) {
  const scale = 2;
  const bg = resolveColor('var(--bg)'), ink2 = resolveColor('var(--ink2)'), ring = resolveColor('var(--ring)'), grid = resolveColor('var(--grid)');
  await document.fonts.ready;

  const img = new Image();
  const url = URL.createObjectURL(new Blob([standalone(o.svg, o.w, o.h)], { type: 'image/svg+xml' }));
  try {
    img.src = url;
    await img.decode();

    const canvas = document.createElement('canvas');
    canvas.width = o.w * scale;
    canvas.height = o.h * scale;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, o.w, o.h);
    ctx.drawImage(img, 0, 0, o.w, o.h);

    // legend: one row of marker + label, in a box over the plot's top-right corner
    ctx.font = '400 13px Barlow, system-ui, sans-serif';
    const gap = 18, inner = 10, boxH = 28;
    const widths = o.legend.map((it) => 16 + ctx.measureText(it.label).width);
    const boxW = widths.reduce((a, b) => a + b, 0) + gap * (o.legend.length - 1) + 2 * inner;
    const bx = o.plotRight - 8 - boxW, by = o.plotTop + 8;
    ctx.fillStyle = bg;
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx + 0.5, by + 0.5, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();
    let x = bx + inner;
    const y = by + boxH / 2 + 4.5;
    o.legend.forEach((it, i) => {
      ctx.fillStyle = it.col;
      ctx.strokeStyle = ring;
      const r = it.k === 'champ' ? 6 : 4.6, cy = y - 4.5;
      if (it.k === 'rest') { ctx.beginPath(); ctx.arc(x + 6, cy, 3.8, 0, 2 * Math.PI); ctx.fill(); ctx.stroke(); }
      else { const p = new Path2D(shapePath(x + 6, cy, it.k, r)); ctx.fill(p); ctx.stroke(p); }
      ctx.fillStyle = ink2;
      ctx.fillText(it.label, x + 16, y);
      x += widths[i] + gap;
    });

    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = o.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } finally {
    URL.revokeObjectURL(url);
  }
}
