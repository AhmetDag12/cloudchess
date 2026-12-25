import type { GameAnalysis, MoveClass } from '../engine/analyzer';
import type { EngineEval } from '../engine/stockfish';

const START_FEN_PLACEMENT = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -';

/** Formats an engine evaluation into a standard `[%eval ...]` PGN comment value. */
export function formatEvalTag(ev: EngineEval): string {
  if (ev.mated === 'b') return '#0';
  if (ev.mated === 'w') return '#-0';
  if (ev.mate !== undefined) return `#${ev.mate}`;
  const cp = ev.cp ?? 0;
  return (cp / 100).toFixed(2);
}

/** Maps a CloudChess move classification to its standard PGN Numeric Annotation Glyph (NAG). */
export function classificationToNag(cls: MoveClass): string {
  switch (cls) {
    case 'Brilliant':
      return '$3';
    case 'Great':
      return '$1';
    case 'Inaccuracy':
      return '$6';
    case 'Mistake':
      return '$2';
    case 'Miss':
    case 'Blunder':
      return '$4';
    default:
      return '';
  }
}

function escapeHeader(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/"/g, "'").trim();
}

function sanitizeComment(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').replace(/\{/g, '(').replace(/\}/g, ')').trim();
}

function isStandardStartFen(fen?: string): boolean {
  if (!fen) return true;
  const parts = fen.trim().split(/\s+/);
  return parts.slice(0, 4).join(' ') === START_FEN_PLACEMENT;
}

export interface BuildAnnotatedPgnOptions {
  analysis: GameAnalysis;
  whiteName?: string;
  blackName?: string;
  result?: string;
  opening?: { eco?: string; name?: string } | null;
  lang?: 'tr' | 'en';
  includeComments?: boolean;
  date?: string;
}

/**
 * Builds a standards-compliant annotated PGN containing `[%eval ...]` tags,
 * NAG glyphs (`$1`/`$2`/`$3`/`$4`/`$6`), and TR/EN move explanations.
 */
export function buildAnnotatedPgn(opts: BuildAnnotatedPgnOptions): string {
  const {
    analysis,
    whiteName = 'White',
    blackName = 'Black',
    opening,
    lang = 'tr',
    includeComments = true,
  } = opts;
  const en = lang === 'en';
  const resultToken =
    opts.result === '1-0' || opts.result === '0-1' || opts.result === '1/2-1/2'
      ? opts.result
      : '*';

  const now = new Date();
  const dateHeader =
    opts.date ||
    `${now.getUTCFullYear()}.${String(now.getUTCMonth() + 1).padStart(2, '0')}.${String(now.getUTCDate()).padStart(2, '0')}`;

  const headers: string[] = [
    '[Event "CloudChess Analysis"]',
    '[Site "https://cloudchess.online"]',
    `[Date "${escapeHeader(dateHeader)}"]`,
    `[White "${escapeHeader(whiteName)}"]`,
    `[Black "${escapeHeader(blackName)}"]`,
    `[Result "${resultToken}"]`,
  ];

  if (opening?.eco) {
    headers.push(`[ECO "${escapeHeader(opening.eco)}"]`);
  }
  if (opening?.name) {
    headers.push(`[Opening "${escapeHeader(opening.name)}"]`);
  }
  if (analysis.initialFen && !isStandardStartFen(analysis.initialFen)) {
    headers.push('[SetUp "1"]');
    headers.push(`[FEN "${escapeHeader(analysis.initialFen)}"]`);
  }

  const initialParts = (analysis.initialFen || '').trim().split(/\s+/);
  let moveNumber = Number(initialParts[5]) || 1;
  let needBlackNumber = initialParts[1] === 'b';

  const tokens: string[] = [];
  for (const m of analysis.moves) {
    const nag = classificationToNag(m.classification);
    let comment = '';
    if (includeComments) {
      const parts: string[] = [`[%eval ${formatEvalTag(m.evalAfter)}]`];
      const expText = en ? m.explanation?.textEn : m.explanation?.textTr;
      if (expText) {
        parts.push(sanitizeComment(expText));
      }
      const isMistake =
        m.classification === 'Inaccuracy' ||
        m.classification === 'Mistake' ||
        m.classification === 'Miss' ||
        m.classification === 'Blunder';
      if (isMistake && m.bestMoveSan && m.bestMoveSan !== m.san) {
        parts.push(en ? `Best: ${m.bestMoveSan}` : `En iyi: ${m.bestMoveSan}`);
      }
      comment = `{ ${parts.join(' ')} }`;
    }

    if (m.color === 'w') {
      tokens.push(`${moveNumber}. ${m.san}`);
      needBlackNumber = false;
    } else {
      if (needBlackNumber || tokens.length === 0) {
        tokens.push(`${moveNumber}... ${m.san}`);
      } else {
        tokens.push(m.san);
      }
      moveNumber += 1;
      needBlackNumber = false;
    }

    if (nag) {
      tokens.push(nag);
    }
    if (comment) {
      tokens.push(comment);
      if (m.color === 'w') {
        needBlackNumber = true;
      }
    }
    const isMistakeMove =
      m.classification === 'Inaccuracy' ||
      m.classification === 'Mistake' ||
      m.classification === 'Miss' ||
      m.classification === 'Blunder';
    if (includeComments && isMistakeMove && m.bestMoveSan && m.bestMoveSan !== m.san) {
      const ravNum = m.color === 'w' ? moveNumber : moveNumber - 1;
      const ravPrefix = m.color === 'w' ? `${ravNum}.` : `${ravNum}...`;
      const ravLine =
        m.pvSan && m.pvSan.length > 1 && m.pvSan[0] === m.bestMoveSan
          ? formatRavLine(m.pvSan.slice(0, 4), ravNum, m.color)
          : `${ravPrefix} ${m.bestMoveSan}`;
      tokens.push(`( ${ravLine} )`);
      if (m.color === 'w') {
        needBlackNumber = true;
      }
    }
  }

  tokens.push(resultToken);
  return `${headers.join('\n')}\n\n${tokens.join(' ')}`;
}

function formatRavLine(sans: string[], startMoveNum: number, startColor: 'w' | 'b'): string {
  const out: string[] = [];
  let num = startMoveNum;
  let color = startColor;
  for (let i = 0; i < sans.length; i++) {
    const san = sans[i];
    if (color === 'w') {
      out.push(`${num}. ${san}`);
      color = 'b';
    } else {
      out.push(i === 0 ? `${num}... ${san}` : san);
      num += 1;
      color = 'w';
    }
  }
  return out.join(' ');
}

/** Triggers a browser file download for generated text/PGN content. */
export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'application/x-chess-pgn;charset=utf-8'
): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
