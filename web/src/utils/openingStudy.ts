import { Chess } from 'chess.js';
import type { OpeningInfo } from '../hooks/useOpening.ts';
import type { ExplorerMoveItem } from './openingExplorer.ts';

const families: readonly (readonly [string, string, string, string, string?, string?])[] = [
  ['Sicilian Defense', 'Sicilya Savunması', 'Siyah c5 ile d4 karesine baskı kurar. Beyaz d4 sürerse c piyonuyla değişimin hangi dikeyi açacağını incele.', 'Black challenges d4 with c5. If White plays d4, which file will the pawn exchange open for Black?', 'Yarı açık c dikeyi', 'Semi-open c-file'],
  ['Italian Game', 'İtalyan Açılışı', 'c4’teki fil f7’ye bakıyor. Beyaz hızlı bir d4 sürüşü mü, yoksa önce d3 ve rok mu hazırlamalı?', 'The bishop on c4 targets f7. Compare an early d4 with a quieter setup using d3 and castling.', 'd3/c3 merkez zinciri', 'd3/c3 central chain'],
  ['Ruy Lopez', 'İspanyol Açılışı', 'b5’teki fil e5’i savunan ata baskı yapar. Atı almak ile fil çiftini korumak arasında ne fark var?', 'The bishop on b5 pressures the knight defending e5. Compare exchanging that knight with keeping the bishop pair.', 'Kapalı/esnek e4-e5', 'Closed/flexible e4-e5'],
  ["Queen's Gambit", 'Vezir Gambiti', 'Beyaz c4 ile d5’e saldırır. Siyah piyonu alırsa beyazın e4 ile merkezde alan kazanıp kazanamayacağını hesapla.', 'White uses c4 to challenge d5. After a capture on c4, see whether White can gain central space with e4.', 'Karlsbad / izole d piyonu', 'Carlsbad / IQP'],
  ['French Defense', 'Fransız Savunması', 'Beyaz e5 sürerse piyon zincirinin tabanı d4 olur. Siyahın c5 ile bu kareye saldırmasını incele.', 'After White advances e5, the base of the pawn chain is d4. Look at how Black can attack it with c5.', 'd4-e5 kilitli zincir', 'd4-e5 locked chain'],
  ['Caro-Kann Defense', 'Caro-Kann Savunması', 'c6 piyonu d5’i destekler. Siyah e6 sürmeden önce açık renkli filini nasıl geliştirebilir?', 'The c6 pawn supports d5. How can Black develop the light-squared bishop before playing e6?', 'Sağlam c6-d5 / Karlsbad', 'Solid c6-d5 / Carlsbad'],
  ['English Opening', 'İngiliz Açılışı', 'Beyaz c4 ile d5’i kontrol eder. g3 ve Bg2 ile uzun çaprazdan merkeze baskı kurmayı düşün.', 'The c4 pawn controls d5. Consider g3 and Bg2 to pressure the center along the long diagonal.', 'Kanat kontrolü / fianchetto', 'Flank control / fianchetto'],
  ['London System', 'Londra Sistemi', 'Beyaz fili piyon zincirinin dışına çıkarır. Siyah c5 ve Qb6 ile hangi iki piyonu hedefleyebilir?', 'White develops the bishop outside the pawn chain. Which two pawns can Black target with c5 and Qb6?', 'd4-e3-c3 piramidi', 'd4-e3-c3 pyramid'],
  ["King's Indian Defense", 'Şah Hint Savunması', 'Beyazın geniş merkezine karşı siyahın e5 ve c5 sürüşlerini karşılaştır. Hangi piyon değişimleri g7 filini açar?', 'Compare the e5 and c5 breaks against White’s broad center. Which exchanges open the diagonal for the bishop on g7?', 'd5-e4 kapalı zincir', 'd5-e4 locked chain'],
  ['Scotch Game', 'İskoç Açılışı', 'Beyaz d4 ile merkezi erken açar. Değişimden sonra hangi taş tempo kazanarak gelişebilir?', 'White opens the center early with d4. After the exchange, which piece can develop with tempo?', 'Açık d/e hatları', 'Open d/e files'],
  ['Scandinavian Defense', 'İskandinav Savunması', 'Siyah d5 ile hemen merkeze saldırır. Vezir d5’te geri alırsa Nc3 ile kazanılan tempoyu incele.', 'Black challenges the center immediately. If the queen recaptures on d5, look at the tempo gained by Nc3.', 'Caro-Kann benzeri e6-c6', 'Caro-Kann-like e6-c6'],
  ["King's Pawn Game", 'Şah Piyonu Açılışı', 'e4 hem vezirin hem filin yolunu açar. Merkezi destekleyen ve rok hazırlayan bir gelişim hamlesi ara.', 'Playing e4 opens lines for the queen and bishop. Find a developing move that supports the center and prepares castling.', 'Açık merkez', 'Open center'],
  ["Queen's Pawn Game", 'Vezir Piyonu Açılışı', 'd4 piyonu e5’i kontrol eder. c4 ile merkeze baskı yapmayı ve Nf3 ile d4’ü desteklemeyi karşılaştır.', 'The d4 pawn controls e5. Compare challenging the center with c4 and supporting d4 with Nf3.', 'Kapalı/yarı kapalı merkez', 'Closed/semi-closed center'],
  ['Slav Defense', 'Slav Savunması', 'c6 piyonu c8 filini kapatmadan d5’i korur. Beyaz d5 alınca veya e3 oynayınca fil çıkışı kolaylaşır.', 'c6 supports d5 without locking in the light-squared bishop. Look for the right moment to bring Bf5 out.', 'Sağlam c6-d5 üçgeni', 'Solid c6-d5 triangle'],
  ['Semi-Slav Defense', 'Yarı-Slav Savunması', 'c6 ve e6 ile kurulan üçgen sağlamdır; siyah doğru anda dxc4 ve c5/e5 karşı kırışlarını hazırlar.', 'The c6-e6 triangle is rock solid; prepare timely dxc4 followed by c5 or e5 breaks.', 'Meran / c6-d5-e6 üçgeni', 'Meran / c6-d5-e6 triangle'],
  ['Nimzo-Indian Defense', 'Nimzo-Hint Savunması', 'b4 fili c3 atını açmaza alarak e4 karesini kontrol eder. Beyazın duble piyon yapısını veya fil çiftini tart.', 'Bb4 pins the c3 knight to control e4. Weigh doubled pawns against giving up the bishop pair.', 'Asimetrik duble c piyonu', 'Asymmetric doubled c-pawns'],
  ["Queen's Indian Defense", 'Vezir Hint Savunması', 'b6 ve Bb7 ile e4 karesi uzaktan kontrol edilir. Taş aktivitesini ve c5/d5 kırışlarını karşılaştır.', 'Fianchettoing with b6 and Bb7 controls e4 from afar. Look for timely c5 or d5 central breaks.', 'Esnek merkez / fianchetto', 'Flexible center / fianchetto'],
  ['Grünfeld Defense', 'Grünfeld Savunması', 'Siyah beyazın merkez piyonlarını kurmasına izin verir ve d5, c5, Bg7 ile uzaktan yıkmaya çalışır.', 'Black lets White build a broad center and immediately attacks it with c5, Bg7, and pressure on d4.', 'Dinamik merkez gerilimi', 'Dynamic central tension'],
  ['Benoni Defense', 'Benoni Savunması', 'c5 ve d6 asimetrik bir merkez doğurur. Siyah vezir kanadında b5, beyaz merkezde e5 sürüşünü hazırlar.', 'c5 creates an asymmetric center: Black aims for b5 on the queenside while White prepares e5.', 'Asimetrik d5-c5/e6', 'Asymmetric d5-c5/e6'],
  ['Dutch Defense', 'Hollanda Savunması', 'f5 piyonu e4 karesine saldırır. Şah kanadı açılacağı için gelişimi ve e6/g6 yapısını dikkatle kur.', 'f5 fights for e4 immediately. Because it weakens the kingside slightly, coordinate development carefully.', 'e4 kontrolü / şah kanadı', 'e4 fight / kingside'],
  ['Catalan Opening', 'Katalan Açılışı', 'g3 ve Bg2 ile d4/c4 merkezini destekleyen uzun çapraz baskısı kurulur.', 'Bg2 combines Queen’s Gambit pressure with a strong diagonal targeting d5 and b7.', 'Uzun a8-h1 çaprazı', 'Long a8-h1 diagonal'],
  ['Reti Opening', 'Réti Açılışı', 'Merkeze önce taşlarla (Nf3, g3, Bg2, c4) baskı kurulur; piyon kırışı rakibin dizilişine göre seçilir.', 'Control the center with pieces first (Nf3, g3, Bg2, c4) before committing central pawns.', 'Hipermodern fianchetto', 'Hypermodern fianchetto'],
  ["Petrov's Defense", 'Petrov Savunması', 'Siyah hemen e4’e karşı saldırır. Açık e dikeyinde şah güvenliğine ve simetrik tuzaklara dikkat et.', 'Black counter-attacks e4 immediately. Watch the open e-file for pins and tactical traps.', 'Açık e dikeyi', 'Open e-file'],
  ['Vienna Game', 'Viyana Açılışı', 'Nc3 ile e4 desteklenir ve f4 sürüşü hazırlanır. Siyah d5 ile merkezi hemen açmaya çalışabilir.', 'Nc3 supports e4 and prepares f4. Black often strikes back in the center with d5.', 'Açık merkez / f4 saldırısı', 'Open center / f4 attack'],
  ["King's Gambit", 'Şah Gambiti', 'f4 piyonu f dikeyini açıp hızlı gelişim arar. Piyonu savunmaktan ziyade şah güvenliğini öne al.', 'Offering the f-pawn opens the f-file for rapid development. Prioritize piece activity and king safety.', 'Yarı açık f dikeyi', 'Semi-open f-file'],
  ['Four Knights Game', 'Dört At Açılışı', 'Her iki taraf hızlı gelişim sağlar. Simetriyi kırmak için Bb5 veya d4 fikirlerini karşılaştır.', 'Both sides develop smoothly. Compare Bb5 and d4 to break the symmetry constructively.', 'Simetrik e4-e5', 'Symmetric e4-e5'],
  ['Pirc Defense', 'Pirc Savunması', 'Siyah g6-Bg7 ile esnek bekleyip beyazın büyük merkezine e5 veya c5 ile karşı saldırır.', 'Black fianchettoes calmly and plans a counter-strike against White’s broad center with e5 or c5.', 'Hipermodern merkez saldırısı', 'Hypermodern counter-strike'],
  ['Modern Defense', 'Modern Savunma', 'd6 ve g6 esnek bir düzen kurar. Beyazın fazla alan kazanmasını engellemek için zamanında merkez kırışı gerekir.', 'g6 and Bg7 stay flexible; time your c5 or e5 break carefully before White consolidates.', 'Esnek g7 fianchetto', 'Flexible g7 fianchetto'],
  ['Alekhine Defense', 'Alekhine Savunması', 'Nf6 ile beyazın e piyonu ileri çekilip hedef hâline getirilir; d6-c5 ile merkez yıpratılır.', 'Provoke White’s pawns forward with Nf6, then undermine the overextended center with d6 and c5.', 'Aşırı uzamış piyon merkezi', 'Overextended pawn center'],
  ['Philidor Defense', 'Philidor Savunması', 'd6 sağlamdır ancak f8 filini kısmen kısıtlar. Siyah e5’i koruyup c6/Nbd7 ve d5/f5 planlar.', 'd6 is solid though slightly cramped. Aim for harmonious development with Nbd7, c6, and counterplay.', 'Sağlam e5-d6 bariyeri', 'Solid e5-d6 barrier'],
];

