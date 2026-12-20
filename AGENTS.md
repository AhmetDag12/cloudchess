# CloudChess Project Rules

## Language, UI & Product Constraints
- Keep all user-facing UI strictly bilingual (**Turkish / English**) via `useI18n()` / `uiText(...)`. Respond to the user concisely in Turkish with clickable `file://` links.
- Use Nane semantic color tokens (`bg-zemin`, `bg-yuzey`, `bg-yuzey-2`, `border-cizgi`, `text-metin`, `text-metin-soluk`, `text-ana`, `text-safran`, `text-tehlike`) instead of hardcoded slate/zinc/white utility classes.
- Progress stays local in the browser. Do not add gamification pressure (shops, quests, rewards, or forced daily login streaks).

## TypeScript, Tests & Data Invariants
- Use explicit `.ts` extensions on relative imports inside `worker/src/**` (and pure `web/src/utils/*.ts` modules imported by Node tests) so `tests/unit.test.mjs` and `worker-security.test.mjs` resolve cleanly under Node ESM.
- Root `tests/unit.test.mjs` cannot resolve packages installed only in `web/package.json` (e.g., `ts-fsrs`). Re-export needed symbols (like `Rating` in `openingReview.ts` or `State` in `repertoireStats.ts`) from the `web/src/utils/*.ts` module under test.
- Keep `web/src/data/openingTraps.ts` explicitly typed as `[string, string, string, string, string, string, string][]`. Every trap must have a unique 4-field decision FEN, legal strict `chess.js` branches with no loops, and a truthy `moveNote(last.before, last.san, last.after, true)`. After editing `openingTraps.ts`, regenerate `web/src/data/coachReplies.ts` with `node scripts/build-coach-replies.mjs`.
- Preserve `scripts/lint.mjs` invariants: no query-string secrets (`?token=`, `?ticket=`, `?authToken=`), no client `thinkMs`, no `getUserByToken`, no `workers.dev` URLs in `web/` source, and exact CSP SHA-256 hash in `web/public/_headers` / `vite.config.ts`.
- Preserve navigation selectors relied upon by `scripts/check-navigation.py` (`.play-cover`, `.study-link`, `#btn-mobile-menu`).
- After running `npm run build:web`, revert date-only churn via `git checkout -- web/public/sitemap.xml` before committing.

## Git & Deployment Safety
- Create clean scoped commits on `main` only after verification passes.
- Never run `git push` or `npm run deploy:worker` unless the user explicitly approves deploying in the current plan/request.
- Never print, echo, or commit `$CLOUDFLARE_API_TOKEN`, `ADMIN_ACCOUNT_CODES`, or other secrets.
