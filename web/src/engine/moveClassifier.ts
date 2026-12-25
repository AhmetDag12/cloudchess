export type EvalSource = 'lichess' | 'wasm';
export type Color = 'w' | 'b';
export type Phase = 'before' | 'after';

/**
 * Ham motor değerlendirmesi. cp ya da mate'ten TAM OLARAK biri bulunmalıdır.
 * Elindeki değerler opsiyonelse `toRawEval` ile güvenli şekilde oluştur.
 */
export type RawEval =
  | { source: EvalSource; cp: number; mate?: undefined }
  | { source: EvalSource; mate: number; cp?: undefined };

/**
 * Hamleyi yapan oyuncunun bakış açısından değerlendirme.
 * mate > 0: hamleyi yapan mat edecek, mate < 0: hamleyi yapan mat olacak.
 * mate === 0 yalnızca 'after' fazında anlamlıdır: hamleden sonra sırası gelen
 * taraf mat olmuştur (yani hamleyi yapan matı vermiştir).
 */
export type NormalizedEval =
  | { cp: number; mate?: undefined }
  | { mate: number; cp?: undefined };

export type MoveClass =
  | 'Teori' | 'Parlak' | 'Harika' | 'En İyi'
  | 'İyi' | 'Kaçan' | 'Hatalı' | 'Hata' | 'Büyük Hata';

/** Tüm eşikler tek yerde: ayarlamak ve test etmek kolay olsun diye. */
export const THRESHOLDS = {
  ep: { k: 0.00368208, cpClamp: 1000 },
  alreadyWinningCp: 350, // EP ≈ 0.785
  theory: { maxPly: 20, maxDeltaEP: 0.08 },
  brilliant: {
    minEpAfter: 0.42,
    maxDeltaEP: 0.025,
    maxAltEp: 0.90,
    underpromoMinGap: 0.06,
  },
  great: { minEpAfter: 0.40, minGap: 0.12 },
  allowedMate: { blunderMinEp: 0.25, mistakeMinEp: 0.10 },
  mate: {
    winningMaxDelay: 3,   // kazanan matı en fazla bu kadar uzatmak "En İyi"
    losingSlack: 2,       // mat yerken en fazla bu kadar hızlandırmak "En İyi"
    losingQuickAfter: 3,  // hızlandırılmış mat mesafesi (<=) ...
    losingLongBefore: 6,  // ... ve önceki mat mesafesi (>=) ise "Hatalı"
    stillCrushingEp: 0.85 // matı kaçırsa da hâlâ ezici üstünse "Kaçan" sayılmaz
  },
  delta: {
    best: 0.01,
    good: 0.05,
    inaccuracyMax: 0.10,
    materialBlunderMin: 0.20,
    hardBlunderMin: 0.30,
  },
  missed: {
    minEpAfter: 0.38,
    win: {
      minEp1: 0.72,
      maxEpAfter: 0.62,
      minDelta: 0.12,
      minOpponentPrevLoss: 0.10,
      minGap: 0.15,
    },
  },
  collapse: { minEp1: 0.45, maxEpAfter: 0.20 },
} as const;

const T = THRESHOLDS;

/**
 * Opsiyonel cp/mate değerlerinden güvenli bir RawEval üretir.
 * İkisi de yoksa sessizce 0.5 üretmek yerine hata fırlatır.
 */
export function toRawEval(
  source: EvalSource,
  cp?: number | null,
  mate?: number | null
): RawEval {
  if (mate != null) return { source, mate };
  if (cp != null) return { source, cp };
  throw new Error(`toRawEval: cp ve mate ikisi de yok (kaynak: ${source})`);
}

/**
 * Lichess Cloud Eval her zaman Beyaz perspektifindendir (phase kullanılmaz).
 * Stockfish WASM her zaman sırası gelen (side-to-move) perspektifindendir.
 * phase = 'before' -> sırada hamleyi yapan var; 'after' -> sırada rakip var.
 */
function perspectiveSign(source: EvalSource, mover: Color, phase: Phase): 1 | -1 {
  switch (source) {
    case 'lichess':
      return mover === 'w' ? 1 : -1;
    case 'wasm':
      return phase === 'before' ? 1 : -1;
  }
}

export function normalizeEval(
  raw: RawEval,
  mover: Color,
  phase: Phase
): NormalizedEval {
  const source = raw.source;
  const sign = perspectiveSign(source, mover, phase);

  if (raw.mate !== undefined) {
    // mate = 0 için -0 oluşmasını engelle
    return { mate: raw.mate === 0 ? 0 : raw.mate * sign };
  }
  if (raw.cp !== undefined) {
    return { cp: raw.cp * sign };
  }
  // Tip sistemi bunu engeller; ama JSON/harici veri için çalışma zamanı güvencesi.
  throw new Error(`normalizeEval: cp ve mate ikisi de yok (kaynak: ${source})`);
}

