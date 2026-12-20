---
name: cloudchess-verify
description: >-
  Runs CloudChess's full data-sync, lint, typecheck, unit/Worker E2E tests, web build,
  headless Chromium checks, and (only when explicitly approved) Cloudflare deployment
  verification. Use when verifying CloudChess changes, editing opening/analysis data,
  or preparing/executing a release.
---

# CloudChess Verification & Release Workflow

## 1. Data Regeneration (only when related data changed)
- After modifying `web/src/data/openingTraps.ts` or `web/public/practical-v1.json`:
  ```sh
  node scripts/build-coach-replies.mjs
  ```
  Confirm `decisions` count matches `traps.length`.

## 2. Core Static, Test & Build Chain
Run from `/home/antigravity/AhmetDag12/cloudchess`:
```sh
npm run lint
npm run typecheck
npm test
npm run build:web
git checkout -- web/public/sitemap.xml
node scripts/measure-move-notes.mjs
node scripts/verify-practical.mjs
```
- Confirm `npm test` reports `fail 0` for both unit tests and Worker security E2E tests.
- Check Vite output for `index-*.js` and `coachReplies-*.js` sizes and zero chunk warnings.

## 3. Headless Chromium Smoke Checks
Run against a temporary `vite preview` server (cleaned up automatically via `trap`):
```sh
npm --workspace=web run preview -- --port 4173 --strictPort > /tmp/vite-preview.log 2>&1 &
PREVIEW_PID=$!
trap 'kill $PREVIEW_PID 2>/dev/null || true; wait $PREVIEW_PID 2>/dev/null || true' EXIT
for i in $(seq 1 30); do curl -sf http://127.0.0.1:4173 >/dev/null && break; sleep 0.5; done
BASE_URL=http://127.0.0.1:4173 python3 scripts/check-navigation.py
BASE_URL=http://127.0.0.1:4173 python3 scripts/check-maia.py
BASE_URL=http://127.0.0.1:4173 python3 scripts/check-responsive-offline.py
```

## 4. Approved Deployment & Live Verification (only with explicit user approval)
1. Push `main` (triggers Cloudflare Pages deploy and GitHub Actions):
   `git push origin main`
2. Deploy Cloudflare Worker (never print `$CLOUDFLARE_API_TOKEN`):
   `npm run deploy:worker`
3. Watch both GitHub Actions runs (`CI` and `Check live CloudChess`):
   `gh run list -L 4` then `gh run watch <run-id> --exit-status`
4. Verify live endpoints and Google Sign-In button:
   ```sh
   node scripts/check-production.mjs
   python3 scripts/check-google-button.py
   ```
