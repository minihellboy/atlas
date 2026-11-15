import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three.js alone is ~600 kB minified; raise the limit so the warning stays meaningful
    chunkSizeWarningLimit: 1000,
    // Pages: the overview at /, the timeline at /timeline/, the lab at /lab/,
    // the deep-dive index at /deep/ and one deep dive per folder in deep/
    // (deep/<name>/index.html)
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        lab: resolve(import.meta.dirname, 'lab/index.html'),
        timeline: resolve(import.meta.dirname, 'timeline/index.html'),
        deep: resolve(import.meta.dirname, 'deep/index.html'),
        ...Object.fromEntries(
          readdirSync(resolve(import.meta.dirname, 'deep'), { withFileTypes: true })
            .filter((d) => d.isDirectory())
            .map((d) => [`deep-${d.name}`, resolve(import.meta.dirname, 'deep', d.name, 'index.html')]),
        ),
        ...Object.fromEntries(
          readdirSync(resolve(import.meta.dirname, 'lab'), { withFileTypes: true })
            .filter((d) => d.isDirectory())
            .map((d) => [`lab-${d.name}`, resolve(import.meta.dirname, 'lab', d.name, 'index.html')]),
        ),
      },
    },
  },
});
