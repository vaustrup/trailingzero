import type { ToolMeta } from '#lib/site/content.ts';

export const meta: ToolMeta = {
  // also the heading on the tool's page
  title: 'World Cup balls in the wind tunnel',
  summary: 'See how air flows around five World Cup balls, from the 1970 Telstar to the 2026 Trionda. Choose a ball, change the wind speed and watch the wake and the drag change.',
  featured: true,
  // screenshots: site-tools/tool-screenshots.mjs in trailingzero-dataprep
  image: '/tools/sports/football-wind-tunnel/card-light.jpg',
  imageDark: '/tools/sports/football-wind-tunnel/card-dark.jpg',
  imageAlt: 'Drawing of the Trionda, the ball of the 2026 World Cup, in a wind tunnel, with a narrow wake behind it',
  order: 20
};
