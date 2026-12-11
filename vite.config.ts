import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

// Pages that declare no icon get public/favicon.ico under the base path.
// Without the link the browser asks for /favicon.ico at the host root, which
// is not this site when it is served from a sub-path (GitHub Pages).
function favicon(): Plugin {
  let base = '/';
  return {
    name: 'favicon',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml(html) {
      if (/rel=["'](shortcut )?icon["']/.test(html)) return;
      return [{ tag: 'link', attrs: { rel: 'icon', href: `${base}favicon.ico` }, injectTo: 'head' }];
    },
  };
}

export default defineConfig({
  plugins: [favicon()],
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
