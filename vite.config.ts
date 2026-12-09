import { defineConfig } from 'vite';

const BUILD_VERSION = Date.now().toString(36);

export default defineConfig({
  base: './',
  plugins: [
    {
      name: 'stable-asset-cache-buster',
      transformIndexHtml(html) {
        return html.replace(
          /((?:src|href)="\.\/assets\/(?:app|three)\.(?:js|css))"/g,
          `$1?v=${BUILD_VERSION}"`
        );
      },
    },
  ],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        // Stable filenames prevent cached HTML from ever hitting 404 chunks after redeploy
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/app.[ext]',
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
