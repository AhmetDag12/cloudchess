import { uiText } from '../i18n/language.ts';
import { Chess } from 'chess.js';
import type { StoredGameRecord } from '../storage/idb.ts';
import { buildAnalysisSummaryFromPgnEvals } from './analysisPersistence.ts';

function parseElo(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(n) && n >= 100 && n <= 4000 ? n : undefined;
}

export function normalizeTermination(raw: string | undefined, result: string): string | undefined {
  const lower = (raw || '').trim().toLowerCase();
  if (lower.includes('mate') || lower === 'checkmated') return 'checkmate';
  if (lower.includes('resign')) return 'resign';
  if (lower.includes('time') || lower === 'outoftime' || lower === 'timeout') return 'timeout';
  if (
    lower.includes('draw') ||
    lower.includes('stalemate') ||
    lower.includes('repetition') ||
    lower.includes('insufficient') ||
    lower.includes('agreed') ||
    lower.includes('50move')
  ) {
    return 'draw';
  }
  if (result === '1/2-1/2') return 'draw';
  if (!lower || lower === 'normal') return undefined;
  return 'other';
}

export function normFen(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

export function detectOpeningSync(
  chess: Chess,
  dict?: Record<string, { eco: string; name: string }>
): { eco?: string; name?: string } {
  if (!dict) return {};
  const hist = chess.history({ verbose: true });
  let matched: { eco: string; name: string } | undefined;
  const limit = Math.min(hist.length, 28);
  for (let i = 0; i < limit; i++) {
    const entry = dict[normFen(hist[i].after)];
    if (entry) matched = entry;
  }
  return matched ?? {};
}

/**
 * Tek veya çoklu PGN metnini ayırıp her geçerli maçı `StoredGameRecord` dizisine çevirir.
 */
export function parseMultiPgn(
  rawPgn: string,
  opts?: {
    focusUsername?: string;
    openingsDict?: Record<string, { eco: string; name: string }>;
    onProgress?: (percent: number) => void;
  }
): StoredGameRecord[] {
  const trimmed = rawPgn.replace(/\r\n/g, '\n').trim();
  if (!trimmed) return [];

  // Boş satır bloklarını ayır; yalnızca etiket satırlarından oluşan blokları bir sonraki hamle bloğuyla eşleştir
  const blocks = trimmed
    .split(/\n{2,}/g)
    .map((b) => b.trim())
    .filter(Boolean);

  const isHeaderOnlyBlock = (b: string) =>
    b.split('\n').every((line) => /^\s*\[[A-Za-z0-9_]+\s+".*"\]\s*$/.test(line));

  const chunks: string[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (isHeaderOnlyBlock(b)) {
      const headerParts = [b];
      while (i + 1 < blocks.length && isHeaderOnlyBlock(blocks[i + 1])) {
        i++;
        headerParts.push(blocks[i]);
      }
      if (i + 1 < blocks.length) {
        i++;
        chunks.push(`${headerParts.join('\n')}\n\n${blocks[i]}`);
      }
    } else {
      chunks.push(b);
    }
  }

  const out: StoredGameRecord[] = [];
  const focusLower = opts?.focusUsername?.trim().toLowerCase();

  let lastPercent = 0;
  for (let idx = 0; idx < chunks.length; idx++) {
    const percent = Math.floor(idx * 100 / chunks.length);
    if (percent >= lastPercent + 5) {
      opts?.onProgress?.(percent);
      lastPercent = percent;
    }
    const chunk = chunks[idx];
    const chess = new Chess();
    try {
      chess.loadPgn(chunk);
    } catch {
      continue;
    }
    const moves = chess.history();
    if (moves.length === 0) continue;

    const headers = chess.getHeaders();
    const whiteName = headers.White || uiText("Beyaz", "White");
    const blackName = headers.Black || uiText("Siyah", "Black");
    const whiteElo = parseElo(headers.WhiteElo);
    const blackElo = parseElo(headers.BlackElo);
    const result = headers.Result || '*';
    const termination = normalizeTermination(headers.Termination, result);
    const rawDate = headers.UTCDate || headers.Date;
    let isoDate = new Date().toISOString();
    if (rawDate && /^\d{4}\.\d{2}\.\d{2}$/.test(rawDate)) {
      const candidate = Date.parse(rawDate.replace(/\./g, '-') + 'T12:00:00Z');
      if (Number.isFinite(candidate)) isoDate = new Date(candidate).toISOString();
    }

    const detected = detectOpeningSync(chess, opts?.openingsDict);
    const eco = headers.ECO || detected.eco;
    const openingName = headers.Opening || detected.name;
    const opening = eco && openingName ? `${eco} ${openingName}` : openingName || '';
    const userColor: 'w' | 'b' | undefined = focusLower
      ? whiteName.toLowerCase() === focusLower
        ? 'w'
        : blackName.toLowerCase() === focusLower
          ? 'b'
          : undefined
      : undefined;

    const pgnOut = chess.pgn();
    const pgnEvalSummary = buildAnalysisSummaryFromPgnEvals(
      chunk,
      headers.FEN || undefined,
      eco || openingName ? { eco: eco || '', name: openingName || '' } : null
    );

    const fingerprint = JSON.stringify([
      whiteName, blackName, rawDate, headers.UTCTime || headers.Time,
      headers.Site, headers.Event, headers.Round, headers.FEN, result, moves,
    ]);
    out.push({
      id: `pgn_${crypto.getRandomValues(new Uint32Array(4)).join('_')}`,
      source: 'pgn',
      externalKey: `pgn:v2:${fingerprint}`,
      legacyExternalKey: `pgn:${whiteName}|${blackName}|${rawDate || ''}|${moves.slice(0, 10).join(',')}`,
      date: isoDate,
      roomCode: 'PGN',
      whiteName,
      blackName,
      ...(whiteElo !== undefined ? { whiteElo } : {}),
      ...(blackElo !== undefined ? { blackElo } : {}),
      userColor,
      userUsername: opts?.focusUsername?.trim() || undefined,
      result,
      ...(termination ? { termination } : {}),
      timeControl: headers.TimeControl,
      opening,
      eco,
      pgn: pgnOut,
      initialFen: headers.FEN || undefined,
      ...(pgnEvalSummary
        ? {
            analysisSummary: pgnEvalSummary,
            whiteAccuracy: pgnEvalSummary.whiteAccuracy,
            blackAccuracy: pgnEvalSummary.blackAccuracy,
          }
        : {}),
    });
  }

  opts?.onProgress?.(100);
  return out;
}
