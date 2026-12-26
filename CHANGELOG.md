# CloudChess release notes

## 5.7.0

- **Analysis Studio & Studies**: Persist right-click `[%cal]`/`[%csl]` board arrows and highlights per move node, unify lossless PGN export (`buildUnifiedPgn` combining branches, NAGs, arrows, `[%clk]`, and Stockfish `[%eval]`), upgrade desktop layout with an always-visible `VariationMoveTree`, engine pause / MultiPV 1–3–5 / +4 depth / deeper re-analysis, depth-12 threat inspection with clickable 4-ply preview, Masters/Lichess/My Games Explorer with full Master game loading and complete Syzygy WDL/DTZ table, interactive `EvalGraph` (drag-scrub, phase bands, Win%/CP toggle, hover tooltip), `GuidedReviewBar` + clickable `SummaryCard`, and Study chapter strip with Interactive Lesson mode.
- **Insights & Unified FSRS Mistake Coach**: Import Lichess server `[%eval]` tags (`&evals=true`) for instant summary reconstruction, extract Elo/termination metadata, add Aimchess-style pillars (Advantage Conversion, Defensive Resourcefulness, Piece Accuracy, Impulsive vs Time-Trouble errors, Tilt, Opponent Rating Bands, Termination Split) with sortable opening drilldown and blended study queue, and move Mistake Coach to IndexedDB v4 `mistake_cards` FSRS scheduling with 3-tier hints, `best2 <= 50cp` close-alternative acceptance, refutation playback, card suspension, and backup support.
- **Openings Repertoire, Traps & Maia Coach Mode**: Add interactive `RepertoireTreeBrowser` with FSRS maturity badges and transposition detection, preserve `[%cal]`/`[%csl]` shapes, NAGs, opponent move notes, and folders on import/export, add Connected Branch and Cram (no-FSRS) drill modes, re-insert missed cards 2–3 slots later, sum transposition reach probabilities in DAG Gap Finder, upgrade Opening Traps to multi-move defense sequences, and introduce Maia Coach Mode (2-tier hints, optional live EvalBar, ≥150cp blunder retry alert, continue-from-past-ply, timed premoves, human pacing, repertoire-guided sparring, continuous 600–2600 Maia Elo, Stockfish 1–8, 5-way Start Position Picker, and one-click Practice-from-Position bridges across Analysis, Insights, Openings, and Lessons).
- **Live Play Ergonomics & Fair Play**: Add Rated/Casual room toggle and Classical tempos (`30+0`, `30+20`), enforce server-side spectator chat isolation during active games (revealed post-game) and casual-only takebacks, add Move Confirmation (`off`/`correspondence`/`always`), Always Auto-Queen, and Premove toggle in Settings, fix right-click premove cancel pill cleanup (`onPremoveUnset`), mask opponent identity in Zen mode (`PlayerBar`), render `[%clk]` timestamps in `MoveList`, and add post-game "New opponent" quick matchmaking.

## 5.6.0

- **Live Play, Lobby & Bots**: Add Bullet presets (`1+1`, `2+1`), Open Rooms speed filter and color/rated badges, Chess960 vs odds/FEN guards, client FEN validation, live correspondence deadlines, optional bot clocks, custom FEN bot games, Maia download progress, post-game swap/rematch/next-bot/takeback controls, and exact `UCI_Elo` Stockfish fallback.
- **Lichess & TV**: Add Zen mode, toggleable takeback cancel, premove cancel button (`Esc`), 1-click New Seek, own-clock low-time warning, TV frame history scrubber (`←`/`→`/`F`), optional live Stockfish eval bar, and channel matchup previews.
- **Analysis & Insights**: Unify Stockfish/Maia analysis caching across `AnalysisSandboxView` and `ImportGamesModal`, add live MultiPV (1–3 lines), richer tactical/positional move explanations, Insights opening/side/time-control filters, and a direct Coach → Analysis → Retry loop.
- **Openings, Lessons, Puzzles & Trainers**: Bridge multi-move RAV PGN repertoire export, expand to 34 opening traps with an interactive Trap Defense test and 154 curated opening notes covering 100% of starter lines, add FSRS manual override and session recap, add 6 Black-side positional studies (26 total) with search/side filters and keyboard input, add post-solve puzzle move scrubbing, 3 Puzzle Storm presets with Review Queue integration, and untimed/pieces-on-board Coordinate Trainer modes.
- **Community & Worker Reliability**: Abort active rooms cleanly on tournament and simul cancellation, fix Swiss early-cancel Buchholz sorting, cache club average ratings and simul live board clocks, add Club Founder tools (edit description/privacy/pinned notice, rotate invite code, kick member, transfer ownership), add Team Battle club picker, `?simul=` and `?clubInvite=` deep links, and server-side Leaderboard search, pagination, and online-only filtering.
- **Settings, Backup & Accessibility**: Add reusable focus-trapped `ModalShell` and `PieceColorSwatch`, back up sound and cloud-analysis preferences with studies count and replace confirmation, expose Cloud Analysis / Syzygy toggle and Reset-to-Defaults in Settings, and complete ARIA labels and Nane token consistency across views.

## 5.5.0

- Compare saved opening replies against completed games by side. Add a move from the report, practice multiple valid alternatives and update the review schedule.
- Filter waiting and live rooms, search clubs by name or tag and switch between analysis tools and weekly reports.
- Create a room for custom positions and time odds. Confirm before abandoning or restarting a bot game.
- Reduce startup transfers on constrained devices and move personal opening replay off the UI thread. Keep Storm on a deadline and update the coordinate timer separately from its board.
- Build an Android APK with local study assets, Stockfish and Android's document picker.

## 5.4.0

- Automatic puzzle difficulty uses the latest eight distinct first attempts per theme. After four attempts, independent success of at least 75% increases the target by 125. At most 37.5% lowers it by 125. The target stays between 700 and 2600.
- Retry up to 50 puzzles where you used help or made a mistake. A successful unassisted retry removes the puzzle from the queue. Reviews leave ratings, streaks and weekly totals unchanged.

## 5.3.0

- The coach finds recurring mistakes in recent analyzed games, prioritizes worsening trends and links to examples.
- Practice due mistakes in batches of 12 and continue positional lessons through three decisions with progressive hints.

## 5.2.0

- Save study notebooks in IndexedDB, undo a recent deletion and search the full game archive in pages of 25.
- Back up the local archive, study notebooks, opening progress, unfinished lessons and the current player's mistake reviews.
- Count unaided solutions toward scheduled training days and show waiting boards and time remaining in simultaneous exhibitions.
