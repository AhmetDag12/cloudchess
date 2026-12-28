import { Chess } from 'chess.js';
import type { AnalyzedMove, GameAnalysis } from '../engine/analyzer.ts';
import type { PvLine } from '../engine/stockfish.ts';
import {
  addLineToTree,
  getMainlineNodes,
  setNodeComment,
  setNodeShapes,
  toggleNodeNag,
  type BoardAnnotationShape,
  type NagSymbol,
  type VariationTree,
} from './variationTree.ts';

export type BuddySharpnessKind = 'only_move' | 'sharp' | 'clear' | 'flexible';

export interface BuddySharpness {
  kind: BuddySharpnessKind;
  gapCp: number;
  labelTr: string;
  labelEn: string;
  descTr: string;
  descEn: string;
}

export interface PawnStructureInfo {
  id:
    | 'iqp'
    | 'carlsbad'
    | 'maroczy'
    | 'french_chain'
    | 'kid_chain'
    | 'caro_slav'
    | 'hanging_pawns'
    | 'stonewall'
    | 'hedgehog'
    | 'benoni' | 'boleslavsky'
    | 'symmetrical';
  labelTr: string;
  labelEn: string;
  planTr: string;
  planEn: string;
}

export interface PositionConceptReport {
  structure: PawnStructureInfo | null;
  threats: Array<{ tr: string; en: string }>;
  plans: Array<{ tr: string; en: string }>;
  concepts: Array<{ tr: string; en: string }>;
  keySquares: Array<{ square: string; brush: 'green' | 'yellow' | 'red' | 'blue' }>;
}

export type ReplayGuessGrade = 'exact' | 'strong_alt' | 'playable' | 'inaccurate' | 'blunder';

export interface ReplayGuessResult {
  grade: ReplayGuessGrade;
  score: number;
  cpLoss: number;
  labelTr: string;
  labelEn: string;
}

export function lineScoreForTurnCp(line: Pick<PvLine, 'cp' | 'mate'>, turn: 'w' | 'b'): number {
  const sign = turn === 'w' ? 1 : -1;
  if (line.mate !== undefined) {
    const signedMate = line.mate * sign;
    return signedMate > 0 ? 10_000 - Math.min(99, Math.abs(line.mate)) * 20 : -10_000 + Math.min(99, Math.abs(line.mate)) * 20;
  }
  return (line.cp ?? 0) * sign;
}

/**
 * ChessBase Buddy Engine sharpness / forced-move indicator computed from MultiPV #1 vs #2.
 */
export function computeBuddySharpness(
  lines: PvLine[] | undefined,
  turn: 'w' | 'b'
): BuddySharpness | null {
  if (!lines || lines.length < 2) return null;
  const s1 = lineScoreForTurnCp(lines[0], turn);
  const s2 = lineScoreForTurnCp(lines[1], turn);
  const gap = Math.max(0, Math.round(s1 - s2));
  if (gap >= 150) {
    return {
      kind: 'only_move',
      gapCp: gap,
      labelTr: 'Tek hamle!',
      labelEn: 'Only move!',
      descTr: 'İkinci en iyi hamle belirgin kayıp veriyor — zorunlu devam.',
      descEn: 'The second-best move drops sharply — this continuation is forced.',
    };
  }
  if (gap >= 75) {
    return {
      kind: 'sharp',
      gapCp: gap,
      labelTr: 'Keskin',
      labelEn: 'Sharp',
      descTr: 'En iyi hamle ile alternatif arasında net fark var.',
      descEn: 'Clear accuracy gap between the top move and alternatives.',
    };
  }
  if (gap >= 35) {
    return {
      kind: 'clear',
      gapCp: gap,
      labelTr: 'Net tercih',
      labelEn: 'Clear edge',
      descTr: 'İlk hamle hafif ama hissedilir üstünlük koruyor.',
      descEn: 'Top move keeps a modest but meaningful edge.',
    };
  }
  return {
    kind: 'flexible',
    gapCp: gap,
    labelTr: 'Esnek',
    labelEn: 'Flexible',
    descTr: 'Birden fazla eşit güçte aday hamle bulunuyor.',
    descEn: 'Multiple candidate moves are roughly equal in strength.',
  };
}

/**
 * Classifies classic chess pawn structures from a FEN for both Analysis Plans and Local DB Search.
 */
