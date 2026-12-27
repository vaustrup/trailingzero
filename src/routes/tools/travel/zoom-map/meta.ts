import type { ToolMeta } from '#lib/site/content.ts';

export const meta: ToolMeta = {
  title: 'Place by place',
  summary: 'Zoom from the whole world to the places you choose. Colour the countries and add notes, then view it as a scroll story or save it as a video or GIF.',
  featured: true,
  // pictures: the tool's own map (journeyMap in src/lib/zoom-map/journey.ts), drawn at 1200 × 675
  image: '/tools/travel/zoom-map/card-light.jpg',
  imageDark: '/tools/travel/zoom-map/card-dark.jpg',
  imageAlt: 'A map of the Mediterranean with Italy in yellow, Greece in blue and Egypt in orange, each with its name',
  order: 20
};
