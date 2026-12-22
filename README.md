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
| Play a person | [Find a match](https://cloudchess.online), share a private room or [browse open games](https://cloudchess.online/open). Try Chess960, correspondence chess and time odds. |
| Play a bot | [Choose a bot](https://cloudchess.online/bot), your color and optional piece odds. Maia runs locally after its model loads. Stockfish provides the fallback. |
| Improve a move | [Open the analysis board](https://cloudchess.online/analysis), paste a PGN or FEN, compare variations and save a study. |
| Practice an opening | In [Openings](https://cloudchess.online/openings), choose **My Games** to find gaps, save alternatives and practice replies. |
| Train | [Solve puzzles](https://cloudchess.online/puzzles/training), [try Storm](https://cloudchess.online/puzzles/storm) or [study lessons](https://cloudchess.online/lessons). |
| Plan a week | [Insights](https://cloudchess.online/insights) groups recurring mistakes and suggests practice from analyzed games. |
| Join a community | [Browse clubs](https://cloudchess.online/clubs), [enter tournaments](https://cloudchess.online/tournaments) or [watch live games](https://cloudchess.online/tv). |

## What's new in 5.5.0

The repertoire report compares the first 12 moves of up to 200 recent game records. It counts decisions in completed games with a standard start and a known player color. Each position counts once per game. Coverage measures whether you saved a reply, even if you played a different move. Add a played reply directly from the report or practice up to ten frequent deviations.

The app now prepares these moves in a background worker, reduces the Stockfish hash table on smaller devices and uses system fonts in low-resource mode. The Android build bundles puzzles, lessons, opening data and Stockfish. See the [release notes](CHANGELOG.md) for earlier versions.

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
