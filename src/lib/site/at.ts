// Addresses on this site. The site can live at the top of a domain or in a folder (example.github.io/trailingzero/), so
// links, pictures and data files are written as at('/stories/…'), which puts the folder in front if there is one.
// The folder is BASE_PATH when the site is built (vite.config.ts). `npm run check-links` finds addresses without at().
import { resolve } from '$app/paths';

/** The site's final address, for the few places that need a full one (LinkPreview.svelte). */
export const SITE = 'https://trailingzero.net';

export const at = (path: `/${string}`): string => (resolve as (path: string) => string)(path.slice(1));
