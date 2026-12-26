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

/** Builds a lossless unified PGN combining user variation tree (branches, NAGs, comments, [%cal]/[%csl]) with mainline Stockfish [%eval] and [%clk] tags. */
export interface BuildUnifiedPgnOptions {
  tree: import('./variationTree.ts').VariationTree;
  analysis?: GameAnalysis | null;
  headers?: Record<string, string>;
  lang?: 'tr' | 'en';
  includeEngineEval?: boolean;
  includeEngineNotes?: boolean;
  includeClocks?: boolean;
}

export function buildUnifiedPgn(opts: BuildUnifiedPgnOptions): string {
  const {
    tree,
    analysis,
    lang = 'tr',
    includeEngineEval = true,
    includeEngineNotes = true,
    includeClocks = true,
  } = opts;
  const en = lang === 'en';
  const outHeaders: Record<string, string> = { ...(opts.headers ?? {}) };
  const startFenStd = isStandardStartFen(tree.initialFen);
  if (!startFenStd) {
    outHeaders.SetUp = '1';
    outHeaders.FEN = tree.initialFen;
  }
  if (!outHeaders.Result) outHeaders.Result = '*';

  const headerLines = Object.entries(outHeaders)
    .filter(([, v]) => typeof v === 'string' && v.trim() !== '')
    .map(([k, v]) => `[${k} "${escapeHeader(v)}"]`);

  // Index mainline nodes by ply so engine evals align only when mainline matches analysis.
  const analysisByPly = new Map<number, GameAnalysis['moves'][number]>();
  const mainlineIds = new Set<string>();
  if (analysis && analysis.moves.length > 0) {
    let curId: string | undefined = tree.rootChildren[0];
    let plyIdx = 0;
    let aligned = true;
    while (curId && plyIdx < analysis.moves.length) {
      const node: import('./variationTree.ts').MoveNode | undefined = tree.nodes[curId];
      const am = analysis.moves[plyIdx];
      if (!node || (node.uci !== am.uci && node.san !== am.san)) {
        aligned = false;
        break;
      }
      mainlineIds.add(node.id);
      analysisByPly.set(node.ply, am);
      curId = node.children[0];
      plyIdx++;
    }
    if (!aligned && mainlineIds.size === 0) {
      analysisByPly.clear();
    }
  }

  const getChildren = (parentId: string | 'root'): string[] =>
    parentId === 'root' ? tree.rootChildren : tree.nodes[parentId]?.children ?? [];

  const getMoveNumInfo = (fenBefore: string): { moveNum: number; turn: 'w' | 'b' } => {
    const parts = fenBefore.split(' ');
    return {
      turn: parts[1] === 'b' ? 'b' : 'w',
      moveNum: Math.max(1, Number.parseInt(parts[5] || '1', 10) || 1),
    };
  };

  const formatCommentBlock = (
    textParts: string[],
    evalTag: string | undefined,
    clkTag: string | undefined,
    shapes: import('./variationTree.ts').BoardAnnotationShape[] | undefined
  ): string => {
    const parts: string[] = [];
    if (includeEngineEval && evalTag) parts.push(`[%eval ${evalTag}]`);
    if (includeClocks && clkTag) parts.push(`[%clk ${clkTag}]`);
    if (shapes && shapes.length > 0) {
      const cal: string[] = [];
      const csl: string[] = [];
      const codeMap: Record<string, string> = { green: 'G', red: 'R', blue: 'B', yellow: 'Y' };
      for (const s of shapes) {
        const c = codeMap[s.brush] || 'G';
        if (s.dest) cal.push(`${c}${s.orig}${s.dest}`);
        else csl.push(`${c}${s.orig}`);
      }
      if (csl.length > 0) parts.push(`[%csl ${csl.join(',')}]`);
      if (cal.length > 0) parts.push(`[%cal ${cal.join(',')}]`);
    }
    for (const tp of textParts) {
      const clean = sanitizeComment(tp);
      if (clean) parts.push(clean);
    }
    return parts.length > 0 ? ` {${parts.join(' ')}}` : '';
  };

  const nagCodeMap: Record<string, number> = {
    '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6,
    '=': 10, '⩲': 14, '⩱': 15, '±': 16, '∓': 17, '+-': 18, '-+': 19,
  };

  const serializeBranch = (firstNodeId: string, parentFen: string, forceNum: boolean): string => {
    const out: string[] = [];
    let curId: string | undefined = firstNodeId;
    let fenBefore = parentFen;
    let needNum = forceNum;
    let guard = 0;

    while (curId && guard++ < 1000) {
      const node: import('./variationTree.ts').MoveNode | undefined = tree.nodes[curId];
      if (!node) break;
      const { moveNum, turn } = getMoveNumInfo(fenBefore);
      const prefix = turn === 'w' ? `${moveNum}. ` : needNum ? `${moveNum}... ` : '';
      const am = mainlineIds.has(node.id) ? analysisByPly.get(node.ply) : undefined;

      // User NAGs take priority; otherwise fall back to engine classification NAG.
      let nagStr = '';
      if (node.nags && node.nags.length > 0) {
        nagStr = node.nags
          .map((n: string) => nagCodeMap[n])
          .filter((c: number | undefined): c is number => typeof c === 'number')
          .map((c: number) => ` $${c}`)
          .join('');
      } else if (am) {
        const autoNag = classificationToNag(am.classification);
        if (autoNag) nagStr = ` ${autoNag}`;
      }

      const evalTag = am ? formatEvalTag(am.evalAfter) : node.evalTag;
      const textParts: string[] = [];
      if (node.comment) textParts.push(node.comment);
      if (includeEngineNotes && am && !node.comment) {
        const expText = en ? am.explanation?.textEn : am.explanation?.textTr;
        if (expText) textParts.push(expText);
        const isErr =
          am.classification === 'Inaccuracy' ||
          am.classification === 'Mistake' ||
          am.classification === 'Miss' ||
          am.classification === 'Blunder';
        if (isErr && am.bestMoveSan && am.bestMoveSan !== am.san) {
          textParts.push(en ? `Best: ${am.bestMoveSan}` : `En iyi: ${am.bestMoveSan}`);
        }
      }
      const commentStr = formatCommentBlock(textParts, evalTag, node.clk, node.shapes);
      out.push(`${prefix}${node.san}${nagStr}${commentStr}`);

      const siblings = getChildren(node.parentId);
      if (siblings[0] === node.id && siblings.length > 1) {
        for (const altId of siblings.slice(1)) {
          const alt = serializeBranch(altId, fenBefore, true);
          if (alt) out.push(`(${alt})`);
        }
        needNum = true;
      } else {
        needNum = Boolean(commentStr);
      }

      fenBefore = node.fenAfter;
      curId = node.children[0];
    }
    return out.join(' ');
  };

  const bodyParts: string[] = [];
  const rootBlock = formatCommentBlock(
    tree.rootComment ? [tree.rootComment] : [],
    undefined,
    undefined,
    tree.rootShapes
  );
  if (rootBlock) bodyParts.push(rootBlock.trim());
  if (tree.rootChildren.length > 0) {
    const main = serializeBranch(tree.rootChildren[0], tree.initialFen, true);
    if (main) bodyParts.push(main);
  }
  const movetext = bodyParts.length > 0 ? `${bodyParts.join(' ')} ${outHeaders.Result}` : outHeaders.Result;
  return headerLines.length > 0 ? `${headerLines.join('\n')}\n\n${movetext}` : movetext;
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