export function classifyPawnStructure(fen: string): PawnStructureInfo | null {
  const boardStr = (fen || '').split(' ')[0];
  if (!boardStr) return null;
  const whitePawns = new Set<string>();
  const blackPawns = new Set<string>();
  const whiteFiles = new Set<number>();
  const blackFiles = new Set<number>();

  const ranks = boardStr.split('/');
  if (ranks.length !== 8) return null;
  const files = 'abcdefgh';

  for (let r = 0; r < 8; r++) {
    let f = 0;
    for (const ch of ranks[r]) {
      if (ch >= '1' && ch <= '8') {
        f += Number(ch);
      } else {
        const sq = `${files[f]}${8 - r}`;
        if (ch === 'P') {
          whitePawns.add(sq);
          whiteFiles.add(f);
        } else if (ch === 'p') {
          blackPawns.add(sq);
          blackFiles.add(f);
        }
        f++;
      }
    }
  }

  // Stonewall (White d4+e3+f4+c3 or Black d5+e6+f5+c6)
  if (
    (whitePawns.has('d4') && whitePawns.has('e3') && whitePawns.has('f4') && whitePawns.has('c3')) ||
    (blackPawns.has('d5') && blackPawns.has('e6') && blackPawns.has('f5') && blackPawns.has('c6'))
  ) {
    return {
      id: 'stonewall',
      labelTr: 'Taş Duvar (Stonewall)',
      labelEn: 'Stonewall',
      planTr: 'e5/e4 karakolunu kontrol et, kötü fili değiş ve şah kanadı atağı kur.',
      planEn: 'Control the e5/e4 outpost, trade the bad bishop, and build a kingside attack.',
    };
  }

  // Hedgehog (Black a6+b6+d6+e6 without c-pawn, White c4+e4)
  if (
    blackPawns.has('a6') &&
    blackPawns.has('b6') &&
    blackPawns.has('d6') &&
    blackPawns.has('e6') &&
    !blackFiles.has(2)
  ) {
    return {
      id: 'hedgehog',
      labelTr: 'Kirpi Yapısı (Hedgehog)',
      labelEn: 'Hedgehog Structure',
      planTr: 'Siyah sabırla ...b5 ve ...d5 kırışlarını hazırlar; Beyaz f4-f5 veya b4 baskısı kurar.',
      planEn: 'Black coils for ...b5 and ...d5 breaks; White probes with f4-f5 or queenside pressure.',
    };
  }

  if (whitePawns.has('d5') && whitePawns.has('e4') && blackPawns.has('c5') && blackPawns.has('d6') && !blackFiles.has(4)) {
    return { id:'benoni', labelTr:'Benoni', labelEn:'Benoni',
      planTr:'Beyaz e5 ile merkezi açar. Siyah b5 sürüşüyle vezir kanadında karşı oyun arar.',
      planEn:'White opens the centre with e5. Black seeks counterplay with b5 on the queenside.' };
  }
  if (whitePawns.has('e4') && !whiteFiles.has(3) && !whitePawns.has('c4') && blackPawns.has('e5') && blackPawns.has('d6') && !blackFiles.has(2)) {
    return { id:'boleslavsky', labelTr:'Boleslavsky', labelEn:'Boleslavsky',
      planTr:'Beyaz d5 karesini ve geri d6 piyonunu hedefler. Siyah d5 sürüşünü hazırlar.',
      planEn:'White targets the d5 hole and backward d6 pawn. Black prepares the d5 break.' };
  }

  // Maróczy Bind (White c4+e4 with no d-pawn, Black d6+c5 or e6)
  if (whitePawns.has('c4') && whitePawns.has('e4') && !whiteFiles.has(3) && blackPawns.has('d6')) {
    return {
      id: 'maroczy',
      labelTr: 'Maróczy Kıskacı',
      labelEn: 'Maróczy Bind',
      planTr: 'Beyaz d5 karesini ve alan üstünlüğünü korur; Siyah ...b5 veya ...d5 kırışını arar.',
      planEn: 'White clamps d5 and space; Black prepares ...b5 or ...d5 pawn breaks.',
    };
  }

  // French Pawn Chain (White d4+e5 vs Black d5+e6)
  if (whitePawns.has('d4') && whitePawns.has('e5') && blackPawns.has('d5') && blackPawns.has('e6')) {
    return {
      id: 'french_chain',
      labelTr: 'Fransız Piyon Zinciri',
      labelEn: 'French Pawn Chain',
      planTr: 'Siyah ...c5 ve ...f6 ile zincir tabanına saldırır; Beyaz şah kanadında alan ve f4-f5 arar.',
      planEn: 'Black attacks the chain base with ...c5 and ...f6; White expands on the kingside (f4-f5).',
    };
  }

  // King's Indian Chain (White d5+e4 vs Black d6+e5)
  if (whitePawns.has('d5') && whitePawns.has('e4') && blackPawns.has('d6') && blackPawns.has('e5')) {
    return {
      id: 'kid_chain',
      labelTr: 'Şah Hint Zinciri',
      labelEn: "King's Indian Chain",
      planTr: 'Beyaz c4-c5 ile vezir kanadını yarar; Siyah ...f5-f4 ile şah kanadı atağı başlatır.',
      planEn: 'White breaks on the queenside with c4-c5; Black launches a kingside storm via ...f5-f4.',
    };
  }

  // Carlsbad Structure (White d4 without c-pawn, Black c6/d5 without e-pawn)
  if (
    whitePawns.has('d4') &&
    !whiteFiles.has(2) &&
    blackPawns.has('c6') &&
    blackPawns.has('d5') &&
    !blackFiles.has(4)
  ) {
    return {
      id: 'carlsbad',
      labelTr: 'Carlsbad Yapısı',
      labelEn: 'Carlsbad Structure',
      planTr: 'Beyaz b4-b5 azınlık saldırısı veya e3-e4 merkez kırışı yapar; Siyah e4 karesine oynar.',
      planEn: 'White plays the b4-b5 minority attack or central e3-e4; Black fights for the e4 outpost.',
    };
  }

  // Isolated Queen's Pawn (IQP)
  const whiteIqp = whitePawns.has('d4') && !whiteFiles.has(2) && !whiteFiles.has(4);
  const blackIqp = blackPawns.has('d5') && !blackFiles.has(2) && !blackFiles.has(4);
  if (whiteIqp || blackIqp) {
    return {
      id: 'iqp',
      labelTr: 'İzole Vezir Piyonu (IQP)',
      labelEn: "Isolated Queen's Pawn (IQP)",
      planTr: whiteIqp
        ? 'Beyaz e5 karakolu, d4-d5 kırışı ve taş aktivitesi arar; Siyah d5 karesini bloke edip taş değişir.'
        : 'Siyah e4 karakolu ve ...d5-d4 aktivitesi arar; Beyaz d4 karesini bloke edip oyunsonuna geçer.',
      planEn: whiteIqp
        ? 'White seeks active piece play, e5 outpost and d4-d5 break; Black blockades d5 and trades into an endgame.'
        : 'Black seeks piece activity and ...d5-d4; White blockades d4 and simplifies toward an endgame.',
    };
  }

  // Hanging Pawns (c4+d4 without b/e pawns, or c5+d5 without b/e pawns)
  const whiteHanging = whitePawns.has('c4') && whitePawns.has('d4') && !whiteFiles.has(1) && !whiteFiles.has(4);
  const blackHanging = blackPawns.has('c5') && blackPawns.has('d5') && !blackFiles.has(1) && !blackFiles.has(4);
  if (whiteHanging || blackHanging) {
    return {
      id: 'hanging_pawns',
      labelTr: 'Asılı Piyonlar',
      labelEn: 'Hanging Pawns',
      planTr: 'Merkez alanını koru ve doğru anda d4-d5 / c4-c5 ilerle; rakip bu piyonları sabitleyip zayıflatmak ister.',
      planEn: 'Use central space and push d4-d5/c4-c5 at the right moment; the defender tries to blockade and target them.',
    };
  }

  // Caro-Kann / Slav half-open structure
  if ((blackPawns.has('c6') && blackPawns.has('d5') && !blackPawns.has('e6')) || (whitePawns.has('c3') && whitePawns.has('d4') && !whitePawns.has('e3'))) {
    return {
      id: 'caro_slav',
      labelTr: 'Caro-Kann / Slav Yapısı',
      labelEn: 'Caro-Kann / Slav Structure',
      planTr: 'Sağlam merkez piyonlarını koru, açık fili dışarı çıkar ve ...c5 / c4 kırışıyla denge kur.',
      planEn: 'Keep a solid center, develop the light-squared bishop outside the chain, and prepare the c-pawn break.',
    };
  }

  // Symmetrical structure check (same files occupied with >=5 pawns each)
  if (whitePawns.size >= 5 && whitePawns.size === blackPawns.size) {
    let sameFiles = true;
    for (const f of whiteFiles) {
      if (!blackFiles.has(f)) {
        sameFiles = false;
        break;
      }
    }
    if (sameFiles) {
      return {
        id: 'symmetrical',
        labelTr: 'Simetrik Piyon Yapısı',
        labelEn: 'Symmetrical Structure',
        planTr: 'Açık dikeyleri kalelerle kap, taş koordinasyonunu artır ve asimetrik piyon kırışı kolla.',
        planEn: 'Seize open files with rooks, improve piece harmony, and look for a timely pawn break.',
      };
    }
  }

  return null;
}

