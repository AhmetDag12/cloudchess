import { Chess } from 'chess.js';

/**
 * Milisaniye cinsinden kalan süreyi PGN `[%clk H:MM:SS]` biçimine çevirir.
 */
export function formatPgnClock(ms: number): string {
  const safeSec = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000));
  const h = Math.floor(safeSec / 3600);
  const m = Math.floor((safeSec % 3600) / 60);
  const s = safeSec % 60;
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseClockTokenSeconds(clockStr: string): number | undefined {
  const m = clockStr.trim().match(/^(\d+):(\d{1,2}):(\d{1,2})(?:\.\d+)?$/);
  if (!m) {
    const mmss = clockStr.trim().match(/^(\d+):(\d{1,2})(?:\.\d+)?$/);
    if (!mmss) return undefined;
    return Number(mmss[1]) * 60 + Number(mmss[2]);
  }
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/**
 * PGN metnindeki `[%clk ...]` yorumlarını okuyarak her yarı-hamle (0-tabanlı ply) için
 * hamleyi yapan oyuncunun kalan süresini saniye cinsinden döner.
 */
export function extractPgnClockSeconds(pgn: string): Array<number | undefined> {
  if (!pgn || !pgn.includes('[%clk')) return [];

  try {
    const chess = new Chess();
    chess.loadPgn(pgn);
    const history = chess.history({ verbose: true });
    if (history.length === 0) return [];

    const commentByFen = new Map<string, string>();
    for (const entry of chess.getComments()) {
      commentByFen.set(entry.fen, entry.comment);
    }

    let hasAny = false;
    const out: Array<number | undefined> = [];
    for (const h of history) {
      const comment = commentByFen.get(h.after);
      const match = comment ? comment.match(/\[%clk\s+([0-9:.]+)\]/) : null;
      if (match) {
        const sec = parseClockTokenSeconds(match[1]);
        out.push(sec);
        if (sec !== undefined) hasAny = true;
      } else {
        out.push(undefined);
      }
    }
    if (hasAny) return out;
  } catch {
    // Yedek ayrıştırıcıya düş
  }

  // Yedek: PGN hamle gövdesinden hamle ve {[%clk ...]} sırasını doğrudan tara
  const body = pgn.replace(/^\[[^\]]*\]\s*$/gm, '').trim();
  const tokenRe = /\{([^}]*)\}|(\d+\.+)|([KQRBNOa-h][^\s{}]*)/g;
  const out: Array<number | undefined> = [];
  let pendingLastMove = false;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(body)) !== null) {
    if (m[1] !== undefined) {
      const clk = m[1].match(/\[%clk\s+([0-9:.]+)\]/);
      if (clk && pendingLastMove) {
        out[out.length - 1] = parseClockTokenSeconds(clk[1]);
      }
    } else if (m[3] !== undefined && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(m[3])) {
      out.push(undefined);
      pendingLastMove = true;
    }
  }
  return out;
}
