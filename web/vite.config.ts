import { existsSync } from 'node:fs';
import path from 'node:path';
import { defaultClientConditions, defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

function hasStaticAsset(dir: 'public' | 'dist', rawUrl: string | undefined): boolean {
  const clean = (rawUrl ?? '').split('?')[0].replace(/^\/+/, '');
  if (!clean || clean.includes('..')) return false;
  return existsSync(path.resolve(__dirname, dir, clean));
}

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
  worker: {
    format: 'es',
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'vendor-react';
          if (id.includes('/chess.js/')) return 'vendor-chess';
          if (id.includes('/@lichess-org/')) return 'vendor-board';
          if (id.includes('lucide-react')) return 'vendor-icons';
          return undefined;
        },
      },
    },
  },
  plugins: [
    {
      name: 'cf-web-analytics',
      transformIndexHtml(html: string) {
        const token = process.env.VITE_CF_BEACON_TOKEN?.trim() || '';
        if (!/^[a-f0-9]{16,64}$/i.test(token)) return html;
        const snippet = `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${token}"}'></script>`;
        return html.replace('</head>', `    ${snippet}\n  </head>`);
      },
    },
    {
      name: 'onnx-mime',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if ((req.url ?? '').split('?')[0].endsWith('.onnx') && hasStaticAsset('public', req.url)) {
            res.setHeader('Content-Type', 'application/octet-stream');
          }
          next();
        });
      },
      configurePreviewServer(server) {
        const previewCsp = [
          "default-src 'self'",
          "base-uri 'self'",
          "object-src 'none'",
          "frame-ancestors 'none'",
          "form-action 'self'",
          "script-src 'self' https://accounts.google.com/gsi/client https://challenges.cloudflare.com https://static.cloudflareinsights.com 'wasm-unsafe-eval' 'sha256-7x4UsqobmmtWkMGj61XsOfmK4E2RQy6shGzxRwLb9vE='",
          "style-src 'self' https://accounts.google.com/gsi/style 'unsafe-inline'",
          "img-src 'self' data: blob:",
          "font-src 'self' data:",
          "media-src 'self' data: blob:",
          "worker-src 'self' blob:",
          "frame-src https://accounts.google.com/gsi/ https://challenges.cloudflare.com",
          "manifest-src 'self'",
          "connect-src 'self' https://accounts.google.com/gsi/ blob: http://127.0.0.1:* ws://127.0.0.1:* http://localhost:* ws://localhost:* https://challenges.cloudflare.com https://cloudflareinsights.com wss://cloudchess.online wss://www.cloudchess.online https://lichess.org https://explorer.lichess.ovh https://tablebase.lichess.ovh https://api.chess.com",
        ].join('; ');
        server.middlewares.use((req, res, next) => {
          if ((req.url ?? '').split('?')[0].endsWith('.onnx') && hasStaticAsset('dist', req.url)) {
            res.setHeader('Content-Type', 'application/octet-stream');
          }
          res.setHeader('Content-Security-Policy', previewCsp);
          res.setHeader('X-Frame-Options', 'DENY');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
          res.setHeader(
            'Permissions-Policy',
            'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
          );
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
        ignoreURLParametersMatching: [/^v$/],
        importScripts: ['/push-sw.js'],
        // Keep local play and training available offline. Online-only screens
        // and large installation artwork need not block service worker activation.
        globPatterns: [
          'index.html', 'assets/*.{js,css}', 'favicon.ico', 'favicon-16.png', 'favicon-32.png', 'icon-192.png',
          'icon.svg', 'pieces/merida/*.svg', 'art/lobby/*.svg', 'registerSW.js',
        ],
        globIgnores: [
          'assets/{AdminPanelModal,ClubsView,LeaderboardView,LichessPlayView,LichessTvView,RoomView,TournamentsView}-*.js',
        ],
        navigateFallbackDenylist: [
          /^\/(models|ort|stockfish|pieces|art)\//,
          /^\/puzzles\/.*\.json$/,
          /^\/(api|ws)\//,
          /^\/favicon\.ico$/,
          /^\/favicon-(16|32)\.png$/,
        ],
        runtimeCaching: [
          {
            urlPattern: /\/(models|ort)\/.*\.(onnx|wasm|mjs)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-maia-ort-v2',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 16, maxAgeSeconds: 60 * 60 * 24 * 90 },
              plugins: [
                {
                  cacheWillUpdate: async ({ request, response }) => {
                    const ct = response.headers.get('content-type') || '';
                    if (ct.includes('text/html')) return null;
                    if (request.url.endsWith('.onnx')) {
                      const len = Number(response.headers.get('content-length') || 0);
                      if (len > 0 && len < 1_000_000) return null;
                    }
                    return response;
                  },
                },
              ],
            },
          },
          {
            urlPattern: /\/stockfish\/.*\.(wasm|js|json)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-stockfish-v1',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 8, maxAgeSeconds: 60 * 60 * 24 * 90 },
            },
          },
          {
            urlPattern: /\/pieces\/.*\.svg$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-pieces-v1',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 120, maxAgeSeconds: 60 * 60 * 24 * 90 },
              plugins: [
                {
                  cacheWillUpdate: async ({ response }) => {
                    const ct = response.headers.get('content-type') || '';
                    if (ct.includes('text/html')) return null;
                    return response;
                  },
                },
              ],
            },
          },
          {
            urlPattern: /\/art\/.*\.(webp|png|svg)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-art-v1',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 64, maxAgeSeconds: 60 * 60 * 24 * 90 },
              plugins: [
                {
                  cacheWillUpdate: async ({ response }) => {
                    const ct = response.headers.get('content-type') || '';
                    if (ct.includes('text/html')) return null;
                    return response;
                  },
                },
              ],
            },
          },
          {
            urlPattern: /\/(?:practical|opening-evals)-v1\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-practical-v2',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 2, maxAgeSeconds: 60 * 60 * 24 * 30 },
            },
          },
          {
            urlPattern: /\/openings\.json$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'chess-openings-v2',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 2, maxAgeSeconds: 60 * 60 * 24 * 30 },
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
        theme_color: '#1B1612',
        background_color: '#1B1612',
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
