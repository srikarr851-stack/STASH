import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    minify: 'esbuild',
    assetsInlineLimit: 4096,
  },
  server: {
    port: 5173,
    host: '0.0.0.0',
  },
});
