# Practical opening sample

The public asset contains aggregate results from the [Lichess rated standard game archives](https://database.lichess.org/) (CC0). The sample takes bytes 0 through 99,999,999 inclusive from each of January and September 2025. These are chronological segments from the start of two months. They do not represent all games or current player strength. No player names or game identifiers are distributed.

Rebuild with Python 3.12, chess 2.0.0, curl and the Zstandard CLI. Run from the repository root after installing the Node dependencies.

```bash
set -e
python -m pip install chess==2.0.0
for month in 01 09; do
  curl -fsSL --range 0-99999999 --max-filesize 100000000 \
    "https://database.lichess.org/standard/lichess_db_standard_rated_2025-${month}.pgn.zst" \
    -o "/tmp/lichess-${month}.zst"
done
sha256sum -c <<'SUMS'
b7f76d5a3f190794db29eca71f034763d26509d4c42d1a0d2c63c132eb558734  /tmp/lichess-01.zst
9cbfe86a7ccc3b44beb1951f4f35810aa586b552753e8365c4e887cd72fdc643  /tmp/lichess-09.zst
SUMS
# Partial frames end with an expected premature end-of-stream warning.
for month in 01 09; do
  zstdcat "/tmp/lichess-${month}.zst" || true
  echo
done | python scripts/practical-book.py > web/public/practical-v1.json
npm run build:openings
node scripts/verify-practical.mjs
```

The input parser expects one movetext line per Lichess game and requires a matching final result. It skips custom setups, absent ratings, unfinished games, correspondence and ultra-bullet. For the first 16 plies it counts each position once per game using legal en passant EPDs. Rows with fewer than 20 observations are omitted before filtering. Each UCI maps to alternating bucket codes and counts. A code equals `12 * ratingIndex + 3 * speedIndex + resultIndex`.

* The rating index uses the arithmetic mean of both ratings rounded to a 200 point band, clamped to 1000 through 2200. The first and last bands include the tails.
* Speed indices correspond to bullet, blitz, rapid, classical. Estimated duration is base seconds plus 40 increments, with lower bounds 29, 179, 479 and 1499 seconds.
* Result indices correspond to White win, draw, Black win.

The tree uses the selected subset, with at least 15 games per move. Percentages at each fork are conditional on that position. The tree prefers opening-evals-v1.json and falls back to the local Stockfish worker. See DEVIR-ANTIGRAVITY.md for depth and sample selection. The sample loads only when selected. Change the asset version in the loader, verifier and service worker when replacing the sample.

## Inspecting Elo-tail coverage (`--summary`) and widening the sample

`scripts/practical-book.py` supports a `--summary` flag that prints aggregate JSON metadata to stderr (without altering the generated book JSON on stdout) including `dates`, `positions`, `edges`, `observationsElo1000`, and `observationsElo2200`:

```bash
for month in 01 09; do
  zstdcat "/tmp/lichess-${month}.zst" || true
  echo
done | python scripts/practical-book.py --summary > /tmp/practical-candidate.json
```

When widening coverage for the `1000` and `2200` Elo-tail bands:

1. Download additional chronological segments or full months (e.g., 4–6 spread across the year) into `/tmp/` and verify their SHA-256 checksums.
2. Build to a **candidate** path first (`/tmp/practical-candidate.json`) — do **not** overwrite the verified `web/public/practical-v1.json` in place.
3. Compare `observationsElo1000` and `observationsElo2200` from `--summary`, plus file size and gzip payload budget.
4. Only when replacing the shipped asset intentionally, write it under a new versioned filename (e.g., `practical-v2.json`), update the loader, `scripts/verify-practical.mjs`, and service worker cache allowlist, and run `node scripts/verify-practical.mjs`.

