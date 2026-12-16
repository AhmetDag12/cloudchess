import { PLAYER_TITLES } from '../../shared/protocol.ts';
import {
  normalizeTimeControl,
  type LichessClaimSkipReason,
  type PlayerTitle,
  type TerminationReason,
  type TimeControl,
  type UserRating,
} from '../../shared/protocol.ts';
import { normalizeRating, updateGlicko2 } from './glicko2.ts';

export const LICHESS_OPPONENT_DAILY_CAP = 3;
export const LICHESS_TOTAL_DAILY_CAP = 25;

const ELIGIBLE_LICHESS_SPEEDS = new Set([
  'bullet',
  'blitz',
  'rapid',
  'classical',
  'correspondence',
]);

const FINISHED_LICHESS_STATUSES = new Set([
  'mate',
  'resign',
  'stalemate',
  'timeout',
  'outoftime',
  'draw',
]);

const KNOWN_PLAYER_TITLES = new Set<PlayerTitle>(PLAYER_TITLES);
const STANDARD_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export interface LichessExportPlayer {
  user?: {
    id?: string;
    name?: string;
    title?: string;
  };
  rating?: number;
  provisional?: boolean;
  aiLevel?: number;
}

export interface LichessExportGame {
  id: string;
  rated: boolean;
  variant: string | { key?: string };
  speed: string;
  perf?: string;
  createdAt?: number;
  lastMoveAt?: number;
  status: string;
  winner?: 'white' | 'black';
  initialFen?: string;
  moves?: string;
  pgn?: string;
  opening?: {
    eco?: string;
    name?: string;
  };
  clock?: {
    initial: number;
    increment: number;
  };
  daysPerTurn?: number;
  players: {
    white?: LichessExportPlayer;
    black?: LichessExportPlayer;
  };
}

export interface EligibleLichessGame {
  eligible: true;
  gameId: string;
  myColor: 'w' | 'b';
  opponentLichessId: string;
  opponentName: string;
  opponentTitle?: PlayerTitle;
  opponentRating: number;
  opponentProvisional: boolean;
  myLichessName: string;
  myLichessTitle?: PlayerTitle;
  myLichessRating?: number;
  result: '1-0' | '0-1' | '1/2-1/2';
  score: 1 | 0.5 | 0;
  termination: TerminationReason;
  timeControl: TimeControl;
  opening: string;
  pgn: string;
  finishedAt: number;
}

export type LichessEligibilityResult =
  | EligibleLichessGame
  | { eligible: false; reason: LichessClaimSkipReason };

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function toKnownTitle(raw?: string): PlayerTitle | undefined {
  return raw && KNOWN_PLAYER_TITLES.has(raw as PlayerTitle) ? (raw as PlayerTitle) : undefined;
}

export function normalizeLichessGameId(raw: string): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^[A-Za-z0-9]{8}$/.test(trimmed)) return trimmed;
  if (/^[A-Za-z0-9]{12}$/.test(trimmed)) return trimmed.slice(0, 8);
  return null;
}

export function countMovesPlies(moves?: string, pgn?: string): number {
  if (typeof moves === 'string' && moves.trim()) {
    return moves.trim().split(/\s+/).filter(Boolean).length;
  }
  if (typeof pgn === 'string' && pgn.trim()) {
    let body = pgn
      .replace(/^\[.*?\]\s*$/gm, ' ')
      .replace(/\{[^}]*\}/g, ' ');
    let prev = '';
    while (body !== prev) {
      prev = body;
      body = body.replace(/\([^()]*\)/g, ' ');
    }
    const tokens = body
      .replace(/\$\d+/g, ' ')
      .replace(/\d+\.+/g, ' ')
      .replace(/\b(?:1-0|0-1|1\/2-1\/2)\b/g, ' ')
      .replace(/\*/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return tokens.length;
  }
  return 0;
}

function mapTermination(status: string): TerminationReason {
  switch (status) {
    case 'mate':
      return 'checkmate';
    case 'resign':
      return 'resign';
    case 'stalemate':
      return 'stalemate';
    case 'timeout':
    case 'outoftime':
      return 'timeout';
    case 'draw':
    default:
      return 'draw_agreement';
  }
}

