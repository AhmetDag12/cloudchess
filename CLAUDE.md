# CLAUDE.md — CloudChess Architecture & Conventions

## Workspace Overview

- `web/` (`chess-web`): React 18 + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`) + `vite-plugin-pwa`.
- `worker/` (`chess-worker`): Cloudflare Worker + Durable Objects (`LobbyHub.ts`, `ChessRoom.ts`), Glicko-2 rating engine (`glicko2.ts`).
- `shared/`: Shared TypeScript protocol definitions (`protocol.ts`).
- `scripts/`: Asset builders (`setup-pieces.mjs`, `build-puzzles.mjs`, `ensure-web-assets.mjs`).

## Key Commands

- Security/CSP lint: `npm run lint`
- Full workspace typecheck: `npm run typecheck`
- Unit & Worker security E2E tests: `npm test` (`npm run test:unit`, `npm run test:e2e`)
- Web build (`tsc --noEmit && vite build`): `npm --workspace=web run build`
- Worker local dev: `npm --workspace=worker run dev`
- Web local dev / preview: `npm --workspace=web run dev` / `npm --workspace=web run preview`
- CI pipeline: `.github/workflows/ci.yml` (`lint`, `typecheck`, `build:web`, `test`)

## UI & Theming ("Nane" Design System)

- Theme runtime helper: `web/src/storage/tema.ts` (supports light Porselen `#f5f6f0`/`#ffffff`, dark Orman `#0f1411`/`#161d18`, and system preference).
- CSS tokens in `web/src/index.css`: `--zemin`, `--yuzey`, `--yuzey-2`, `--cizgi`, `--metin`, `--metin-soluk`, `--ana`, `--safran`, `--tehlike`, plus `.saat` tabular numeric display.
- Always prefer semantic tokens (`bg-zemin`, `bg-yuzey`, `bg-yuzey-2`, `border-cizgi`, `text-metin`, `text-metin-soluk`, `text-ana`, `text-safran`, `text-tehlike`) over raw slate/zinc/white classes so both light and dark modes maintain accessible contrast.
- Fonts (`@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/figtree`, `@fontsource/martian-mono`, `OFL-1.1`) are bundled locally via `web/src/main.tsx`.
- Board & pieces: 9 board themes (`DEFAULT_SETTINGS.boardTheme = 'nane'` in `web/src/storage/settings.ts`) and 9 SVG piece sets under `web/public/pieces/`, precached cleanly by Workbox in `web/vite.config.ts`.
- Move evaluations: `web/src/components/MoveBadge.tsx` renders crisp SVG badges (`!!`, `!`, `!?`, `?!`, `?`, `??`, book) with light/dark compatible pill & text contrast.
- Engine & training: Maia-3 (`web/src/engine/maia.ts`), Stockfish WASM (`web/src/engine/stockfish.ts`, `analyzer.ts`), Lichess puzzles (`PuzzleView.tsx`), openings shown only in analysis (`AnalysisSandboxView.tsx` / `AnalysisPanel.tsx`), not leaked during live matches.

## Backend Security & Privacy Architecture

- **Admin secrets (`ADMIN_ACCOUNT_CODES`)**: Never store admin codes in `worker/wrangler.toml` or git. Configure strictly via `npx wrangler secret put ADMIN_ACCOUNT_CODES`, verified using constant-time `timingSafeEqualStr`, with live session/socket revocation on rotation.
- **Lazy registration & session preservation**: Initial page visits stay in Guest mode without eager `/api/auth/register` calls; transient `5xx`/`429`/network errors on `/api/auth/me` preserve `localStorage` tokens and retry instead of creating orphan accounts. Bot user agents are blocked (`403`) on registration and IP limits use CGNAT-friendly thresholds.
- **Unified `requireUser()`**: All authenticated `LobbyHub` RPCs enforce session validity, ban status (`allowBanned: true` only for `logoutSession`), and admin roles consistently.
- **No secrets in URLs**: Query `?token=`, `?ticket=`, `?authToken=` are rejected (`401`) across HTTP and WebSocket upgrades. `/ws/hub` and `/ws/:code` authenticate via first-message `{ type: 'auth', ... }` over open WebSocket; `/api/rooms/:code/check` accepts `X-Room-Token`.
- **Anti-spoofing & server clock authority**: `LobbyHub.queue_join` derives `{ timeControl, timeKey }` via server `normalizeTimeControl()` and matches on exact `timeControl`; `ChessRoom` strips `#`/reserved words (`sanitizeGuestName`) with `(Misafir)`/`isGuest` labels and uses server-only `turn_ack` EWMA + `lagQuotaMs` bucket without client `thinkMs`.
- **Sharded rate limits & caching**: Persistent rate limits are sharded across 32 `rl-shard-<0..31>` Durable Objects (`getRateLimitStub`); `LobbyHub` uses LRU `userCache` + `openRoomsCache` and `index.ts` caches `GET /api/rooms/open` for 2s; unhandled errors log details server-side and return a sanitized `500` body.
- **Frontend CSP (`web/public/_headers` + `vite.config.ts`)**: Enforces strict `Content-Security-Policy` (SHA-256 hash for `web/index.html` theme script, `'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

## Licensing

- Stockfish (`GPL-3.0`), Chessground (`GPL-3.0`), piece sets (per-set open licenses), Lichess puzzles (`CC0`), and `@fontsource` fonts (`OFL-1.1`) are documented in `THIRD_PARTY_LICENSES.md` and `web/src/components/AboutLicensesModal.tsx`.

## Cloudflare Deployment

- Backend Worker (`cloudchess`, `worker/wrangler.toml`): `https://cloudchess.dagahmett1221.workers.dev` (Durable Objects: `CHESS_ROOM`, `LOBBY_HUB`; `ALLOWED_ORIGINS` set via `[vars]`, `ADMIN_ACCOUNT_CODES` via Worker Secret). Deploy with `npm run deploy:worker`.
- Frontend Cloudflare Pages (`cloudchess-pages`): `https://cloudchess-pages.pages.dev` with custom domain `https://cloudchess.is-a.dev`, built with `VITE_WORKER_API_URL=https://cloudchess.dagahmett1221.workers.dev` and `VITE_WORKER_WS_URL=wss://cloudchess.dagahmett1221.workers.dev`.
- Frontend Static Assets Worker (`cloudchess-web`): `https://cloudchess-web.dagahmett1221.workers.dev`.
