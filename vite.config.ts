/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { serviceWorkerPlugin } from './scripts/pwa-plugin.ts';

export default defineConfig({
  // Path relatif: build yang sama jalan di root domain (Netlify) maupun sub-folder
  // (GitHub Pages: /Chord-transposer/).
  base: './',
  plugins: [serviceWorkerPlugin()],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
