"""Read decompressed Lichess evaluation JSONL on stdin and keep matched opening MultiPVs."""
import json
import sys
from pathlib import Path
import chess

book = json.loads(Path('web/public/practical-v1.json').read_text())['positions']
out = {}
for line in sys.stdin:
    if not line.endswith('\n'):
        continue
    item = json.loads(line)
    key = item['fen']
    if key not in book:
        continue
    board = chess.Board(key)
    for ev in item['evals']:
        depth = ev['depth']
        if depth < 12 or depth <= out.get(key, [0])[0] or len(ev['pvs']) < 3:
            continue
        moves = {}
        for pv in ev['pvs'][:5]:
            uci = pv['line'].split()[0]
            if 'cp' in pv and chess.Move.from_uci(uci) in board.legal_moves:
                # Lichess expresses castling as king-to-rook (e1h1).
                moves[board.parse_uci(uci).uci()] = pv['cp']
        if len(moves) != min(5,len(ev['pvs'])):
            continue
        ordered = sorted(moves.items(), key=lambda pair: pair[1], reverse=board.turn)
        out[key] = [depth, ordered]

print(len(out), 'matched MultiPV positions', file=sys.stderr)
json.dump(out, sys.stdout, separators=(',', ':'))
