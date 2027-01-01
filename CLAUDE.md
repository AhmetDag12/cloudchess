# CLAUDE.md — CloudChess Architecture & Conventions

## Workspace Overview

- `web/` (`chess-web`): React 18 + Vite 6 + Tailwind CSS v4 (`@tailwindcss/vite`) + `vite-plugin-pwa`; modularized subcomponents under `web/src/components/lobby/` (`OpenRoomsSection.tsx`, `BotPlaySection.tsx`, `LobbyExtrasSections.tsx`, `ModeImage.tsx`), `web/src/components/room/` (`RoomHeader.tsx`, `RoomAdminBar.tsx`, `RoomFinishedCard.tsx`), `web/src/components/admin/` (`types.ts`, `AdminOverviewTab.tsx`, `AdminUsersTab.tsx`, `AdminRoomsTab.tsx`, `AdminModerationTab.tsx`, `AdminSiteAuditTab.tsx`), `web/src/components/tournaments/` (`helpers.ts`, `TournamentRulesCard.tsx`, `TournamentListCard.tsx`, `TournamentCreateModal.tsx`, `TournamentStandingsCard.tsx`, `SimulPanel.tsx`), `web/src/components/lichess/` (`presets.ts`, `LichessChallengesSection.tsx`, `LichessLobbyPanels.tsx`, `LichessRecentGamesCard.tsx`, `LichessActiveGameBoard.tsx`, `LichessActiveGameSidebar.tsx`, `LichessActiveGameView.tsx`, `LichessAccountCard.tsx`, `LichessConnectedLobbyView.tsx`, `LichessConnectScreen.tsx`), `web/src/components/analysis/` (`SandboxEngineLinesCard.tsx`, `SandboxExplorerCard.tsx`, `SandboxToolsCard.tsx`, `PositionSummaryCard.tsx`, `BoardEditorModal.tsx`, `VariationMoveTree.tsx`, `StudyNotebookDrawer.tsx`), `web/src/components/openings/` (`OpeningReportCard.tsx`, `RepertoireGapFinder.tsx`), and `web/src/components/lessons/` (`EndgameProgressStrip.tsx`), plus pure helpers (`backup.ts`, `boardEditor.ts`, `variationTree.ts`, `adminApi.ts`, `hubApi.ts`, `tournamentRounds.ts`, `clubSort.ts`, `positionalFilter.ts`, `criticalMoments.ts`, `annotatedPgn.ts`, `trapFilter.ts`, `repertoireStats.ts`, `historyFilter.ts`, `positionSummary.ts`, `timeStats.ts`, `openingReport.ts`, `repertoireGaps.ts`, `endgameFilter.ts`), `web/src/storage/studies.ts`, and lazy `web/src/utils/coachRepliesLoader.ts`.
- `worker/` (`chess-worker`): Cloudflare Worker + Durable Objects (`LobbyHub.ts` 1,680 lines delegating to `worker/src/hub/` — `types.ts`, `auth.ts`, `games.ts`, `realtime.ts`, `admin.ts`, `tournaments.ts`, `simuls.ts`, `clubs.ts`, `social.ts`, `lichess.ts`; `ChessRoom.ts` 1,001 lines delegating to `worker/src/room/` — `types.ts`, `pgn.ts`, `clocks.ts`, `validation.ts`, `wsHandlers.ts`; pure `tournamentScoring.ts`; HTTP routes under `worker/src/routes/` — `http.ts`, `admin.ts`, `community.ts`), Glicko-2 rating engine (`glicko2.ts`).
- `shared/`: Shared TypeScript protocol definitions (`protocol.ts`, Chess960 generator `chess960.ts`).
- `scripts/`: Asset builders (`setup-pieces.mjs`, `build-puzzles.mjs`, `ensure-web-assets.mjs`), Maia-3 integrity verifier (`verify-maia-onnx.mjs`), practical book generator (`practical-book.py --summary`), and security/CSP lint (`lint.mjs`).

