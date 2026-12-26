import { timeoutSignal } from './abort.ts';
import { uiText, isEnglish } from '../i18n/language.ts';
import { Chess } from 'chess.js';
import { loadOpeningsDict } from '../hooks/useOpening.ts';
import { detectOpeningSync, normalizeTermination } from './pgnParser.ts';
export { parseMultiPgn } from './pgnParser.ts';
import { buildAnalysisSummaryFromPgnEvals } from './analysisPersistence.ts';
import { loadLichessSession } from '../lichess/auth.ts';
import type { StoredGameRecord } from '../storage/idb.ts';

interface LichessExportGame {
  id?: string;
  rated?: boolean;
  variant?: string;
  speed?: string;
  perf?: string;
  createdAt?: number;
  lastMoveAt?: number;
  status?: string;
  winner?: 'white' | 'black';
  players?: {
    white?: { user?: { name?: string; id?: string }; rating?: number; aiLevel?: number };
    black?: { user?: { name?: string; id?: string }; rating?: number; aiLevel?: number };
  };
  opening?: { eco?: string; name?: string };
  clock?: { initial?: number; increment?: number };
  moves?: string;
  pgn?: string;
  initialFen?: string;
}

interface ChessComArchiveResponse {
  archives?: string[];
}

interface ChessComGame {
  url?: string;
  uuid?: string;
  pgn?: string;
  time_control?: string;
  time_class?: string;
  end_time?: number;
  rules?: string;
  rated?: boolean;
  white?: { username?: string; rating?: number; result?: string };
  black?: { username?: string; rating?: number; result?: string };
  accuracies?: { white?: number; black?: number };
}

function parsePgnResult(pgn: string, fallback = '*'): string {
  const m = pgn.match(/\[Result\s+"([^"]+)"\]/);
  return m ? m[1] : fallback;
}

function parsePgnHeader(pgn: string, key: string): string | undefined {
  const re = new RegExp(`\\[${key}\\s+"([^"]*)"\\]`);
  const m = pgn.match(re);
  return m ? m[1] : undefined;
}

function chessComResultToPgn(whiteRes?: string, blackRes?: string): string {
  if (whiteRes === 'win') return '1-0';
  if (blackRes === 'win') return '0-1';
  const draws = new Set([
    'agreed',
    'repetition',
    'stalemate',
    'insufficient',
    '50move',
    'timevsinsufficient',
  ]);
  if ((whiteRes && draws.has(whiteRes)) || (blackRes && draws.has(blackRes))) {
    return '1/2-1/2';
  }
  return '*';
}

function lichessStatusToResult(status?: string, winner?: 'white' | 'black'): string {
  if (winner === 'white') return '1-0';
  if (winner === 'black') return '0-1';
  if (status === 'draw' || status === 'stalemate' || status === 'insufficient') return '1/2-1/2';
  return '*';
}