/**
 * Deterministic DecodeChess-style Threats · Plans · Concepts summary for Analysis Studio.
 */
export function analyzePositionConcepts(
  fen: string,
  threatSan?: string | null
): PositionConceptReport {
  const structure = classifyPawnStructure(fen);
  const threats: Array<{ tr: string; en: string }> = [];
  const plans: Array<{ tr: string; en: string }> = [];
  const concepts: Array<{ tr: string; en: string }> = [];
  const keySquares: Array<{ square: string; brush: 'green' | 'yellow' | 'red' | 'blue' }> = [];

  if (threatSan) {
    threats.push({
      tr: `Rakibin aktif tehdidi: ${threatSan}`,
      en: `Opponent's active threat: ${threatSan}`,
    });
  }

  if (structure) {
    plans.push({ tr: structure.planTr, en: structure.planEn });
  }

  try {
    const chess = new Chess(fen);
    const turn = chess.turn();
    const board = chess.board();
    const files = 'abcdefgh';

    if (chess.isCheck()) {
      threats.push({
        tr: 'Şah tehdit altında — şahtan çıkma zorunlu.',
        en: 'King is in check — must respond immediately.',
      });
    }

    // Track pawn files, bishop pair, and castled king status
    const wPawnFiles = new Array(8).fill(0);
    const bPawnFiles = new Array(8).fill(0);
    let wBishops = 0;
    let bBishops = 0;
    let wKingSq = '';
    let bKingSq = '';
    let nonKingCount = 0;

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (!cell) continue;
        const sq = `${files[f]}${8 - r}`;
        if (cell.type !== 'k') nonKingCount++;
        if (cell.type === 'p') {
          if (cell.color === 'w') wPawnFiles[f]++;
          else bPawnFiles[f]++;
        } else if (cell.type === 'b') {
          if (cell.color === 'w') wBishops++;
          else bBishops++;
        } else if (cell.type === 'k') {
          if (cell.color === 'w') wKingSq = sq;
          else bKingSq = sq;
        }
      }
    }

    // Open & semi-open files
    const openFiles: string[] = [];
    for (let f = 0; f < 8; f++) {
      if (wPawnFiles[f] === 0 && bPawnFiles[f] === 0) {
        openFiles.push(files[f]);
      }
    }
    if (openFiles.length > 0 && openFiles.length <= 3) {
      concepts.push({
        tr: `Açık dikey: ${openFiles.join(', ')} — kaleler için doğal hedef.`,
        en: `Open file${openFiles.length > 1 ? 's' : ''}: ${openFiles.join(', ')} — prime lanes for rooks.`,
      });
    }

    // Bishop pair
    if (wBishops >= 2 && bBishops < 2) {
      concepts.push({
        tr: 'Beyaz fil çiftine sahip — konumu açmak lehine.',
        en: 'White holds the bishop pair — opening the position favors White.',
      });
    } else if (bBishops >= 2 && wBishops < 2) {
      concepts.push({
        tr: 'Siyah fil çiftine sahip — uzun çaprazlarda baskı kurabilir.',
        en: 'Black holds the bishop pair — strong on open diagonals.',
      });
    }

    // Center king warning in middlegame
    const moveNum = Number.parseInt(fen.split(' ')[5] || '1', 10) || 1;
    if (nonKingCount >= 14 && moveNum >= 8) {
      if (wKingSq === 'e1') {
        threats.push({
          tr: 'Beyaz şah hâlâ merkezde (e1) — rok veya merkez kontrolü kritik.',
          en: 'White king is still in the center (e1) — castling or central shelter is urgent.',
        });
        keySquares.push({ square: 'e1', brush: 'red' });
      }
      if (bKingSq === 'e8') {
        threats.push({
          tr: 'Siyah şah hâlâ merkezde (e8) — merkez hatları açılabilir.',
          en: 'Black king is still in the center (e8) — central files may open dangerously.',
        });
        keySquares.push({ square: 'e8', brush: 'red' });
      }
    }

    // Detect passed pawns
    for (let r = 1; r <= 6; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (!cell || cell.type !== 'p') continue;
        const rankNum = 8 - r;
        let passed = true;
        for (let df = -1; df <= 1; df++) {
          const nf = f + df;
          if (nf < 0 || nf > 7) continue;
          if (cell.color === 'w') {
            for (let nr = 0; nr < r; nr++) {
              const other = board[nr][nf];
              if (other && other.type === 'p' && other.color === 'b') passed = false;
            }
          } else {
            for (let nr = r + 1; nr < 8; nr++) {
              const other = board[nr][nf];
              if (other && other.type === 'p' && other.color === 'w') passed = false;
            }
          }
        }
        if (passed && ((cell.color === 'w' && rankNum >= 4) || (cell.color === 'b' && rankNum <= 5))) {
          const sq = `${files[f]}${rankNum}`;
          concepts.push({
            tr: `${cell.color === 'w' ? 'Beyaz' : 'Siyah'} geçer piyon (${sq}) — ilerlet veya bloke et.`,
            en: `${cell.color === 'w' ? 'White' : 'Black'} passed pawn on ${sq} — push or blockade.`,
          });
          keySquares.push({ square: sq, brush: cell.color === turn ? 'green' : 'yellow' });
          break;
        }
      }
    }

    if (plans.length === 0) {
      if (nonKingCount <= 10) {
        plans.push({
          tr: 'Oyunsonu: Şahı merkezileştir, geçer piyon oluştur ve aktif kale konumları ara.',
          en: 'Endgame: Activate the king toward the center, create a passed pawn, and keep rooks active.',
        });
      } else {
        plans.push({
          tr: 'En az aktif taşını geliştir, merkez karelerini kontrol et ve zayıf piyonlara baskı kur.',
          en: 'Improve your least active piece, fight for central squares, and pressure weak pawns.',
        });
      }
    }
  } catch {
    // ignore malformed FEN
  }

  return {
    structure,
    threats: threats.slice(0, 3),
    plans: plans.slice(0, 2),
    concepts: concepts.slice(0, 3),
    keySquares: keySquares.slice(0, 4),
  };
}

