import { Chess } from 'chess.js';
import type { EngineEval, PvLine } from '../engine/stockfish';

const CLOUD_SETTING = 'cloudchess_cloud_analysis_v1';
let sessionPreference: boolean | undefined;

export function cloudAnalysisEnabled(): boolean {
  try {
    return sessionPreference ?? (localStorage.getItem(CLOUD_SETTING) !== 'off');
  } catch {
    return sessionPreference ?? false;
  }
}

export function setCloudAnalysisEnabled(enabled: boolean) {
  sessionPreference = enabled;
  try {
    localStorage.setItem(CLOUD_SETTING, enabled ? 'on' : 'off');
    sessionPreference = undefined;
  } catch {
    // Keep the preference in memory when persistent storage is unavailable.
  }
}

const CLOUD_CACHE_MAX = 250;
const cloudEvalCache = new Map<string, EngineEval | null>();
let cloudCooldownUntil = 0;

function normalizeCloudFen(fen: string): string {
  return fen.trim().split(/\s+/).slice(0, 4).join(' ');
}

function setCloudCache(key: string, val: EngineEval | null) {
  if (cloudEvalCache.has(key)) {
    cloudEvalCache.delete(key);
  } else if (cloudEvalCache.size >= CLOUD_CACHE_MAX) {
    const oldest = cloudEvalCache.keys().next().value;
    if (oldest !== undefined) cloudEvalCache.delete(oldest);
  }
  cloudEvalCache.set(key, val);
}

/** UCI hamle dizisini başlangıç FEN'inden itibaren SAN notasyonuna çevirir. */
export function uciLineToSan(fen: string, pvUci: string[], maxPlies = 8): string[] {
  const out: string[] = [];
  if (!pvUci.length) return out;
  try {
    const chess = new Chess(fen);
    const limit = Math.min(pvUci.length, maxPlies);
    for (let i = 0; i < limit; i++) {
      const uci = pvUci[i];
      if (!uci || uci.length < 4) break;
      const moveNum = chess.moveNumber();
      const isWhite = chess.turn() === 'w';
      const played = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci[4] ? { promotion: uci[4] } : {}),
      });
      if (!played) break;
      if (isWhite) {
        out.push(`${moveNum}.${played.san}`);
      } else if (i === 0) {
        out.push(`${moveNum}...${played.san}`);
      } else {
        out.push(played.san);
      }
    }
  } catch {
    // geçersiz FEN veya hamle varsa dur
  }
  return out;
}

/** Beyaz perspektifindeki değerlendirme değerini okunabilir metne çevirir. */
export function formatEvalScore(line: { cp?: number; mate?: number; mated?: 'w' | 'b' }): string {
  if (line.mated) return line.mated === 'w' ? '-#' : '#';
  if (line.mate !== undefined) {
    if (line.mate === 0) return '#';
    return line.mate > 0 ? `#${line.mate}` : `-#${Math.abs(line.mate)}`;
  }
  if (line.cp !== undefined) {
    const pawns = (line.cp / 100).toFixed(1);
    return line.cp > 0 ? `+${pawns}` : pawns === '-0.0' ? '0.0' : pawns;
  }
  return '0.0';
}

interface LichessCloudEvalResponse {
  fen?: string;
  knodes?: number;
  depth?: number;
  pvs?: Array<{
    moves?: string;
    cp?: number;
    mate?: number;
  }>;
}

/**
 * Lichess Cloud Eval API üzerinden sıfır CPU maliyetiyle derin çoklu varyant (MultiPV) değerlendirmesi getirir.
 * Not: Lichess Cloud Eval cp/mate değerleri her zaman Beyaz perspektifindedir.
 */
export async function fetchLichessCloudEval(
  fen: string,
  multiPv = 3,
  signal?: AbortSignal
): Promise<EngineEval | null> {
  if (!cloudAnalysisEnabled() || signal?.aborted) return null;
  const clampedPv = Math.max(1, Math.min(3, Math.round(multiPv)));
  const cacheKey = `${normalizeCloudFen(fen)}|${clampedPv}`;
  if (cloudEvalCache.has(cacheKey)) {
    return cloudEvalCache.get(cacheKey) ?? null;
  }

  if (Date.now() < cloudCooldownUntil) return null;

  try {
    const url = `https://lichess.org/api/cloud-eval?fen=${encodeURIComponent(fen)}&multiPv=${clampedPv}`;
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal,
    });

    if (res.status === 429) {
      cloudCooldownUntil = Date.now() + 60_000;
      return null;
    }
    if (res.status === 404) {
      setCloudCache(cacheKey, null);
      return null;
    }
    if (!res.ok) return null;

    const data = (await res.json()) as LichessCloudEvalResponse;
    if (!data?.pvs || data.pvs.length === 0) {
      setCloudCache(cacheKey, null);
      return null;
    }

    const lines: PvLine[] = [];
    for (let i = 0; i < Math.min(data.pvs.length, clampedPv); i++) {
      const pv = data.pvs[i];
      const pvUci = (pv.moves || '').trim().split(/\s+/).filter(Boolean).slice(0, 8);
      if (pvUci.length === 0) continue;
      lines.push({
        multipv: i + 1,
        ...(pv.cp !== undefined ? { cp: pv.cp } : {}),
        ...(pv.mate !== undefined ? { mate: pv.mate } : {}),
        pvUci,
      });
    }

    if (lines.length === 0) {
      setCloudCache(cacheKey, null);
      return null;
    }

    const primary = lines[0];
    const result: EngineEval = {
      cp: primary.cp,
      mate: primary.mate,
      bestMove: primary.pvUci[0] || '',
      pvUci: primary.pvUci,
      depth: data.depth ?? 20,
      knodes: data.knodes,
      source: 'cloud',
      lines,
    };

    setCloudCache(cacheKey, result);
    return result;
  } catch {
    return null;
  }
}
