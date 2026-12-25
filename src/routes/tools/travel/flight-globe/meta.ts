import type { ToolMeta } from '#lib/site/content.ts';

export const meta: ToolMeta = {
  title: 'Flight by flight',
  summary: 'Visualise flights across the globe interactively. Add them by hand or import a flight log, then scroll through the journeys or share them as a video.',
  featured: true,
  // screenshots: site-tools/tool-screenshots.mjs in trailingzero-dataprep
  image: '/tools/travel/flight-globe/card-light.jpg',
  imageDark: '/tools/travel/flight-globe/card-dark.jpg',
  imageAlt: 'A globe zoomed in on North America, with a flight from New York to Los Angeles drawn and labelled',
  order: 10
};
