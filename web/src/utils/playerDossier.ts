import { Chess } from 'chess.js';
import type { CloudGameRecord } from '../../../shared/protocol.ts';
import type { OpeningInfo } from '../hooks/useOpening.ts';
import { normFen } from './pgnParser.ts';
import { timeoutSignal } from './abort.ts';

export type DossierSource = 'lichess' | 'chesscom' | 'cloudchess';

export interface DossierGameInput {
  id: string;
  pgn: string;
  whiteName: string;
  blackName: string;
  whiteElo?: number;
  blackElo?: number;
  result: string; // '1-0' | '0-1' | '1/2-1/2' | '*'
  eco?: string;
  opening?: string;
  date?: string;
}

export interface DossierOpeningRow {
  key: string;
  eco: string;
  name: string;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  scorePct: number;
  avgPlies: number;
  sampleLine: string;
  isWeakTarget: boolean;
}

export interface DossierStyleReport {
  totalGames: number;
  wins: number;
  draws: number;
  losses: number;
  scorePct: number;
  whiteGames: number;
  whiteScorePct: number | null;
  blackGames: number;
  blackScorePct: number | null;
  avgMoves: number;
  shortGamePct: number; // <= 25 moves
  endgamePct: number; // >= 40 moves
  avgOpponentElo: number | null;
  archetypeTr: string;
  archetypeEn: string;
  summaryTr: string;
  summaryEn: string;
}

export interface DossierFirstMoveStat {
  san: string;
  games: number;
  pct: number;
  scorePct: number;
}

export interface PlayerDossierReport {
  username: string;
  source: DossierSource;
  generatedAt: number;
  style: DossierStyleReport;
  asWhite: DossierOpeningRow[];
  asBlack: DossierOpeningRow[];
  weakTargets: Array<{ color: 'w' | 'b'; row: DossierOpeningRow }>;
  firstMovesWhite: DossierFirstMoveStat[];
  firstMovesBlackVsE4: DossierFirstMoveStat[];
  firstMovesBlackVsD4: DossierFirstMoveStat[];
}

function outcomeForSide(result: string, side: 'w' | 'b'): 'win' | 'draw' | 'loss' | null {
  if (result === '1-0') return side === 'w' ? 'win' : 'loss';
  if (result === '0-1') return side === 'b' ? 'win' : 'loss';
  if (result === '1/2-1/2') return 'draw';
  return null;
}

function extractMovesFromPgn(
  pgn: string,
  ecoDict?: Record<string, OpeningInfo>
): { plies: number; sampleSans: string[]; detected?: OpeningInfo } {
  const chess = new Chess();
  try {
    chess.loadPgn(pgn);
  } catch {
    return { plies: 0, sampleSans: [] };
  }
  const verbose = chess.history({ verbose: true });
  const sampleSans = verbose.slice(0, 12).map((m) => m.san);
  let detected: OpeningInfo | undefined;
  if (ecoDict) {
    for (let i = Math.min(verbose.length - 1, 16); i >= 0; i--) {
      const hit = ecoDict[normFen(verbose[i].after)];
      if (hit) {
        detected = hit;
        break;
      }
    }
  }
  return { plies: verbose.length, sampleSans, detected };
}

function cleanOpeningLabel(raw?: string, eco?: string): { eco: string; name: string } {
  const trimmed = (raw || '').trim();
  const m = trimmed.match(/^([A-E]\d\d)\s+(?:[•·-]\s*)?(.+)$/);
  if (m) {
    return { eco: eco || m[1], name: m[2].trim() };
  }
  return { eco: eco || '', name: trimmed || 'Unknown Opening' };
}

/**
 * Pure ChessBase 18 style Player Dossier analyzer.
 * Computes White/Black opening trees, weak target lines, and playing-style metrics.
 */
