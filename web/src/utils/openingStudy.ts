import { Chess } from 'chess.js';
import type { OpeningInfo } from '../hooks/useOpening.ts';
import type { ExplorerMoveItem } from './openingExplorer.ts';

const families = [
  ['Sicilian Defense', 'Sicilya Savunması', 'Siyah c5 ile d4 karesine baskı kurar. Beyaz d4 sürerse c piyonuyla değişimin hangi dikeyi açacağını incele.', 'Black challenges d4 with c5. If White plays d4, which file will the pawn exchange open for Black?'],
  ['Italian Game', 'İtalyan Açılışı', 'c4’teki fil f7’ye bakıyor. Beyaz hızlı bir d4 sürüşü mü, yoksa önce d3 ve rok mu hazırlamalı?', 'The bishop on c4 targets f7. Compare an early d4 with a quieter setup using d3 and castling.'],
  ['Ruy Lopez', 'İspanyol Açılışı', 'b5’teki fil e5’i savunan ata baskı yapar. Atı almak ile fil çiftini korumak arasında ne fark var?', 'The bishop on b5 pressures the knight defending e5. Compare exchanging that knight with keeping the bishop pair.'],
  ["Queen's Gambit", 'Vezir Gambiti', 'Beyaz c4 ile d5’e saldırır. Siyah piyonu alırsa beyazın e4 ile merkezde alan kazanıp kazanamayacağını hesapla.', 'White uses c4 to challenge d5. After a capture on c4, see whether White can gain central space with e4.'],
  ['French Defense', 'Fransız Savunması', 'Beyaz e5 sürerse piyon zincirinin tabanı d4 olur. Siyahın c5 ile bu kareye saldırmasını incele.', 'After White advances e5, the base of the pawn chain is d4. Look at how Black can attack it with c5.'],
  ['Caro-Kann Defense', 'Caro-Kann Savunması', 'c6 piyonu d5’i destekler. Siyah e6 sürmeden önce açık renkli filini nasıl geliştirebilir?', 'The c6 pawn supports d5. How can Black develop the light-squared bishop before playing e6?'],
  ['English Opening', 'İngiliz Açılışı', 'Beyaz c4 ile d5’i kontrol eder. g3 ve Bg2 ile uzun çaprazdan merkeze baskı kurmayı düşün.', 'The c4 pawn controls d5. Consider g3 and Bg2 to pressure the center along the long diagonal.'],
  ['London System', 'Londra Sistemi', 'Beyaz fili piyon zincirinin dışına çıkarır. Siyah c5 ve Qb6 ile hangi iki piyonu hedefleyebilir?', 'White develops the bishop outside the pawn chain. Which two pawns can Black target with c5 and Qb6?'],
  ["King's Indian Defense", 'Şah Hint Savunması', 'Beyazın geniş merkezine karşı siyahın e5 ve c5 sürüşlerini karşılaştır. Hangi piyon değişimleri g7 filini açar?', 'Compare the e5 and c5 breaks against White’s broad center. Which exchanges open the diagonal for the bishop on g7?'],
  ['Scotch Game', 'İskoç Açılışı', 'Beyaz d4 ile merkezi erken açar. Değişimden sonra hangi taş tempo kazanarak gelişebilir?', 'White opens the center early with d4. After the exchange, which piece can develop with tempo?'],
  ['Scandinavian Defense', 'İskandinav Savunması', 'Siyah d5 ile hemen merkeze saldırır. Vezir d5’te geri alırsa Nc3 ile kazanılan tempoyu incele.', 'Black challenges the center immediately. If the queen recaptures on d5, look at the tempo gained by Nc3.'],
  ["King's Pawn Game", 'Şah Piyonu Açılışı', 'e4 hem vezirin hem filin yolunu açar. Merkezi destekleyen ve rok hazırlayan bir gelişim hamlesi ara.', 'Playing e4 opens lines for the queen and bishop. Find a developing move that supports the center and prepares castling.'],
  ["Queen's Pawn Game", 'Vezir Piyonu Açılışı', 'd4 piyonu e5’i kontrol eder. c4 ile merkeze baskı yapmayı ve Nf3 ile d4’ü desteklemeyi karşılaştır.', 'The d4 pawn controls e5. Compare challenging the center with c4 and supporting d4 with Nf3.'],
] as const;

