import { defaultClientConditions, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  resolve: {
    conditions: ['onnxruntime-web-use-extern-wasm', ...defaultClientConditions],
    alias: {
      'onnxruntime-web': 'onnxruntime-web/wasm',
    },
  },
  optimizeDeps: {
    exclude: ['onnxruntime-web'],
  },
  plugins: [
    {
      name: 'onnx-mime',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if ((req.url ?? '').split('?')[0].endsWith('.onnx')) {
            res.setHeader('Content-Type', 'application/octet-stream');
          }
          next();
        });
      },
      configurePreviewServer(server) {
        server.middlewares.use((req, res, next) => {
          if ((req.url ?? '').split('?')[0].endsWith('.onnx')) {
            res.setHeader('Content-Type', 'application/octet-stream');
          }
          next();
        });
      },
    },
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeManifestIcons: false,
      workbox: {
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm,json}'],
        globIgnores: ['models/**', 'ort/**', 'puzzles/**'],
        navigateFallbackDenylist: [/^\/(models|ort|stockfish|puzzles|pieces)\//],
        runtimeCaching: [
          {
            urlPattern: /\/(models|ort)\/.*\.(onnx|wasm|mjs)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-maia-ort-v1',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 90 },
            },
          },
          {
            urlPattern: /\/puzzles\/.*\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-puzzles-v1',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
        ],
      },
      manifest: {
        name: 'CloudChess — Satranç & Analiz',
        short_name: 'CloudChess',
        description: 'Gerçek zamanlı çok oyunculu satranç, Stockfish analizi, Maia botları ve arkadaş davetleri.',
        start_url: '/',
        scope: '/',
        theme_color: '#0f1411',
        background_color: '#0f1411',
        display: 'standalone',
        orientation: 'any',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
    }),
  ],
});