## Key Commands

- Security/CSP lint: `npm run lint`
- Full workspace typecheck: `npm run typecheck`
- Unit & Worker security E2E tests: `npm test` (`npm run test:unit` 137/137, `npm run test:e2e` 17/17)
- Web build (`tsc --noEmit && vite build`): `npm --workspace=web run build`
- Maia-3 ONNX & practical book verification: `node scripts/verify-maia-onnx.mjs && node scripts/verify-practical.mjs`
- Worker local dev: `npm --workspace=worker run dev`
- Web local dev / preview: `npm --workspace=web run dev` / `npm --workspace=web run preview`
- CI pipeline: `.github/workflows/ci.yml` (`lint`, `typecheck`, `build:web`, `test`)

## UI & Theming ("Nane" Design System)

- Theme runtime helper: `web/src/storage/tema.ts` (supports light `#f1efe9`/`#ffffff`, warm charcoal dark `#302e2b`/`#262421`, and system preference).
- CSS tokens in `web/src/index.css`: `--zemin`, `--yuzey`, `--yuzey-2`, `--cizgi`, `--metin`, `--metin-soluk`, `--ana`, `--safran`, `--tehlike`, plus `.saat` tabular numeric display and `.saat-nabiz` calm `<10s` clock pulse (`prefers-reduced-motion` aware).
- Always prefer semantic tokens (`bg-zemin`, `bg-yuzey`, `bg-yuzey-2`, `border-cizgi`, `text-metin`, `text-metin-soluk`, `text-ana`, `text-safran`, `text-tehlike`) over raw slate/zinc/white classes so both light and dark modes maintain accessible contrast.
- Fonts (`@fontsource-variable/montserrat`, `@fontsource-variable/figtree`, `@fontsource/martian-mono`, `OFL-1.1`) are bundled locally via `web/src/main.tsx`.
- Reliability & UX: `ErrorBoundary.tsx` handles `vite:preloadError` stale chunks cleanly; `i18n/index.tsx` supports TR/EN; responsive WebP hero (`queen-hero-{480,800,1200}.webp`) uses Workbox runtime cache; `KeyboardMoveInput.tsx` + `aria-live` enable accessible SAN/UCI input (`K`); `SummaryCard.tsx` offers Key Moments, annotated PGN export & PNG share cards alongside `/api/share/board.svg`; `SettingsModal` offers secret-free JSON backup/restore (`backup.ts`, merge/replace modes).
- Game modes & community: Real-time, Custom Time Odds (`clockOdds`, forced unrated), Correspondence (`1–3 days/move` via DO alarms), Chess960 (`0..959` Scharnagl), Arena (with Berserk), Swiss (`worker/src/swiss.ts` Buchholz tiebreaks), Club Team Battles (`team_battle`), Simultaneous Exhibitions (`SimulPanel.tsx`), Clubs & Teams (`ClubsView.tsx`), Daily Puzzle streaks, Study Focus queue (`StudyFocusStrip.tsx`), Maia-3 bots & analysis, threat arrow (`T`) & `PositionSummaryCard` & `TimeGraph`, Visual Board Editor (`BoardEditorModal.tsx`), Branching Variation Tree (RAV/NAG/comments) & Local Study Notebook (`StudyNotebookDrawer.tsx`), practical opening explorer/30 families/24 guided starter lines/90 authored notes/20 traps/gap finder/FSRS reviews, 110 endgame/technique lessons (30 Syzygy-verified long + 80 drills) + 20 positional studies, and Stockfish WASM analysis.

## Backend Security & Privacy Architecture