export function familyOf(name = '') {
  return families.find(([family]) => name === family || name.startsWith(family + ' ') || name.startsWith(family + ':'));
}

const extraOpeningNames: Record<string, string> = {
  "King's Pawn Opening": 'Şah Piyonu Açılışı',
  "Queen's Pawn Opening": 'Vezir Piyonu Açılışı',
  'Zukertort Opening': 'Zukertort Açılışı',
  "King's Knight Opening": 'Şah Atı Açılışı',
  "Bird's Opening": 'Bird Açılışı',
  'Bird Opening': 'Bird Açılışı',
  'Nimzo-Larsen Attack': 'Nimzo-Larsen Saldırısı',
  'Larsen Opening': 'Larsen Açılışı',
  'Polish Opening': 'Polonya Açılışı',
  'Hungarian Opening': 'Macar Açılışı',
  'Van Geet Opening': 'Van Geet Açılışı',
  'Grob Opening': 'Grob Açılışı',
  'Englund Gambit': 'Englund Gambiti',
  'Budapest Gambit': 'Budapeşte Gambiti',
  'Benko Gambit': 'Benko Gambiti',
  'Old Indian Defense': 'Eski Hint Savunması',
  'Trompowsky Attack': 'Trompowsky Saldırısı',
  'Torre Attack': 'Torre Saldırısı',
  'Colle System': 'Colle Sistemi',
  'Blackmar-Diemer Gambit': 'Blackmar-Diemer Gambiti',
  'Albin Countergambit': 'Albin Karşı Gambiti',
  'Chigorin Defense': 'Chigorin Savunması',
  'Tarrasch Defense': 'Tarrasch Savunması',
  'Center Game': 'Merkez Açılışı',
  "Bishop's Opening": 'Fil Açılışı',
  'Ponziani Opening': 'Ponziani Açılışı',
  'Three Knights Opening': 'Üç At Açılışı',
  'Three Knights Game': 'Üç At Açılışı',
  'Two Knights Defense': 'İki At Savunması',
  'Hungarian Defense': 'Macar Savunması',
  'Owen Defense': 'Owen Savunması',
  'Nimzowitsch Defense': 'Nimzowitsch Savunması',
  'Latvian Gambit': 'Letonya Gambiti',
  'Elephant Gambit': 'Fil Gambiti',
  'Danish Gambit': 'Danimarka Gambiti',
  'Scotch Gambit': 'İskoç Gambiti',
  'Evans Gambit': 'Evans Gambiti',
  'King\'s Gambit Accepted': 'Şah Gambiti Kabul',
  'King\'s Gambit Declined': 'Şah Gambiti Reddedilen',
};