export function buildPlayerDossier(
  username: string,
  source: DossierSource,
  games: DossierGameInput[],
  ecoDict?: Record<string, OpeningInfo>
): PlayerDossierReport {
  const targetLower = username.trim().toLowerCase();
  let totalGames = 0;
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let whiteGames = 0;
  let whitePts = 0;
  let blackGames = 0;
  let blackPts = 0;
  let totalPlies = 0;
  let pliesSamples = 0;
  let shortGames = 0;
  let endgameGames = 0;
  let oppEloSum = 0;
  let oppEloCount = 0;

  type Acc = {
    eco: string;
    name: string;
    games: number;
    wins: number;
    draws: number;
    losses: number;
    plySum: number;
    sampleLine: string;
  };
  const whiteMap = new Map<string, Acc>();
  const blackMap = new Map<string, Acc>();
  type MoveAcc = { games: number; pts: number };
  const firstWMap = new Map<string, MoveAcc>();
  const firstBVsE4Map = new Map<string, MoveAcc>();
  const firstBVsD4Map = new Map<string, MoveAcc>();
  const bumpFirst = (map: Map<string, MoveAcc>, san: string, pts: number) => {
    const prev = map.get(san) ?? { games: 0, pts: 0 };
    prev.games++;
    prev.pts += pts;
    map.set(san, prev);
  };

  for (const g of games) {
    const wLow = (g.whiteName || '').trim().toLowerCase();
    const bLow = (g.blackName || '').trim().toLowerCase();
    let side: 'w' | 'b' | null = null;
    if (wLow === targetLower || wLow.startsWith(`${targetLower}#`)) side = 'w';
    else if (bLow === targetLower || bLow.startsWith(`${targetLower}#`)) side = 'b';
    if (!side) continue;

    const outcome = outcomeForSide(g.result, side);
    if (!outcome) continue;

    totalGames++;
    const pts = outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
    if (outcome === 'win') wins++;
    else if (outcome === 'draw') draws++;
    else losses++;

    if (side === 'w') {
      whiteGames++;
      whitePts += pts;
      if (typeof g.blackElo === 'number' && g.blackElo > 0) {
        oppEloSum += g.blackElo;
        oppEloCount++;
      }
    } else {
      blackGames++;
      blackPts += pts;
      if (typeof g.whiteElo === 'number' && g.whiteElo > 0) {
        oppEloSum += g.whiteElo;
        oppEloCount++;
      }
    }

    const parsed = extractMovesFromPgn(g.pgn, ecoDict);
    if (parsed.plies > 0) {
      totalPlies += parsed.plies;
      pliesSamples++;
      const moves = Math.ceil(parsed.plies / 2);
      if (moves <= 25) shortGames++;
      if (moves >= 40) endgameGames++;
      const m1 = parsed.sampleSans[0];
      const m2 = parsed.sampleSans[1];
      if (side === 'w' && m1) {
        bumpFirst(firstWMap, m1, pts);
      } else if (side === 'b' && m1 && m2) {
        if (m1 === 'e4') bumpFirst(firstBVsE4Map, m2, pts);
        else if (m1 === 'd4') bumpFirst(firstBVsD4Map, m2, pts);
      }
    }

    const cleaned = parsed.detected
      ? { eco: parsed.detected.eco, name: parsed.detected.name }
      : cleanOpeningLabel(g.opening, g.eco);
    const shortName = cleaned.name.split(':')[0].trim() || cleaned.name;
    const key = `${cleaned.eco || '---'}|${shortName}`;
    const map = side === 'w' ? whiteMap : blackMap;
    const prev = map.get(key) ?? {
      eco: cleaned.eco,
      name: shortName,
      games: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      plySum: 0,
      sampleLine: '',
    };
    prev.games++;
    if (outcome === 'win') prev.wins++;
    else if (outcome === 'draw') prev.draws++;
    else prev.losses++;
    prev.plySum += parsed.plies;
    if (!prev.sampleLine && parsed.sampleSans.length >= 2) {
      prev.sampleLine = parsed.sampleSans.join(' ');
    }
    map.set(key, prev);
  }

  const finalizeRows = (map: Map<string, Acc>): DossierOpeningRow[] =>
    [...map.entries()]
      .map(([key, a]) => {
        const scorePct = a.games > 0 ? Math.round(((a.wins + a.draws * 0.5) / a.games) * 100) : 0;
        const isWeakTarget = a.games >= 2 && scorePct <= 42;
        return {
          key,
          eco: a.eco,
          name: a.name,
          games: a.games,
          wins: a.wins,
          draws: a.draws,
          losses: a.losses,
          scorePct,
          avgPlies: a.games > 0 ? Math.round(a.plySum / a.games) : 0,
          sampleLine: a.sampleLine,
          isWeakTarget,
        };
      })
      .sort((a, b) => b.games - a.games || b.scorePct - a.scorePct)
      .slice(0, 12);

  const finalizeFirstMoves = (map: Map<string, MoveAcc>): DossierFirstMoveStat[] => {
    const sum = [...map.values()].reduce((acc, v) => acc + v.games, 0);
    if (sum === 0) return [];
    return [...map.entries()]
      .map(([san, v]) => ({
        san,
        games: v.games,
        pct: Math.round((v.games / sum) * 100),
        scorePct: Math.round((v.pts / v.games) * 100),
      }))
      .sort((a, b) => b.games - a.games || b.scorePct - a.scorePct)
      .slice(0, 4);
  };

  const asWhite = finalizeRows(whiteMap);
  const asBlack = finalizeRows(blackMap);
  const firstMovesWhite = finalizeFirstMoves(firstWMap);
  const firstMovesBlackVsE4 = finalizeFirstMoves(firstBVsE4Map);
  const firstMovesBlackVsD4 = finalizeFirstMoves(firstBVsD4Map);

  const weakTargets: Array<{ color: 'w' | 'b'; row: DossierOpeningRow }> = [
    ...asWhite.filter((r) => r.isWeakTarget).map((row) => ({ color: 'w' as const, row })),
    ...asBlack.filter((r) => r.isWeakTarget).map((row) => ({ color: 'b' as const, row })),
  ]
    .sort((a, b) => a.row.scorePct - b.row.scorePct || b.row.games - a.row.games)
    .slice(0, 6);

  const avgMoves = pliesSamples > 0 ? Math.round(totalPlies / pliesSamples / 2) : 0;
  const shortGamePct = pliesSamples > 0 ? Math.round((shortGames / pliesSamples) * 100) : 0;
  const endgamePct = pliesSamples > 0 ? Math.round((endgameGames / pliesSamples) * 100) : 0;
  const drawPct = totalGames > 0 ? Math.round((draws / totalGames) * 100) : 0;
  const scorePct = totalGames > 0 ? Math.round(((wins + draws * 0.5) / totalGames) * 100) : 0;

  let archetypeTr = 'Dengeli / Çok Yönlü';
  let archetypeEn = 'Balanced / Universal';
  let summaryTr = 'Hem taktiksel oyunortalarına hem de teknik oyunsonlarına uyum sağlayabiliyor.';
  let summaryEn = 'Comfortable transitioning between tactical middlegames and technical endgames.';

  if (shortGamePct >= 42) {
    archetypeTr = 'Keskin Taktisyen';
    archetypeEn = 'Sharp Tactician';
    summaryTr = 'Maçların büyük bölümü 25 hamleden önce karar buluyor — sakin konumsal oyunla sürpriz yapabilirsin.';
    summaryEn = 'A large share of games decide before move 25 — steering into calm positional structures can disrupt them.';
  } else if (endgamePct >= 42) {
    archetypeTr = 'Oyunsonu Öğütücüsü';
    archetypeEn = 'Endgame Grinder';
    summaryTr = 'Uzun maçlara (40+ hamle) gitmeyi seviyor — erken girişim ve keskin taktiklerle baskı kur.';
    summaryEn = 'Thrives in long 40+ move battles — look for early initiative and active piece play.';
  } else if (drawPct >= 22) {
    archetypeTr = 'Sağlam Konumsal';
    archetypeEn = 'Solid Positional';
    summaryTr = 'Yüksek beraberlik oranı ve düşük risk profili — asimetrik yapılarda zorlanabilir.';
    summaryEn = 'High draw rate and low-risk style — asymmetric pawn structures create the best winning chances.';
  }

  return {
    username,
    source,
    generatedAt: Date.now(),
    style: {
      totalGames,
      wins,
      draws,
      losses,
      scorePct,
      whiteGames,
      whiteScorePct: whiteGames > 0 ? Math.round((whitePts / whiteGames) * 100) : null,
      blackGames,
      blackScorePct: blackGames > 0 ? Math.round((blackPts / blackGames) * 100) : null,
      avgMoves,
      shortGamePct,
      endgamePct,
      avgOpponentElo: oppEloCount > 0 ? Math.round(oppEloSum / oppEloCount) : null,
      archetypeTr,
      archetypeEn,
      summaryTr,
      summaryEn,
    },
    asWhite,
    asBlack,
    weakTargets,
    firstMovesWhite,
    firstMovesBlackVsE4,
    firstMovesBlackVsD4,
  };
}

