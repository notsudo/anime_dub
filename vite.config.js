import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'chrome116', rollupOptions: { input: 'panel.html' } },
  worker: { format: 'es' },
});
