import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three.js alone is ~600 kB minified; raise the limit so the warning stays meaningful
    chunkSizeWarningLimit: 1000,
    // Three pages: the overview at /, the timeline at /timeline/ and the lab at /lab/
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        lab: resolve(import.meta.dirname, 'lab/index.html'),
        timeline: resolve(import.meta.dirname, 'timeline/index.html'),
      },
    },
  },
});