/**
 * Shared key moments extractor used by both GuidedReviewBar and SummaryCard
 * so both surfaces always step through the exact same critical moments.
 */
export function extractUnifiedKeyMoments(moves: AnalyzedMove[]): AnalyzedMove[] {
  return moves.filter(
    (m) =>
      m.classification === 'Blunder' ||
      m.classification === 'Miss' ||
      m.classification === 'Mistake' ||
      m.classification === 'Brilliant' ||
      m.classification === 'Great'
  );
}

/**
 * ChessBase Tactical Analysis: injects NAGs, best-line variation branches,
 * [%cal] arrows, and bilingual tactical notes directly into the VariationTree.
 */
export function injectTacticalAnalysisIntoTree(
  tree: VariationTree,
  analysis: GameAnalysis,
  lang: 'tr' | 'en'
): { tree: VariationTree; annotatedCount: number } {
  const en = lang === 'en';
  const mainline = getMainlineNodes(tree);
  let nextTree = tree;
  let annotatedCount = 0;

  for (const mv of analysis.moves) {
    const node = mainline[mv.ply - 1];
    if (!node) continue;

    let nag: NagSymbol | null = null;
    if (mv.classification === 'Blunder') nag = '??';
    else if (mv.classification === 'Mistake' || mv.classification === 'Miss') nag = '?';
    else if (mv.classification === 'Inaccuracy') nag = '?!';
    else if (mv.classification === 'Brilliant') nag = '!!';
    else if (mv.classification === 'Great') nag = '!';

    if (!nag) continue;
    annotatedCount++;

    // Add NAG if not already present
    const curNode = nextTree.nodes[node.id];
    if (curNode && !(curNode.nags ?? []).includes(nag)) {
      nextTree = toggleNodeNag(nextTree, node.id, nag);
    }

    // Add tactical arrow(s) on critical errors or brilliant moves
    const shapes: BoardAnnotationShape[] = [];
    if (
      (mv.classification === 'Blunder' || mv.classification === 'Mistake' || mv.classification === 'Miss') &&
      mv.bestMoveUci &&
      mv.bestMoveUci.length >= 4
    ) {
      shapes.push({
        orig: mv.bestMoveUci.slice(0, 2),
        dest: mv.bestMoveUci.slice(2, 4),
        brush: 'green',
      });
    } else if ((mv.classification === 'Brilliant' || mv.classification === 'Great') && mv.uci.length >= 4) {
      shapes.push({
        orig: mv.uci.slice(0, 2),
        dest: mv.uci.slice(2, 4),
        brush: 'blue',
      });
    }

    if (shapes.length > 0 && !(nextTree.nodes[node.id]?.shapes?.length)) {
      nextTree = setNodeShapes(nextTree, node.id, shapes);
    }

    // Inject compact note if node has no user comment yet
    const existingComment = nextTree.nodes[node.id]?.comment?.trim();
    if (!existingComment) {
      const drop = Math.round(mv.winDrop);
      let note = '';
      if (mv.classification === 'Blunder' || mv.classification === 'Mistake' || mv.classification === 'Miss') {
        const bestLabel = mv.bestMoveSan ? (en ? `Better was ${mv.bestMoveSan}` : `Daha iyisi ${mv.bestMoveSan}`) : '';
        note = en
          ? `${mv.classification} (-${drop}% win). ${bestLabel}.`.trim()
          : `${mv.classification === 'Blunder' ? 'Büyük hata' : mv.classification === 'Miss' ? 'Kaçan fırsat' : 'Hata'} (-%${drop}). ${bestLabel}.`.trim();
      } else if (mv.classification === 'Brilliant') {
        note = en ? 'Brilliant move!' : 'Parlak hamle!';
      } else if (mv.classification === 'Great') {
        note = en ? 'Only strong move in a critical spot.' : 'Kritik konumda tek güçlü hamle.';
      }
      if (note) {
        nextTree = setNodeComment(nextTree, node.id, note);
      }
    }

    // Insert best continuation as side variation from parent node on Blunder / Mistake / Miss
    if (
      (mv.classification === 'Blunder' || mv.classification === 'Mistake' || mv.classification === 'Miss') &&
      mv.pvUci &&
      mv.pvUci.length > 0 &&
      mv.bestMoveUci !== mv.uci
    ) {
      const parentId = nextTree.nodes[node.id]?.parentId ?? 'root';
      const branch = addLineToTree(nextTree, parentId, mv.pvUci.slice(0, 5));
      nextTree = branch.tree;
    }
  }

  return { tree: nextTree, annotatedCount };
}

