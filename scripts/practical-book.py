"""Aggregate complete games from Lichess standard rated PGN streams (python -m pip install chess==2.0.0).
Usage: python scripts/practical-book.py < sample.pgn > web/public/practical-v1.json
"""
import json
import re
import sys
from collections import Counter, defaultdict
from functools import lru_cache
import chess

ROOT = chess.Board().epd()
RESULTS = ['1-0', '1/2-1/2', '0-1']
HEADERS = re.compile(r'^\[(Result|WhiteElo|BlackElo|TimeControl|UTCDate|FEN) "([^"]*)"\]')
STRIP = re.compile(r'\{[^}]*\}|\d+\.+')
PLY = 16

@lru_cache(maxsize=150000)
def step(fen, san):
    board = chess.Board(fen)
    move = board.push_san(san)
    return board.epd(), move.uci()

def games():
    tags = {}
    for line in sys.stdin:
        if line.startswith('[Event '):
            tags = {}
        match = HEADERS.match(line)
        if match:
            tags[match[1]] = match[2]
        if not line.startswith('1. ') or 'FEN' in tags or not line.endswith('\n'):
            continue
        result = tags.get('Result')
        if result not in RESULTS or not line.rstrip().endswith(' ' + result):
            continue
        try:
            elo = (int(tags['WhiteElo']) + int(tags['BlackElo'])) / 2
            base, inc = map(int, tags['TimeControl'].split('+'))
            seconds = base + 40 * inc
            if seconds < 29:
                continue
            speed = 0 if seconds < 179 else 1 if seconds < 479 else 2 if seconds < 1499 else 3
            rating = min(6, max(0, int((elo - 900) // 200)))
            code = (rating * 4 + speed) * 3 + RESULTS.index(result)
            seen, path, fen = set(), [], ROOT
            for san in STRIP.sub(' ', line[:4096]).split()[:PLY]:
                if san == result:
                    break
                nxt, uci = step(fen, san)
                if fen not in seen:
                    path.append((fen, uci))
                    seen.add(fen)
                fen = nxt
            if path:
                yield tags['UTCDate'], code, path
        except (KeyError, ValueError):
            continue

def main():
    positions = defaultdict(list)
    dates = Counter()
    for n, (date, code, path) in enumerate(games(), 1):
        dates[date] += 1
        for fen, uci in path:
            positions[fen].append((uci, code))
        if n % 50000 == 0:
            print(n, len(positions), file=sys.stderr)
    out = {}
    for fen, samples in positions.items():
        if len(samples) < 20:
            continue
        moves = defaultdict(Counter)
        for uci, code in samples:
            moves[uci][code] += 1
        out[fen] = {uci: [v for pair in sorted(counts.items()) for v in pair] for uci, counts in moves.items()}
    print(dates, len(out), file=sys.stderr)
    if '--summary' in sys.argv[1:]:
        edges = sum(len(m) for m in out.values())
        elo_1000 = 0
        elo_2200 = 0
        for moves in out.values():
            for arr in moves.values():
                for i in range(0, len(arr), 2):
                    band = arr[i] // 12
                    if band == 0:
                        elo_1000 += arr[i + 1]
                    elif band == 6:
                        elo_2200 += arr[i + 1]
        json.dump(
            dict(
                dates=dict(dates),
                positions=len(out),
                edges=edges,
                observationsElo1000=elo_1000,
                observationsElo2200=elo_2200,
            ),
            sys.stdout,
            indent=2,
        )
        print()
        return
    json.dump(dict(dates=dates, positions=out), sys.stdout, separators=(',', ':'))

if __name__ == '__main__':
    main()
