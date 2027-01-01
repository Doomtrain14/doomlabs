import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://doomlabs.cc',
  output: 'static',
  trailingSlash: 'ignore',
  // Writes sanka.html, not sanka/index.html, so Cloudflare Pages serves /sanka without redirecting to /sanka/.
  build: { format: 'file' },
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
});
