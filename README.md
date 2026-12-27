# CloudChess

[Play online](https://cloudchess.online) · [Android build](android/README.md) · [Türkçe](docs/tr/README.md) · [License](LICENSE)

CloudChess is a chess app for playing, reviewing games and practicing positions from your own games. It runs in a browser and as an Android app. Both clients support English and Turkish.

<p align="center">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/1-play.png" alt="Quick match settings" width="23%">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/2-openings.png" alt="Opening explorer" width="23%">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/3-puzzles.png" alt="Tactical puzzle" width="23%">
  <img src="fastlane/metadata/android/en-US/images/phoneScreenshots/4-bots.png" alt="Bot selection" width="23%">
</p>

## Start playing

| Goal | Where to start |
| --- | --- |
| Play a person | [Find a match](https://cloudchess.online) (Rated or Casual, Bullet through Classical 30+20), share a private room or [browse open games](https://cloudchess.online/open). Try Chess960, correspondence chess and time odds. |
| Play a bot | [Choose a Maia bot, custom Elo (600–2600) or Stockfish 1–8](https://cloudchess.online/bot), switch between Match and **Coach mode**, add a clock, pick a starting opening/repertoire/endgame/FEN or optional piece odds. |
| Improve a move | [Open Analysis Studio](https://cloudchess.online/analysis), paste a PGN or FEN, draw persistent arrows (`[%cal]`/`[%csl]`), run live MultiPV (1/3/5), inspect Masters/Lichess/My Games & Syzygy, scrub the Eval Graph or build interactive studies. |
| Practice an opening | In [Openings](https://cloudchess.online/openings), browse your visual **Repertoire Tree**, drill branches or Cram mode, detect transposition gaps, train multi-move **Opening Traps** and compare against **My Games**. |
| Train | [Solve puzzles](https://cloudchess.online/puzzles/training), [try Storm](https://cloudchess.online/puzzles/storm), drill coordinates or [study 110 endgames, 30 interactive tactics/mate lessons & 32 positional studies](https://cloudchess.online/lessons). |
| Plan a week | [Insights](https://cloudchess.online/insights) scores 6 Aimchess-style skill pillars, breaks down openings & time/phase stats, and schedules personal mistakes in a unified **FSRS Mistake Coach**. |
| Join a community | [Browse clubs](https://cloudchess.online/clubs), [enter tournaments](https://cloudchess.online/tournaments) or [watch live games](https://cloudchess.online/tv). |

## What's new in 5.9.0

- **Visual Opening Arrows, 16 Starter Packs, 44 Traps & 202 Notes:** Transposition-aware **"Explain with arrows"** diagrams across Opening Explorer, Line Workout, and Trap Defense; **16 arrow-annotated Starter Repertoire Packs** (8 White + 8 Black) with 1-click **"Arrow tour"**; **202 curated move notes** and **44 opening traps**.
- **30 Lichess-Style Interactive Tactics & Checkmate Lessons + Annotated Studies:** New **Tactics & Patterns** tab in Lessons covering 12 Checkmate Patterns, 12 Tactical Motifs, and 6 Opening Principles with visual teaching arrows, 3-tier hints, and `clean`/`assisted` mastery; visual teaching arrows on all 30 core Endgame Lessons and **32 arrow-annotated Positional Studies**.
- **Deeper ChessBase Desk, Player Dossier & Local DB:** Live **"Concept arrows"** overlay in Analysis Studio (`PositionSummaryCard`), **First-Move Tendencies** (`1. White`, `vs 1.e4`, `vs 1.d4`) in Player Dossier, and 1-click **Smart Filter Presets** + aggregate W/D/L & Avg Accuracy strip in Local Game DB Search.

See the [release notes](CHANGELOG.md) for 5.8.0 and earlier versions.

## Data and privacy

Local games, studies and training progress live in browser or app storage. The website and Android app have separate storage. Export a JSON backup before moving devices, clearing site data or uninstalling the app. Import it from Settings after selecting the intended account. Keep the file private.

Multiplayer, account services, live TV and online databases need a connection. CloudChess uses Cloudflare Workers and Durable Objects for online play. Online features can also contact Lichess and Chess.com. See [account setup and operations](docs/OPERATIONS.md) and [third-party notices](THIRD_PARTY_LICENSES.md).

## Development

Use Node.js 22.18+ or 24 and npm. A fresh build needs network access for dependencies and missing chess assets.

```sh
npm ci
node scripts/ensure-web-assets.mjs
npm run dev:web
```

In another terminal run `npm --workspace=worker run dev` for the local API. Keep local credentials in the ignored `worker/.dev.vars` file. The deployed client uses its own origin for HTTP and WebSocket connections.

| Directory | Contents |
| --- | --- |
| [web](web) | React, TypeScript, Chessground, Tailwind CSS, Web Workers and the PWA |
| [android](android) | Android activity, offline assets, document picker and APK build |
| [worker](worker) | Cloudflare API, matchmaking, chess rooms and tournament services |
| [shared](shared) | Protocol, chess variants and time controls |
| [scripts](scripts) | Asset generation, performance checks and browser tests |
| [tests](tests) | Unit tests and local Worker integration tests |

### Verify changes

```sh
npm run lint
npm run typecheck
npm test
npm run build:web
node scripts/verify-practical.mjs
node scripts/verify-maia-onnx.mjs
```

For browser checks, install Python Playwright and Chromium. Start `npm --workspace=web run preview -- --host 127.0.0.1 --port 4173 --strictPort`, then run the following in another terminal.

```sh
export BASE=http://127.0.0.1:4173
python scripts/check-navigation.py
python scripts/check-maia.py
python scripts/check-responsive-offline.py
```

Read the [Android instructions](android/README.md) to build, verify or sign an APK. [Design and performance](docs/DESIGN.md) describes the mobile checks and their limitations.

## License

CloudChess is distributed under the [GNU GPL v3](LICENSE). Individual engines, datasets, piece sets and fonts have [separate terms and credits](THIRD_PARTY_LICENSES.md).