/**
 * Grades a Replay Training (ChessBase Guess-the-Move) attempt against both
 * the game's played move and optional Stockfish cp loss.
 */
export function gradeReplayGuess(opts: {
  playedUci: string;
  gameMoveUci: string;
  bestMoveUci?: string;
  cpLoss?: number;
}): ReplayGuessResult {
  const cleanPlayed = opts.playedUci.toLowerCase();
  const cleanGame = opts.gameMoveUci.toLowerCase();
  const cleanBest = opts.bestMoveUci?.toLowerCase();
  const cpLoss = Math.max(0, Math.round(opts.cpLoss ?? 0));

  if (cleanPlayed === cleanGame) {
    return {
      grade: 'exact',
      score: 100,
      cpLoss: 0,
      labelTr: 'Tam isabet! Maçtaki hamleyi buldun.',
      labelEn: 'Exact match! You found the game move.',
    };
  }
  if (cleanBest && cleanPlayed === cleanBest) {
    return {
      grade: 'strong_alt',
      score: 95,
      cpLoss: 0,
      labelTr: 'Harika alternatif — motorun 1 numaralı hamlesi!',
      labelEn: 'Strong alternative — top engine choice!',
    };
  }
  if (cpLoss <= 45) {
    return {
      grade: 'strong_alt',
      score: 85,
      cpLoss,
      labelTr: 'Çok sağlam alternatif (neredeyse eşit güçte).',
      labelEn: 'Very solid alternative (nearly equal strength).',
    };
  }
  if (cpLoss <= 110) {
    return {
      grade: 'playable',
      score: 60,
      cpLoss,
      labelTr: 'Oynanabilir ama maçtaki hamle daha keskin.',
      labelEn: 'Playable, though the game move is sharper.',
    };
  }
  if (cpLoss <= 220) {
    return {
      grade: 'inaccurate',
      score: 25,
      cpLoss,
      labelTr: 'Hafif hata — konumsal veya taktiksel fırsat kaçıyor.',
      labelEn: 'Inaccurate — misses a stronger idea.',
    };
  }
  return {
    grade: 'blunder',
    score: 0,
    cpLoss,
    labelTr: 'Büyük kayıp — rakibe güçlü karşı şans veriyor.',
    labelEn: 'Serious mistake — gives the opponent a big edge.',
  };
}