/** Beklenen puan (0..1), hamleyi yapan oyuncu açısından. */
export function evalToEP(e: NormalizedEval): number {
  if (e.mate !== undefined) {
    if (e.mate === 0) return 1; // Hamleyi yapan matı vermiş ('after' fazı)
    return e.mate > 0 ? 1 : 0;
  }
  const { k, cpClamp } = T.ep;
  const clamped = Math.max(-cpClamp, Math.min(cpClamp, e.cp));
  return 1 / (1 + Math.exp(-k * clamped));
}

function isAlreadyWinning(e: NormalizedEval): boolean {
  if (e.mate !== undefined) return e.mate > 0;
  return e.cp >= T.alreadyWinningCp;
}

export interface MoveContext {
  ply: number;                  // 1-tabanlı yarı-hamle numarası
  isBookMove: boolean;          // Oynanan hamle kitapta (pozisyon da kitapta demektir)
  legalMovesCount: number;
  isCheckmate: boolean;         // Bu hamle tahtada şah-mat yaptı mı?
  wasInCheck: boolean;
  isPromotion: boolean;
  isQueenPromotion: boolean;

  isTopMove: boolean;           // playedUci === best1Uci
  best1: NormalizedEval;
  best2?: NormalizedEval;       // MultiPV=2 (Özel hamleler için gerekli)
  played: NormalizedEval;
  opponentPrevLossEP: number;

  // Tahta / SEE / Quiescence PV yardımcılarından gelenler:
  isTrivialRecapture: boolean;  // move.to === prevMove.to && prevMove.captured && recaptureCount === 1
  capturedFreePiece: boolean;
  isGenuineSacrifice: boolean;  // Doğrudan hedef kare fedası veya dolaylı bırakılan taş fedası (sacrifice.ts)
  losesMaterialAlongPV: boolean;// matPlayedPV <= Math.min(matBeforePrevMove, matBest1PV) - 2
}

