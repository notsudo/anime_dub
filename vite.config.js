import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

// The voice library can load its engine from a CDN. We ship the engine instead (see src/worker.js), but
// the Chrome Web Store may reject code that even mentions one.
const noCdn = { name: 'no-cdn', transform: (code) => code.replace(/`https:\/\/cdn\.jsdelivr\.net[^`]*`/g, "''") };

// The license has to travel with the extension. What else is inside: public/licenses/README.txt.
const license = {
  name: 'license',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'licenses/GPL-3.0.txt', source: readFileSync('LICENSE') });
  },
};

export default defineConfig({
  base: './',
  plugins: [license],
  build: { target: 'chrome123', modulePreload: { polyfill: false }, rollupOptions: { input: ['panel.html', 'player.html'] } },
  worker: { format: 'es', plugins: () => [noCdn] },
});
