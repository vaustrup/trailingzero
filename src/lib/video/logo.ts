// The site's logo for the corner of a video or GIF.
import { mount, unmount } from 'svelte';
import Logo from '#lib/site/Logo.svelte';

export type Mark = { width: number; height: number; draw(cx: CanvasRenderingContext2D, x: number, y: number): void };

/**
 * `height` and `draw`'s x, y (top left corner) are in the canvas's own units; `ratio` is how many pixels one unit has.
 * `ink` is the colour of the dark parts. A soft edge in the colour `halo` keeps the logo readable over anything.
 */
export async function loadLogo({ height, ratio = 1, ink, halo }: { height: number; ratio?: number; ink: string; halo: string }): Promise<Mark> {
  const width = height * 194.7 / 67.35, edge = height * 0.3, h = height * ratio, w = width * ratio, e = edge * ratio;
  const holder = document.createElement('div'), app = mount(Logo, { target: holder }), svg = holder.querySelector('svg')!;
  svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h)); svg.setAttribute('color', ink);
  const image = new Image();
  image.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg).replaceAll('var(--tz-accent)', '#e8561f'));
  unmount(app);
  await image.decode();
  const canvas = document.createElement('canvas'); canvas.width = Math.ceil(w + 2 * e); canvas.height = Math.ceil(h + 2 * e);
  const cx = canvas.getContext('2d')!;
  cx.shadowColor = halo; cx.shadowBlur = h * 0.15;
  for (let i = 0; i < 6; i++) cx.drawImage(image, e, e, w, h); // again and again, for a firmer edge
  return { width, height, draw: (to, x, y) => to.drawImage(canvas, x - edge, y - edge, width + 2 * edge, height + 2 * edge) };
}