export async function importLichessGames(
  username: string,
  opts?: { max?: number; token?: string; signal?: AbortSignal }
): Promise<StoredGameRecord[]> {
  const cleanUser = username.trim();
  if (!cleanUser) throw new Error(uiText("Lütfen bir Lichess kullanıcı adı girin.", "Enter a Lichess username."));

  const max = Math.max(1, Math.min(100, opts?.max ?? 40));
  const token = opts?.token || loadLichessSession()?.accessToken;
  const url = `https://lichess.org/api/games/user/${encodeURIComponent(
    cleanUser
  )}?max=${max}&pgnInJson=true&clocks=true&opening=true&evals=true`;

  const headers: Record<string, string> = {
    Accept: 'application/x-ndjson',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url, { headers, redirect: 'error', credentials: 'omit', referrerPolicy: 'no-referrer',
    signal: timeoutSignal(45000, opts?.signal) });
  if (res.status === 404) throw new Error((isEnglish() ? `Lichess user not found — ${cleanUser}` : `Lichess kullanıcısı bulunamadı: ${cleanUser}`));
  if (res.status === 429) throw new Error(uiText("Lichess istek sınırı aşıldı, biraz bekleyin.", "Lichess rate limit reached. Please wait."));
  if (!res.ok) throw new Error((isEnglish() ? `Lichess API error (${res.status})` : `Lichess API hatası (${res.status})`));

  const text = await res.text();
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const out: StoredGameRecord[] = [];
  const lowerUser = cleanUser.toLowerCase();

  for (const line of lines) {
    try {
      const g = JSON.parse(line) as LichessExportGame;
      if (!g.id || (g.variant && g.variant !== 'standard' && g.variant !== 'chess960')) continue;
      const pgn = (g.pgn || '').trim();
      if (!pgn && !g.moves) continue;

      const whiteName =
        g.players?.white?.user?.name ||
        (g.players?.white?.aiLevel ? `Stockfish Lv.${g.players.white.aiLevel}` : uiText("Beyaz", "White"));
      const blackName =
        g.players?.black?.user?.name ||
        (g.players?.black?.aiLevel ? `Stockfish Lv.${g.players.black.aiLevel}` : uiText("Siyah", "Black"));

      const wId = (g.players?.white?.user?.id || whiteName).toLowerCase();
      const bId = (g.players?.black?.user?.id || blackName).toLowerCase();
      const userColor: 'w' | 'b' | undefined =
        wId === lowerUser ? 'w' : bId === lowerUser ? 'b' : undefined;

      const eco = g.opening?.eco;
      const openingName = g.opening?.name;
      const opening = eco && openingName ? `${eco} ${openingName}` : openingName || '';
      const result = g.pgn ? parsePgnResult(pgn, lichessStatusToResult(g.status, g.winner)) : lichessStatusToResult(g.status, g.winner);
      const tc =
        g.clock?.initial !== undefined
          ? `${Math.round(g.clock.initial / 60)}+${g.clock.increment ?? 0}`
          : g.speed;

      let effectivePgn = pgn;
      if (!effectivePgn && g.moves) {
        const c = g.initialFen && g.initialFen !== 'startpos' ? new Chess(g.initialFen) : new Chess();
        for (const tok of g.moves.split(/\s+/).filter(Boolean)) {
          try {
            c.move(tok);
          } catch {
            break;
          }
        }
        c.setHeader('White', whiteName);
        c.setHeader('Black', blackName);
        c.setHeader('Result', result);
        effectivePgn = c.pgn();
      }

      const initFen = g.initialFen && g.initialFen !== 'startpos' ? g.initialFen : undefined;
      const evalSummary = buildAnalysisSummaryFromPgnEvals(
        effectivePgn,
        initFen,
        eco || openingName ? { eco: eco || '', name: openingName || '' } : null
      );
      const whiteElo =
        typeof g.players?.white?.rating === 'number' && Number.isFinite(g.players.white.rating)
          ? g.players.white.rating
          : undefined;
      const blackElo =
        typeof g.players?.black?.rating === 'number' && Number.isFinite(g.players.black.rating)
          ? g.players.black.rating
          : undefined;

      out.push({
        id: `lichess_${g.id}`,
        source: 'lichess',
        externalKey: `lichess:${g.id}`,
        date: new Date(g.createdAt || Date.now()).toISOString(),
        roomCode: 'LICHESS',
        whiteName,
        blackName,
        ...(whiteElo !== undefined ? { whiteElo } : {}),
        ...(blackElo !== undefined ? { blackElo } : {}),
        userColor,
        userUsername: cleanUser,
        result,
        termination: normalizeTermination(g.status, result) ?? g.status,
        timeControl: tc,
        opening,
        eco,
        pgn: effectivePgn,
        initialFen: initFen,
        ...(evalSummary
          ? {
              analysisSummary: evalSummary,
              whiteAccuracy: evalSummary.whiteAccuracy,
              blackAccuracy: evalSummary.blackAccuracy,
            }
          : {}),
      });
    } catch {
      // bozuk satırı atla
    }
  }

  return out;
}

