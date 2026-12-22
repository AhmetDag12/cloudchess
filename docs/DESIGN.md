# Design and performance

CloudChess prioritizes the task on each screen. Time controls and color precede matchmaking. Open rooms distinguish waiting players from live games. A turn marker and clock position reinforce color. Confirmation dialogs protect against accidental resignation. The puzzle board and actions come before statistics. Review, moves and analysis tools have separate views.

The menu targets 44 × 44 CSS pixels for touch controls. Keyboard focus has a visible outline. Labels and shapes reinforce status colors. See [WCAG target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html), [use of color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) and [focus visibility](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html).

On devices reporting at most four CPU cores or 4 GB of memory, with data saver enabled or on a 2G connection, the client uses platform fonts and limits compositing effects. Stockfish runs on one thread with 8, 16 or 32 MB of hash memory. Background opening replay shares validated moves across the report, practice and explorer. Without module workers, the parser yields between small batches.

The 5.5.0 web layout check covered 15 routes in two languages at eight viewport sizes from 320 × 740 to 1440 × 900. No horizontal document overflow was observed. This is a layout test. Real device performance, accessibility conformance and task completion require separate evaluation.

[Detailed Turkish design notes](../TASARIM.md) · [Earlier performance checks](../OPTIMIZASYON.md) · [Practical opening book](../scripts/practical-book.md)