function replaceOpeningPrefix(name: string, english: string, turkish: string): string | null {
  if (name === english) return turkish;
  if (name.startsWith(english + ' ') || name.startsWith(english + ':')) {
    return turkish + name.slice(english.length);
  }
  return null;
}

/** Turkish UI label for a common ECO name. Unmapped names stay in English. */
export function localizeOpeningName(name = '', en = false): string {
  if (!name || en) return name;
  const family = familyOf(name);
  if (family) return name.replace(family[0], family[1]);
  const exact = extraOpeningNames[name];
  if (exact) return exact;
  for (const [english, turkish] of Object.entries(extraOpeningNames)) {
    const replaced = replaceOpeningPrefix(name, english, turkish);
    if (replaced) return replaced;
  }
  return name;
}

export function localizeOpeningLabel(label = '', en = false): string {
  if (!label || en) return label;
  const match = label.match(/^([A-E]\d{2})\s+(.+)$/);
  if (match) return `${match[1]} ${localizeOpeningName(match[2], false)}`;
  return localizeOpeningName(label, false);
}

export function openingStructureOf(name = '', en = false): string | null {
  const family = familyOf(name);
  if (!family) return null;
  return (en ? family[5] : family[4]) ?? null;
}

/** Identifies rare, high-scoring practical moves ("hidden gems") from a game sample. */
export function isHiddenGem(
  move: Pick<ExplorerMoveItem, 'white' | 'draws' | 'black' | 'total'>,
  side: 'w' | 'b',
  positionTotal: number
): boolean {
  if (positionTotal < 200 || move.total < 25) return false;
  const share = move.total / positionTotal;
  return share >= 0.02 && share <= 0.18 && scoreFor(move, side) >= 0.56;
}

export function openingFamilyCount(): number {
  return families.length;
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
