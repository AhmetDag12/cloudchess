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
| Train | [Solve puzzles](https://cloudchess.online/puzzles/training), [try Storm](https://cloudchess.online/puzzles/storm), drill coordinates or [study 110 endgames, 30 interactive tactics/mate lessons & 40 positional studies](https://cloudchess.online/lessons). |
| Plan a week | [Insights](https://cloudchess.online/insights) scores 6 Aimchess-style skill pillars, breaks down openings & time/phase stats, and schedules personal mistakes in a unified **FSRS Mistake Coach**. |
| Join a community | [Browse clubs](https://cloudchess.online/clubs), [enter tournaments](https://cloudchess.online/tournaments) or [watch live games](https://cloudchess.online/tv). |

## CloudChess 6.0

Open **Lessons → Endgame workshop → Study variations** for 29 comparative lessons. Try the knight promotion lesson, promote to a queen and select **Compare moves**. Play the mating reply, then switch to the knight line and collect the queen. Return to practice to solve the position.

The 592 guided lessons include 301 comparative studies. In puzzles and lessons, the comparison shows local Stockfish estimates from your side. Authored lines are labelled separately. Analysis does not grade another attempt.

## Guided practice

Open **Lessons → Guided lessons & FSRS review** to study five examples at a time or open a single lesson from its original board. The 299 base lessons combine 118 endgame entries, 32 tactics, 42 positional lessons, 36 pawn tasks and 71 opening chapters. Your own analyzed games appear separately. Use **Study these decisions** in the Stockfish coach to replay up to three critical moments.

Review sessions start without arrows. A missed move or a revealed answer receives **Again**, a hint receives **Hard**, and an independent solve receives **Good**. Early successful practice preserves the next review time. The local backup includes lesson memory. Game decisions reuse the mistake trainer's existing memory. A first-move rehearsal does not complete a full open-ended endgame.

Run `python scripts/check-guided-lessons.py` against the local production preview to verify both languages, knight promotion, due recall and saved game decisions.

## What's new in 5.12.0

- In Openings → Courses, answer five questions for White and Black suggestions. Open a course to print an A4 repertoire or replay two sourced master games with five decisions each.
- Analysis and Insights show who first left a known course position. Jump to the position before the move. Insights can also print a coach card for the current filters.
- In Lessons, use the pawn atlas for 12 structures and 36 board tasks. Coordinates adds square colors, shortest knight paths and 45 blind calculation exercises.
- Style, replay position, atlas progress and practice statistics stay on this device and are included in local backups.

Regenerate the course index with `node scripts/course-index.mjs` after changing a line. To audit the scores, download the [PGN Mentor](https://www.pgnmentor.com/files.html) player ZIP files for Carlsen, Fischer, Giri, Karpov, Kasparov, Kramnik and Nakamura into one folder, then run `python scripts/check-model-games.py FOLDER`. Each game links to its source. Questions and explanations are original. Run `python scripts/check-study.py` with Playwright and a local preview on port 4173 for the bilingual print and navigation checks.

## What's new in 5.11.0

- **14 Opening Masterclass Courses (7W / 7B, 71 Chapters, 914 Explanations):** Adds **Vienna Game**, **Scotch Game**, **Nimzo-Indian Defense**, and **Grünfeld Defense** alongside the 10 existing courses — plus difficulty badges, live TR/EN/ECO course search, a 2.8s **Auto-play tour**, and an interleaved **Mixed Course Exam**.
- **Insights → Course Deep Links & Endgame Rule Flashcards:** Jump straight from an expanded opening row in **Insights** into its full masterclass course, and drill all 16 practical endgame rules in active-recall **Flashcards** mode.
- **66 Curated Arrow Diagrams & 560 Verified Notes:** Zero-duplicate `openingArrows.ts` coverage for all 14 courses plus 560 strict `chess.js`-verified bilingual opening notes (including opponent threats and pitfalls).

See the [release notes](CHANGELOG.md) for 5.10.0 and earlier versions.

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