export function cloudGamesToDossierInputs(games: CloudGameRecord[]): DossierGameInput[] {
  return games.map((g) => ({
    id: g.id,
    pgn: g.pgn || '',
    whiteName: g.white.handle || g.white.name,
    blackName: g.black.handle || g.black.name,
    whiteElo: g.white.ratingBefore,
    blackElo: g.black.ratingBefore,
    result: g.result,
    opening: g.opening,
    date: g.date,
  }));
}

export async function fetchLichessDossierGames(
  username: string,
  max = 80,
  signal?: AbortSignal
): Promise<DossierGameInput[]> {
  const clean = username.trim();
  if (!clean) throw new Error('Username required');
  const limit = Math.max(10, Math.min(100, max));
  const url = `https://lichess.org/api/games/user/${encodeURIComponent(
    clean
  )}?max=${limit}&pgnInJson=true&opening=true&perfType=bullet,blitz,rapid,classical`;

  const res = await fetch(url, {
    headers: { Accept: 'application/x-ndjson' },
    redirect: 'error',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: timeoutSignal(30_000, signal),
  });
  if (res.status === 404) throw new Error(`NOT_FOUND:${clean}`);
  if (res.status === 429) throw new Error('RATE_LIMIT');
  if (!res.ok) throw new Error(`HTTP_${res.status}`);

  const text = await res.text();
  const out: DossierGameInput[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      const g = JSON.parse(line) as {
        id?: string;
        variant?: string;
        status?: string;
        winner?: 'white' | 'black';
        pgn?: string;
        moves?: string;
        opening?: { eco?: string; name?: string };
        players?: {
          white?: { user?: { name?: string; id?: string }; rating?: number };
          black?: { user?: { name?: string; id?: string }; rating?: number };
        };
      };
      if (!g.id || (g.variant && g.variant !== 'standard')) continue;
      const result =
        g.winner === 'white'
          ? '1-0'
          : g.winner === 'black'
            ? '0-1'
            : g.status === 'draw' || g.status === 'stalemate' || g.status === 'insufficient'
              ? '1/2-1/2'
              : '*';
      out.push({
        id: g.id,
        pgn: (g.pgn || g.moves || '').trim(),
        whiteName: g.players?.white?.user?.name || g.players?.white?.user?.id || 'White',
        blackName: g.players?.black?.user?.name || g.players?.black?.user?.id || 'Black',
        whiteElo: g.players?.white?.rating,
        blackElo: g.players?.black?.rating,
        result,
        eco: g.opening?.eco,
        opening: g.opening?.name,
      });
    } catch {
      // skip malformed line
    }
  }
  return out;
}