export async function importChessComGames(
  username: string,
  opts?: { max?: number; signal?: AbortSignal }
): Promise<StoredGameRecord[]> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser) throw new Error(uiText("Lütfen bir Chess.com kullanıcı adı girin.", "Enter a Chess.com username."));
  const max = Math.max(1, Math.min(100, opts?.max ?? 40));

  // ÖNEMLİ: Chess.com CORS preflight tetiklememek için özel header eklemeden düz GET kullan
  const archRes = await fetch(
    `https://api.chess.com/pub/player/${encodeURIComponent(cleanUser)}/games/archives`,
    { signal: opts?.signal }
  );
  if (archRes.status === 404) throw new Error((isEnglish() ? `Chess.com user not found — ${username.trim()}` : `Chess.com kullanıcısı bulunamadı: ${username.trim()}`));
  if (archRes.status === 429) throw new Error(uiText("Chess.com istek sınırı aşıldı, biraz bekleyin.", "Chess.com rate limit reached. Please wait."));
  if (!archRes.ok) throw new Error((isEnglish() ? `Chess.com API error (${archRes.status})` : `Chess.com API hatası (${archRes.status})`));

  const archData = (await archRes.json()) as ChessComArchiveResponse;
  const archives = [...(archData.archives ?? [])].reverse();
  if (archives.length === 0) return [];

  const openingsDict = await loadOpeningsDict().catch(() => ({}));
  const out: StoredGameRecord[] = [];

  for (const archUrl of archives.slice(0, 6)) {
    if (opts?.signal?.aborted) break;
    if (out.length >= max) break;

    const monthRes = await fetch(archUrl, { signal: opts?.signal });
    if (!monthRes.ok) continue;
    const monthData = (await monthRes.json()) as { games?: ChessComGame[] };
    const games = [...(monthData.games ?? [])].reverse();

    for (const g of games) {
      if (out.length >= max) break;
      if (g.rules !== 'chess' || !g.pgn) continue;

      const whiteName = g.white?.username || 'White';
      const blackName = g.black?.username || 'Black';
      const userColor: 'w' | 'b' | undefined =
        whiteName.toLowerCase() === cleanUser
          ? 'w'
          : blackName.toLowerCase() === cleanUser
            ? 'b'
            : undefined;

      const extId = g.uuid || g.url?.split('/').pop() || `${g.end_time ?? Date.now()}_${out.length}`;
      const result = parsePgnResult(g.pgn, chessComResultToPgn(g.white?.result, g.black?.result));
      const pgnEco = parsePgnHeader(g.pgn, 'ECO');
      const pgnEcoUrl = parsePgnHeader(g.pgn, 'ECOUrl');

      let openingEco = pgnEco;
      let openingName = pgnEcoUrl
        ? decodeURIComponent(pgnEcoUrl.split('/').pop() || '').replace(/-/g, ' ')
        : undefined;

      let initialFen: string | undefined;
      try {
        const probe = new Chess();
        probe.loadPgn(g.pgn);
        const fenHdr = probe.getHeaders().FEN;
        if (fenHdr) initialFen = fenHdr;
        const matched = detectOpeningSync(probe, openingsDict);
        if (matched.name) {
          openingEco = matched.eco || openingEco;
          openingName = matched.name;
        }
      } catch {
        // PGN geçersizse yine ham PGN ile geç veya atla
      }

      const opening =
        openingEco && openingName ? `${openingEco} ${openingName}` : openingName || '';
      const rawTerm =
        g.white?.result === 'win'
          ? g.black?.result
          : g.black?.result === 'win'
            ? g.white?.result
            : g.white?.result || g.black?.result;
      const termination = normalizeTermination(rawTerm, result);
      const whiteElo =
        typeof g.white?.rating === 'number' && Number.isFinite(g.white.rating)
          ? g.white.rating
          : undefined;
      const blackElo =
        typeof g.black?.rating === 'number' && Number.isFinite(g.black.rating)
          ? g.black.rating
          : undefined;

      out.push({
        id: `chesscom_${extId}`,
        source: 'chesscom',
        externalKey: `chesscom:${extId}`,
        date: new Date((g.end_time ?? Math.floor(Date.now() / 1000)) * 1000).toISOString(),
        roomCode: 'CHESSCOM',
        whiteName,
        blackName,
        ...(whiteElo !== undefined ? { whiteElo } : {}),
        ...(blackElo !== undefined ? { blackElo } : {}),
        userColor,
        userUsername: username.trim(),
        result,
        ...(termination ? { termination } : {}),
        timeControl: g.time_control,
        opening,
        eco: openingEco,
        pgn: g.pgn,
        initialFen,
        whiteAccuracy:
          typeof g.accuracies?.white === 'number'
            ? Number(g.accuracies.white.toFixed(1))
            : undefined,
        blackAccuracy:
          typeof g.accuracies?.black === 'number'
            ? Number(g.accuracies.black.toFixed(1))
            : undefined,
      });
    }
  }

  return out;
}
