import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    // three.js alone is ~600 kB minified; raise the limit so the warning stays meaningful
    chunkSizeWarningLimit: 1000,
  },
});