export function evaluateLichessGameEligibility(
  game: LichessExportGame,
  linkedLichessId: string
): LichessEligibilityResult {
  const gameId = normalizeLichessGameId(game.id) ?? game.id;

  if (!game.rated) {
    return { eligible: false, reason: 'casual' };
  }

  const variantKey = typeof game.variant === 'string' ? game.variant : game.variant?.key;
  if (variantKey !== 'standard') {
    return { eligible: false, reason: 'non_standard' };
  }

  const initialFen = typeof game.initialFen === 'string' ? game.initialFen.trim() : '';
  if (initialFen && initialFen !== 'startpos' && initialFen !== STANDARD_START_FEN) {
    return { eligible: false, reason: 'custom_fen' };
  }

  if (!ELIGIBLE_LICHESS_SPEEDS.has(game.speed)) {
    return { eligible: false, reason: 'ineligible_speed' };
  }

  if (!FINISHED_LICHESS_STATUSES.has(game.status)) {
    return { eligible: false, reason: 'not_finished' };
  }

  const w = game.players?.white;
  const b = game.players?.black;
  if (w?.aiLevel != null || b?.aiLevel != null) {
    return { eligible: false, reason: 'ai_game' };
  }

  const wId = w?.user?.id?.trim().toLowerCase();
  const bId = b?.user?.id?.trim().toLowerCase();
  const target = linkedLichessId.trim().toLowerCase();
  if (!target || !wId || !bId || wId === bId || (wId !== target && bId !== target)) {
    return { eligible: false, reason: 'not_participant' };
  }

  if (countMovesPlies(game.moves, game.pgn) < 4) {
    return { eligible: false, reason: 'too_short' };
  }

  const myColor: 'w' | 'b' = wId === target ? 'w' : 'b';
  const myPlayer = myColor === 'w' ? w! : b!;
  const oppPlayer = myColor === 'w' ? b! : w!;
  const oppId = myColor === 'w' ? bId : wId;

  const oppRating = oppPlayer.rating;
  if (
    typeof oppRating !== 'number' ||
    !Number.isFinite(oppRating) ||
    oppRating < 400 ||
    oppRating > 3200
  ) {
    return { eligible: false, reason: 'missing_opponent_rating' };
  }

  let result: '1-0' | '0-1' | '1/2-1/2';
  let score: 1 | 0.5 | 0;
  if (game.winner === 'white') {
    result = '1-0';
    score = myColor === 'w' ? 1 : 0;
  } else if (game.winner === 'black') {
    result = '0-1';
    score = myColor === 'b' ? 1 : 0;
  } else if (game.status === 'draw' || game.status === 'stalemate') {
    result = '1/2-1/2';
    score = 0.5;
  } else {
    return { eligible: false, reason: 'not_finished' };
  }

  const timeControl: TimeControl =
    typeof game.daysPerTurn === 'number' && Number.isFinite(game.daysPerTurn) && game.daysPerTurn > 0
      ? normalizeTimeControl({ daysPerMove: game.daysPerTurn }).timeControl
      : game.clock &&
          Number.isFinite(game.clock.initial) &&
          Number.isFinite(game.clock.increment)
        ? normalizeTimeControl({
            initialMs: game.clock.initial * 1000,
            incrementMs: game.clock.increment * 1000,
          }).timeControl
        : { initialMs: 600_000, incrementMs: 0 };

  const opponentName = oppPlayer.user?.name?.trim() || oppId;
  const myLichessName = myPlayer.user?.name?.trim() || target;
  const opponentTitle = toKnownTitle(oppPlayer.user?.title);
  const myLichessTitle = toKnownTitle(myPlayer.user?.title);

  const opening = game.opening?.name?.trim()
    ? game.opening.eco?.trim()
      ? `${game.opening.eco.trim()} ${game.opening.name.trim()}`
      : game.opening.name.trim()
    : 'Lichess';

  const whiteHeaderName = (myColor === 'w' ? myLichessName : opponentName).replace(/["\r\n]/g, '');
  const blackHeaderName = (myColor === 'b' ? myLichessName : opponentName).replace(/["\r\n]/g, '');
  const rawPgn = typeof game.pgn === 'string' ? game.pgn.trim() : '';
  const pgn =
    rawPgn ||
    [
      '[Event "Lichess"]',
      `[Site "https://lichess.org/${gameId}"]`,
      `[White "${whiteHeaderName}"]`,
      `[Black "${blackHeaderName}"]`,
      `[Result "${result}"]`,
      '',
      `${(game.moves || '').trim()} ${result}`.trim(),
    ].join('\n');

  const rawTs = Number(game.lastMoveAt ?? game.createdAt ?? Date.now());
  const finishedAt = Number.isFinite(rawTs) && rawTs > 0 ? rawTs : Date.now();

  return {
    eligible: true,
    gameId,
    myColor,
    opponentLichessId: oppId,
    opponentName,
    opponentTitle,
    opponentRating: Math.round(oppRating),
    opponentProvisional: Boolean(oppPlayer.provisional),
    myLichessName,
    myLichessTitle,
    myLichessRating:
      typeof myPlayer.rating === 'number' && Number.isFinite(myPlayer.rating)
        ? Math.round(myPlayer.rating)
        : undefined,
    result,
    score,
    termination: mapTermination(game.status),
    timeControl,
    opening,
    pgn,
    finishedAt,
  };
}

export function computeLichessRatingUpdate(
  playerRating: UserRating,
  opponentRating: number,
  opponentProvisional: boolean,
  score: 1 | 0.5 | 0
): { next: UserRating; delta: number } {
  const player = normalizeRating(playerRating);
  const virtualOpp: UserRating = {
    rating: Math.round(clamp(opponentRating, 400, 3200)),
    rd: opponentProvisional ? 230 : 140,
    volatility: 0.06,
    ratedGames: 10,
  };

  const raw = updateGlicko2(player, virtualOpp, score);
  const maxDelta = player.rd > 150 ? 45 : 24;
  const clampedDelta = clamp(raw.delta, -maxDelta, maxDelta);
  const finalRating = Math.round(clamp(player.rating + clampedDelta, 400, 3200));

  return {
    next: {
      ...raw.next,
      rating: finalRating,
    },
    delta: finalRating - player.rating,
  };
}
