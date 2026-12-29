import { Chess, type Move } from 'chess.js';
import { explain } from './guidedLessons.ts';

export function exploreNote(m: Move, en: boolean) {
  const b = new Chess(m.after);
  if (b.isCheckmate() || b.isStalemate() || b.isInsufficientMaterial()) return explain(m, en);
  const moves = b.moves({ verbose: true });
  const mate = moves.find((x) => x.san.endsWith('#'));
  if (mate)
    return en
      ? `Check the king before counting material. Your opponent now has mate in one with ${mate.san}.`
      : `Taşları saymadan önce şahına bak. Rakibin şimdi ${mate.san} ile tek hamlede mat edebilir.`;
  const hits = b
    .board()
    .flat()
    .filter(
      (p) =>
        p && p.color === b.turn() && p.type !== 'p' && b.attackers(p.square, m.color).includes(m.to),
    )
    .map((p) => p!.square);
  if (hits.length >= 2)
    return en
      ? `The piece on ${m.to} attacks ${hits.join(', ')} at once. Before taking anything, can your opponent capture the attacker or escape with check?`
      : `${m.to} karesindeki taş aynı anda ${hits.join(', ')} karelerine saldırıyor. Almadan önce hesapla. Rakip saldıran taşı alabilir veya şah çekerek kaçabilir mi?`;
  if (b.inCheck()) {
    const san = moves
      .slice(0, 3)
      .map((v) => v.san)
      .join(' · ');
    if (moves.length === 1)
      return en
        ? `Only ${san} gets out of check. Calculate your next move from that position.`
        : `Şahtan tek kurtuluş ${san}. Sonraki hamleni o konumdan hesapla.`;
    return en
      ? `There are ${moves.length} legal replies to this check. Compare ${san}.`
      : `Bu şah çekişine ${moves.length} yasal yanıt var. Şu hamleleri karşılaştır → ${san}.`;
  }
  const captures = moves.filter((v) => v.to === m.to && v.captured).map((v) => v.san);
  if (captures.length)
    return en
      ? `Your opponent can take on ${m.to} with ${captures.join(' · ')}. Play the capture and look for a stronger reply before recapturing.`
      : `Rakip ${m.to} karesinde alabilir → ${captures.join(' · ')}. Alışı tahtada oyna. Geri almadan önce daha kuvvetli bir ara hamle ara.`;
  return explain(m, en);
}
export function exploreLine(fen: string, pv: string[]) {
  const board = new Chess(fen);
  const line: Move[] = [];
  for (const uci of pv.slice(0, 6)) {
    try {
      line.push(board.move(uci));
    } catch {
      break;
    }
  }
  return line;
}
