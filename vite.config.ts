import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';

// The folder the site is served from, e.g. BASE_PATH=/trailingzero; empty at the top of a domain.
// On GitHub the deploy workflow sets it. BUILD_DIR is for scripts/check-links.mjs.
const env = loadEnv('', '.', ['BASE_PATH', 'BUILD_DIR']);
const base = (env.BASE_PATH ?? '').replace(/\/$/, '') as '' | `/${string}`;

export default defineConfig({
  plugins: [
    sveltekit({
      // every page is prerendered to plain HTML; host the build/ folder anywhere static
      // 404.html: shown by most static hosts for an address that doesn't exist (src/routes/+error.svelte)
      adapter: adapter({ strict: true, fallback: '404.html', pages: env.BUILD_DIR || 'build' }),
      paths: { base, relative: false }
    })
  ]
});