export function familyOf(name = '') {
  return families.find(([family]) => name === family || name.startsWith(family + ' ') || name.startsWith(family + ':'));
}

function fold(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('ı','i')
    .replace(/['’.-]/g,'').replace(/\s+/g,' ').trim();
}

export function openingIndex(dict: Record<string, OpeningInfo>) {
  return Object.values(dict).flatMap(info => {
    if (!info.line) return [];
    const family = familyOf(info.name);
    const key = fold([info.eco, info.name, family?.[1], info.line].join(' '));
    return [{ ...info, line: info.line, key, sanKey: fold(info.line), nameKey: fold(info.name), alias: fold(family?.[1] ?? '') }];
  }).sort((a,b) => a.line.length - b.line.length || a.eco.localeCompare(b.eco));
}

export function searchLines(index: ReturnType<typeof openingIndex>, input: string) {
  const query = fold(input.replace(/\b\d+\.+/g, ' '));
  if (!query) return [];
  const parts = query.split(' ');
  // Search SAN in order. A name match at the start outranks a variation
  // that only mentions the family in passing (Italian vs Petrov's Italian).
  if (parts.every(p => /^(?:[kqrbn]?[a-h]?[1-8]?x?[a-h][1-8][+#]?|ooo?)$/.test(p))) {
    return index.filter(row => (' ' + row.sanKey + ' ').includes(' ' + query + ' '))
      .sort((a,b) => Number(b.sanKey.startsWith(query)) - Number(a.sanKey.startsWith(query)));
  }
  const rank = (row: typeof index[number]) =>
    row.nameKey === query || row.alias === query ? 2 :
    row.nameKey.startsWith(query) || row.alias.startsWith(query) ? 1 : 0;
  return index.filter(row => parts.every(part => row.key.includes(part)))
    .sort((a,b) => rank(b) - rank(a));
}

export function replayLine(line: string) {
  const chess = new Chess();
  return line.trim().split(/\s+/).map(san => {
    const move = chess.move(san, { strict: true });
    return { fenBefore: move.before, fenAfter: move.after, from: move.from, to: move.to,
      san: move.san, uci: move.lan };
  });
}

export function notation(moves: string[]) {
  return moves.map((san, i) => i % 2 ? san : `${i / 2 + 1}. ${san}`).join(' ');
}

// An ECO continuation count describes catalog entries, never game results.
export function continuations(index: ReturnType<typeof openingIndex>, history: string[]) {
  const prefix = history.length ? history.join(' ') + ' ' : '';
  const counts = new Map<string, number>();
  for (const row of index) {
    if (!row.line.startsWith(prefix)) continue;
    const move = row.line.slice(prefix.length).split(' ',1)[0];
    counts.set(move, (counts.get(move) ?? 0) + 1);
  }
  return counts;
}

type Results = Pick<ExplorerMoveItem,'white'|'draws'|'black'>;
export function scoreFor(m: Results, color: 'w'|'b') {
  const total = m.white + m.draws + m.black;
  return total ? ((color === 'w' ? m.white : m.black) + m.draws / 2) / total : 0;
}

export function resultWidths(m: Results) {
  const total = m.white + m.draws + m.black;
  if (!total) return [0,0,0];
  const raw = [m.white,m.draws,m.black].map(n => 100*n/total);
  const widths = raw.map(Math.floor);
  const order = [0,1,2].sort((a,b) => (raw[b]-widths[b]) - (raw[a]-widths[a]));
  const rest = 100 - widths.reduce((a,b) => a+b,0);
  for (const i of order.slice(0,rest)) widths[i]++;
  return widths;
}