- **Admin secrets (`ADMIN_ACCOUNT_CODES`)**: Never store admin codes in `worker/wrangler.toml` or git. Configure strictly via `npx wrangler secret put ADMIN_ACCOUNT_CODES`, verified using constant-time `timingSafeEqualStr`, with live session/socket revocation on rotation. Optional free-tier secrets (`TURNSTILE_SECRET`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `RESEND_API_KEY`) are likewise injected via `wrangler secret put`.
- **Lazy registration & Turnstile**: Initial page visits stay in Guest mode without eager `/api/auth/register` calls; transient `5xx`/`429`/network errors on `/api/auth/me` preserve `localStorage` tokens and retry. New accounts use email + password, with a separate display name, email verification, and hash-based reset links. Optional Cloudflare Turnstile protects `/api/auth/register` and `/api/auth/forgot` when `TURNSTILE_SECRET` & `VITE_TURNSTILE_SITEKEY` are set; bot user agents are blocked (`403`). Guest play stays available. Admin access still uses the `ADMIN_ACCOUNT_CODES` secret.
- **Unified `requireUser()`**: All authenticated `LobbyHub` RPCs enforce session validity, ban status (`allowBanned: true` only for `logoutSession`), and admin roles consistently. Passive Fair Play flags (`worker/src/fairPlay.ts`) are admin-only review signals with zero automatic bans.
- **No secrets in URLs**: Query `?token=`, `?ticket=`, `?authToken=` are rejected (`401`) across HTTP and WebSocket upgrades. `/ws/hub` and `/ws/:code` authenticate via first-message `{ type: 'auth', ... }` over open WebSocket; `/api/rooms/:code/check` accepts `X-Room-Token`.
- **Anti-spoofing & server clock authority**: `LobbyHub.queue_join` derives `{ timeControl, timeKey }` via server `normalizeTimeControl()` and matches on exact `timeControl`; `ChessRoom` strips `#`/reserved words (`sanitizeGuestName`) with `(Misafir)`/`isGuest` labels and uses server-only `turn_ack` EWMA + `lagQuotaMs` bucket without client `thinkMs`.
- **Sharded rate limits, cron & caching**: Persistent rate limits are sharded across 32 `rl-shard-<0..31>` Durable Objects (`getRateLimitStub`); `LobbyHub` uses LRU `userCache`, `openRoomsCache`, and 10s `adminStatsCache`; Worker `[triggers]` cron (`0 3 * * *`) cleans expired data daily; unhandled errors log details server-side and return a sanitized `500` body.
- **Frontend CSP (`web/public/_headers` + `vite.config.ts`)**: Enforces strict `Content-Security-Policy` (SHA-256 hash for `web/index.html` theme script, `'wasm-unsafe-eval'`, `worker-src 'self' blob:`, `challenges.cloudflare.com`, `static.cloudflareinsights.com`, `frame-ancestors 'none'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.

## Licensing

- Stockfish (`GPL-3.0`), Chessground (`GPL-3.0`), piece sets (per-set open licenses), Lichess puzzles (`CC0`), and `@fontsource` fonts (`OFL-1.1`) are documented in `THIRD_PARTY_LICENSES.md` and `web/src/components/AboutLicensesModal.tsx`.

## Cloudflare Deployment

- Backend Worker (`cloudchess`, `worker/wrangler.toml`): `https://cloudchess.dagahmett1221.workers.dev` (Durable Objects: `CHESS_ROOM`, `LOBBY_HUB`; Cron `0 3 * * *`; `ALLOWED_ORIGINS` via `[vars]`; secrets via `wrangler secret put`). Deploy with `npm run deploy:worker`.
- Frontend Cloudflare Pages (`cloudchess-pages`): `https://cloudchess.online` (`https://www.cloudchess.online`, `https://cloudchess-pages.pages.dev`), built with `VITE_WORKER_API_URL`, `VITE_WORKER_WS_URL`, optional `VITE_TURNSTILE_SITEKEY`, and optional `VITE_CF_BEACON_TOKEN`.
- Frontend Static Assets Worker (`cloudchess-web`): `https://cloudchess-web.dagahmett1221.workers.dev`.
