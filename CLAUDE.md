# CLAUDE.md — CloudChess Architecture & Conventions

## Workspace Overview

- `web/` (`chess-web`): React 18 + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`) + `vite-plugin-pwa`.
- `worker/` (`chess-worker`): Cloudflare Worker + Durable Objects (`LobbyHub.ts`, `ChessRoom.ts`), Glicko-2 rating engine (`glicko2.ts`).
- `shared/`: Shared TypeScript protocol definitions (`protocol.ts`).
- `scripts/`: Asset builders (`setup-pieces.mjs`, `build-puzzles.mjs`, `ensure-web-assets.mjs`).

## Key Commands

- Worker typecheck: `npm --workspace=worker run typecheck`
- Web build (`tsc --noEmit && vite build`): `npm --workspace=web run build`
- Worker local dev: `npm --workspace=worker run dev`
- Web local dev / preview: `npm --workspace=web run dev` / `npm --workspace=web run preview`

## UI & Theming ("Nane" Design System)

- Theme runtime helper: `web/src/storage/tema.ts` (supports light Porselen `#f5f6f0`/`#ffffff`, dark Orman `#0f1411`/`#161d18`, and system preference).
- CSS tokens in `web/src/index.css`: `--zemin`, `--yuzey`, `--yuzey-2`, `--cizgi`, `--metin`, `--metin-soluk`, `--ana`, `--safran`, `--tehlike`, plus `.saat` tabular numeric display.
- Always prefer semantic tokens (`bg-zemin`, `bg-yuzey`, `bg-yuzey-2`, `border-cizgi`, `text-metin`, `text-metin-soluk`, `text-ana`, `text-safran`, `text-tehlike`) over raw slate/zinc/white classes so both light and dark modes maintain accessible contrast.
- Fonts (`@fontsource-variable/bricolage-grotesque`, `@fontsource-variable/figtree`, `@fontsource/martian-mono`, `OFL-1.1`) are bundled locally via `web/src/main.tsx`.
- Board & pieces: 9 board themes (`DEFAULT_SETTINGS.boardTheme = 'nane'` in `web/src/storage/settings.ts`) and 9 SVG piece sets under `web/public/pieces/`, precached cleanly by Workbox in `web/vite.config.ts`.
- Move evaluations: `web/src/components/MoveBadge.tsx` renders crisp SVG badges (`!!`, `!`, `!?`, `?!`, `?`, `??`, book) with light/dark compatible pill & text contrast.
- Engine & training: Maia-3 (`web/src/engine/maia.ts`), Stockfish WASM (`web/src/engine/stockfish.ts`, `analyzer.ts`), Lichess puzzles (`PuzzleView.tsx`), openings shown only in analysis (`AnalysisSandboxView.tsx` / `AnalysisPanel.tsx`), not leaked during live matches.

## Backend Security & Privacy Architecture

- Multi-session auth tokens with 7-day automatic rotation and 30-day TTL; users can revoke other sessions or trigger full `logout-all`.
- WebSocket authentication uses subprotocol / first-message auth rather than leaking tokens in query strings.
- Persistent Durable Object rate limiting protects login, room creation, chat, and WebSocket message bursts.
- Privacy on `/api/users/:id/games` redacts sensitive private room codes and enforces authenticated visibility / user blocking rules.
- GM admin moderation, user blocking, and abuse reporting are integrated across `LobbyHub.ts`, `ChessRoom.ts`, `AdminPanelModal.tsx`, `AccountFriendsDrawer.tsx`, and `ReportModal.tsx`.

## Licensing

- Stockfish (`GPL-3.0`), Chessground (`GPL-3.0`), piece sets (per-set open licenses), Lichess puzzles (`CC0`), and `@fontsource` fonts (`OFL-1.1`) are documented in `THIRD_PARTY_LICENSES.md` and `web/src/components/AboutLicensesModal.tsx`.

## Cloudflare Deployment

- Backend Worker (`cloudchess`, `worker/wrangler.toml`): `https://cloudchess.dagahmett1221.workers.dev` (Durable Objects: `CHESS_ROOM`, `LOBBY_HUB`; `ALLOWED_ORIGINS` and `ADMIN_ACCOUNT_CODES` set via `[vars]`). Deploy with `npm run deploy:worker`.
- Frontend Cloudflare Pages (`cloudchess-pages`): `https://cloudchess-pages.pages.dev` with custom domain `https://cloudchess.is-a.dev`, built with `VITE_WORKER_API_URL=https://cloudchess.dagahmett1221.workers.dev` and `VITE_WORKER_WS_URL=wss://cloudchess.dagahmett1221.workers.dev`.
- Frontend Static Assets Worker (`cloudchess-web`): `https://cloudchess-web.dagahmett1221.workers.dev`.
