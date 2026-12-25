// What a chart lets people do. The full page has everything; an embed (iframe or blog component)
// picks a few, e.g. features=zoom,tooltip.
export const FEATURES = ['controls', 'filters', 'zoom', 'tooltip', 'label', 'download', 'share', 'url'] as const;
export type Feature = (typeof FEATURES)[number];
//   controls  the league picker, theme switch, season slider, team search and season dropdown
//   filters   the legend's Champions/Promoted, Relegated and Current season toggles (otherwise a plain legend)
//   zoom      drag a box / pinch to zoom, Shift+drag / two fingers to move, double-click / double-tap to reset
//   tooltip   hover or tap a mark to see its numbers
//   label     click or tap a mark to add or remove its "Team Season" label
//   download  the Download PNG button
//   share     the Share button (link, iframe and blog snippets)
//   url       keep the page's address in step with the chart

export const ALL: Feature[] = [...FEATURES];
export const EMBED_DEFAULT: Feature[] = ['zoom', 'tooltip'];

/** "zoom,tooltip" -> ['zoom', 'tooltip']; "all" -> everything; missing -> the default; unknown names are ignored. */
export function parseFeatures(s: string | null | undefined, dflt: Feature[] = EMBED_DEFAULT): Feature[] {
  if (s == null) return dflt;
  if (s.trim() === 'all') return ALL;
  return s.split(',').map((x) => x.trim()).filter((x): x is Feature => (FEATURES as readonly string[]).includes(x));
}
