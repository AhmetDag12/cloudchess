# CloudChess release notes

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