export interface ConceptArrowShape {
  orig: string;
  dest?: string;
  brush: 'green' | 'yellow' | 'blue' | 'red';
}

/**
 * Converts pawn structure, open files, passed pawns, and king safety concepts
 * into visual board arrows/highlights for Analysis Studio.
 */
export function getConceptArrows(
  fen: string,
  precomputed?: PositionConceptReport
): ConceptArrowShape[] {
  const report = precomputed ?? analyzePositionConcepts(fen);
  const shapes: ConceptArrowShape[] = [];
  const seen = new Set<string>();
  const push = (s: ConceptArrowShape) => {
    const key = `${s.orig}-${s.dest ?? ''}-${s.brush}`;
    if (seen.has(key) || shapes.length >= 6) return;
    seen.add(key);
    shapes.push(s);
  };

  // 1. Pawn structure strategic arrows
  switch (report.structure?.id) {
    case 'iqp':
      push({ orig: 'd4', dest: 'd5', brush: 'blue' });
      push({ orig: 'e5', brush: 'green' });
      break;
    case 'carlsbad':
      push({ orig: 'b2', dest: 'b5', brush: 'blue' });
      push({ orig: 'c6', brush: 'red' });
      push({ orig: 'e3', dest: 'e4', brush: 'yellow' });
      break;
    case 'french_chain':
      push({ orig: 'c5', dest: 'd4', brush: 'red' });
      push({ orig: 'f2', dest: 'f4', brush: 'blue' });
      break;
    case 'kid_chain':
      push({ orig: 'c4', dest: 'c5', brush: 'blue' });
      push({ orig: 'f5', dest: 'f4', brush: 'red' });
      break;
    case 'maroczy':
      push({ orig: 'c4', dest: 'd5', brush: 'blue' });
      push({ orig: 'e4', dest: 'd5', brush: 'blue' });
      push({ orig: 'd5', brush: 'yellow' });
      break;
    case 'stonewall':
      push({ orig: 'd4', dest: 'e5', brush: 'green' });
      push({ orig: 'f4', dest: 'e5', brush: 'green' });
      push({ orig: 'e5', brush: 'yellow' });
      break;
    case 'hanging_pawns':
      push({ orig: 'c4', dest: 'c5', brush: 'blue' });
      push({ orig: 'd4', dest: 'd5', brush: 'blue' });
      break;
    case 'hedgehog':
      push({ orig: 'b6', dest: 'b5', brush: 'yellow' });
      push({ orig: 'd6', dest: 'd5', brush: 'yellow' });
      break;
    case 'caro_slav':
      push({ orig: 'c6', dest: 'c5', brush: 'blue' });
      push({ orig: 'd4', brush: 'yellow' });
      break;
    default:
      break;
  }

  // 2. Passed pawns, open files, and king safety highlights from board scan
  try {
    const chess = new Chess(fen);
    const board = chess.board();
    const files = 'abcdefgh';
    const wFiles = new Array(8).fill(0);
    const bFiles = new Array(8).fill(0);

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell?.type === 'p') {
          if (cell.color === 'w') wFiles[f]++;
          else bFiles[f]++;
        }
      }
    }

    for (let f = 0; f < 8; f++) {
      if (wFiles[f] === 0 && bFiles[f] === 0) {
        const fileCh = files[f];
        push({ orig: `${fileCh}1`, dest: `${fileCh}8`, brush: 'blue' });
        break;
      }
    }

    // Highlight key squares from conceptReport (passed pawns / exposed kings)
    for (const ks of report.keySquares) {
      const rank = Number(ks.square[1]);
      if (ks.brush === 'green' && rank >= 4 && rank < 8) {
        push({ orig: ks.square, dest: `${ks.square[0]}8`, brush: 'green' });
      } else {
        push({ orig: ks.square, brush: ks.brush });
      }
    }
  } catch {
    // ignore malformed FEN
  }

  return shapes;
}