export function classifyMove(c: MoveContext): MoveClass {
  // 1. Doğrudan şah-mat (alt terfi matı başka zorunlu mat yoksa Parlak sayılabilir)
  if (c.isCheckmate) {
    const altAlreadyMating = c.best2?.mate !== undefined && c.best2.mate > 0;
    const altAlreadyCrushing = c.best2 !== undefined && evalToEP(c.best2) >= T.brilliant.maxAltEp;
    if (
      c.isPromotion &&
      !c.isQueenPromotion &&
      c.best2 !== undefined &&
      !altAlreadyMating &&
      !altAlreadyCrushing
    ) {
      return 'Parlak';
    }
    return 'En İyi';
  }

  const ep1 = evalToEP(c.best1);
  const epAfter = evalToEP(c.played);
  // Lichess/WASM derinlik farkında PV1 oynandıysa yapay kayıp üretme
  const deltaEP = c.isTopMove ? 0 : Math.max(0, ep1 - epAfter);
  const gap = c.best2 ? Math.max(0, ep1 - evalToEP(c.best2)) : 0;

  // 2. Teori (keskin kitap hamlelerine tolerans, yarı-hamle tavanı)
  if (c.isBookMove && c.ply <= T.theory.maxPly && deltaEP < T.theory.maxDeltaEP) {
    return 'Teori';
  }

  // 3. Tek yasal hamle
  if (c.legalMovesCount === 1) return 'En İyi';

  const bestMate = c.best1.mate;
  const playedMate = c.played.mate;
  const hadForcedMate = bestMate !== undefined && bestMate > 0;
  const hasForcedMate = playedMate !== undefined && playedMate > 0;
  const wasGettingMated = bestMate !== undefined && bestMate < 0;
  const nowGettingMated = playedMate !== undefined && playedMate < 0;
  const allowsForcedMate = !wasGettingMated && nowGettingMated;

  // 4. Özel Hamle Kapısı
  //    Parlak (!!): Gerçek feda (doğrudan veya dolaylı) ya da üstün alt terfi.
  //    Başka iyi bir sakin devam yolu olsa bile çalışan feda Parlak sayılır;
  //    ancak zaten her hamlenin kazandığı ezici konumlar veya alternatif zorunlu matlar elenir.
  const altAlreadyMating = c.best2?.mate !== undefined && c.best2.mate > 0;
  const altAlreadyCrushing = c.best2 !== undefined && evalToEP(c.best2) >= T.brilliant.maxAltEp;
  const noAltButCrushing =
    c.best2 === undefined && !hasForcedMate && ep1 >= T.brilliant.maxAltEp;
  const brilliantQualityOk =
    (c.isTopMove || deltaEP <= T.brilliant.maxDeltaEP) &&
    epAfter >= T.brilliant.minEpAfter &&
    !nowGettingMated &&
    !altAlreadyMating &&
    !altAlreadyCrushing &&
    !noAltButCrushing;

  // 5. Parlak (!!)
  const isBrilliantSacrifice = c.isGenuineSacrifice && !c.isPromotion;
  const isBrilliantUnderpromo =
    c.isPromotion &&
    !c.isQueenPromotion &&
    c.best2 !== undefined &&
    gap >= T.brilliant.underpromoMinGap;
  if (brilliantQualityOk && (isBrilliantSacrifice || isBrilliantUnderpromo)) {
    return 'Parlak';
  }

  // 6. Harika (!) — Tek iyi hamle / savunma kurtarışları (gap >= 0.12, epAfter >= 0.40)
  //    Şah altındayken en az 3 yasal kaçış arasında açık farkla tek kurtaran hamle (gap >= 0.15) de Harika sayılır.
  const checkSaveOk = !c.wasInCheck || (c.legalMovesCount >= 3 && gap >= 0.15);
  const passesGreatGate =
    c.isTopMove &&
    checkSaveOk &&
    !c.isQueenPromotion &&
    c.best2 !== undefined &&
    !isAlreadyWinning(c.best2);
  if (
    passesGreatGate &&
    !hadForcedMate &&
    !c.isTrivialRecapture &&
    !c.capturedFreePiece &&
    epAfter >= T.great.minEpAfter &&
    gap >= T.great.minGap
  ) {
    return 'Harika';
  }

  // 7. Zorunlu mata girme (İyi bandından önce kontrol edilir).
  //    En iyi hamle (PV1) motor derinlik farkı yüzünden cezalandırılmaz.
  if (allowsForcedMate && !c.isTopMove) {
    if (ep1 >= T.allowedMate.blunderMinEp) return 'Büyük Hata';
    if (ep1 >= T.allowedMate.mistakeMinEp) return 'Hata';
    return 'Hatalı';
  }

  // 8. Zaten mat yerken matı hızlandırma kontrolü (-M10 -> -M1 'En İyi' olmasın)
  if (
    bestMate !== undefined && playedMate !== undefined &&
    bestMate < 0 && playedMate < 0
  ) {
    const beforeDist = Math.abs(bestMate);
    const afterDist = Math.abs(playedMate);
    if (c.isTopMove || afterDist >= beforeDist - T.mate.losingSlack) return 'En İyi';
    return afterDist <= T.mate.losingQuickAfter && beforeDist >= T.mate.losingLongBefore
      ? 'Hatalı'
      : 'İyi';
  }

  // 9. En İyi (Kazanan matı ciddi uzatmadıysa)
  if (
    bestMate !== undefined && playedMate !== undefined &&
    bestMate > 0 && playedMate > 0
  ) {
    return playedMate - bestMate <= T.mate.winningMaxDelay ? 'En İyi' : 'İyi';
  }
  if (c.isTopMove || deltaEP <= T.delta.best) return 'En İyi';

  // 9b. Matı kaçırdı ama hâlâ ezici üstün (ör. M3 yerine +600 cp): sert ceza verme
  if (hadForcedMate && !hasForcedMate && epAfter > T.mate.stillCrushingEp) {
    return 'İyi';
  }

  // 10. İyi
  if (deltaEP <= T.delta.good) return 'İyi';

  // 11. Kaçan (Alt sınır: kazançtan kayba düşmek Kaçan değildir).
  //     Materyal kaybı kontrolünden ÖNCE gelir; kaçırılan kazanç/mat önceliklidir.
  const missedMate =
    hadForcedMate &&
    !hasForcedMate &&
    epAfter >= T.missed.minEpAfter &&
    epAfter <= T.mate.stillCrushingEp;
  const missedWin =
    ep1 >= T.missed.win.minEp1 &&
    epAfter >= T.missed.minEpAfter &&
    epAfter <= T.missed.win.maxEpAfter &&
    deltaEP >= T.missed.win.minDelta &&
    (c.opponentPrevLossEP >= T.missed.win.minOpponentPrevLoss ||
      gap >= T.missed.win.minGap);

  if (missedMate || missedWin) return 'Kaçan';

  // 12. Büyük Hata (Materyal kayıplı net hata)
  if (deltaEP > T.delta.materialBlunderMin && c.losesMaterialAlongPV) {
    return 'Büyük Hata';
  }

  // 13. Koşulsuz Büyük Hata tavanı (oyun sonu / geçer piyon / pozisyonel çöküşler)
  if (
    deltaEP >= T.delta.hardBlunderMin ||
    (ep1 >= T.collapse.minEp1 && epAfter <= T.collapse.maxEpAfter)
  ) {
    return 'Büyük Hata';
  }

  // 14. Hatalı ve Hata (0.20–0.30 arası materyalsiz pozisyonel hatalar Hata'ya iner)
  return deltaEP <= T.delta.inaccuracyMax ? 'Hatalı' : 'Hata';
}