export async function fetchChessComDossierGames(
  username: string,
  max = 80,
  signal?: AbortSignal
): Promise<DossierGameInput[]> {
  const clean = username.trim().toLowerCase();
  if (!clean) throw new Error('Username required');
  const limit = Math.max(10, Math.min(100, max));

  const archRes = await fetch(
    `https://api.chess.com/pub/player/${encodeURIComponent(clean)}/games/archives`,
    {
      headers: { Accept: 'application/json' },
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: timeoutSignal(20_000, signal),
    }
  );
  if (archRes.status === 404) throw new Error(`NOT_FOUND:${clean}`);
  if (archRes.status === 429) throw new Error('RATE_LIMIT');
  if (!archRes.ok) throw new Error(`HTTP_${archRes.status}`);

  const archData = (await archRes.json()) as { archives?: string[] };
  const archives = (archData.archives ?? []).slice(-3).reverse();
  const out: DossierGameInput[] = [];

  for (const archUrl of archives) {
    if (out.length >= limit || signal?.aborted) break;
    if (!archUrl.startsWith('https://api.chess.com/')) continue;
    const gRes = await fetch(archUrl, {
      headers: { Accept: 'application/json' },
      redirect: 'error',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: timeoutSignal(20_000, signal),
    });
    if (!gRes.ok) continue;
    const gData = (await gRes.json()) as {
      games?: Array<{
        uuid?: string;
        url?: string;
        rules?: string;
        pgn?: string;
        white?: { username?: string; rating?: number; result?: string };
        black?: { username?: string; rating?: number; result?: string };
      }>;
    };
    const rows = (gData.games ?? []).slice().reverse();
    for (const g of rows) {
      if (out.length >= limit) break;
      if (g.rules && g.rules !== 'chess') continue;
      if (!g.pgn) continue;
      const resStr =
        g.white?.result === 'win'
          ? '1-0'
          : g.black?.result === 'win'
            ? '0-1'
            : '1/2-1/2';
      const ecoMatch = g.pgn.match(/\[ECO\s+"([^"]+)"\]/);
      out.push({
        id: g.uuid || g.url || `cc_${out.length}`,
        pgn: g.pgn,
        whiteName: g.white?.username || 'White',
        blackName: g.black?.username || 'Black',
        whiteElo: g.white?.rating,
        blackElo: g.black?.rating,
        result: resStr,
        eco: ecoMatch?.[1],
      });
    }
  }
  return out;
}
