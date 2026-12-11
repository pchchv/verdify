// @ts-check
import { defineConfig } from 'astro/config';

import node from '@astrojs/node';
import preact from '@astrojs/preact';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  adapter: node({
    mode: 'standalone'
  }),

  integrations: [preact()],

  vite: {
    plugins: [tailwindcss()]
  }
});