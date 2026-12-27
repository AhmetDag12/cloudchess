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
| Train | [Solve puzzles](https://cloudchess.online/puzzles/training), [try Storm](https://cloudchess.online/puzzles/storm), drill coordinates or [study 26 positional & endgame lessons](https://cloudchess.online/lessons). |
| Plan a week | [Insights](https://cloudchess.online/insights) scores 6 Aimchess-style skill pillars, breaks down openings & time/phase stats, and schedules personal mistakes in a unified **FSRS Mistake Coach**. |
| Join a community | [Browse clubs](https://cloudchess.online/clubs), [enter tournaments](https://cloudchess.online/tournaments) or [watch live games](https://cloudchess.online/tv). |

## What's new in 5.8.0

- **Analysis Studio & ChessBase Desk Tools:** Streamlined 4-tab studio (`Engine`, `Explorer`, `Desk`, `Study`) with Buddy sharpness/only-move badges, **Tactical Analysis** (injecting Stockfish refutation RAV lines + NAGs directly into the variation tree), **Replay Training** (Guess-the-Move), **Position Concepts & Pawn Structure** detection (IQP, Carlsbad, Maróczy, outposts, passed pawns), and one-click **Novelty** checks.
- **MoveTrainer, Starter Packs, Player Dossier & Local DB:** Chessable-style **MoveTrainer** drills with 3-tier hints, 6 curated **Starter Repertoire Packs**, ChessBase-inspired **Player Dossier** scouting (Lichess, Chess.com, CloudChess), and **Local Game Database Search** by position, pawn structure, endgame material, player, ECO, or rating.
- **Insights, Unified Mistake Drills, Puzzles & Lessons:** Background batch Stockfish deep analysis in Insights, 30-minute session-aware tilt, clickable KPI sample drawers, unified `<MistakeDrillCard />`, post-solve tactical motif teaching + `"Why not X?"` Stockfish refutations in Puzzles, Puzzle Storm combo bonuses + inline missed replay, annotated Lessons with Syzygy DTZ/DTM & `clean`/`assisted` mastery tiers, and Coordinate Trainer 8×8 weakness heatmap.
- **Live Play, Profile & Community:** Color-coded post-game banners, clickable `PlayerBar` profiles, spectator live eval toggle, `Rated only` room filter, inline tempo/color challenge picker + Head-to-Head + interactive chart + embedded Player Dossier in `FriendProfileModal`, Swiss **Cross-Table** & Performance Elo, spectator simul live clocks, **Club Wall**, and Leaderboard rating distribution & Watch actions.

See the [release notes](CHANGELOG.md) for 5.7.0 and earlier versions.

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
