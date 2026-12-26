import { Chess } from 'chess.js';

export const STANDARD_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const MOVE_NAGS = ['!', '?', '!!', '??', '!?', '?!'] as const;
export const EVAL_NAGS = ['=', '⩲', '⩱', '±', '∓', '+-', '-+'] as const;
export type NagSymbol = (typeof MOVE_NAGS)[number] | (typeof EVAL_NAGS)[number];

const NAG_TO_CODE: Record<string, number> = {
  '!': 1,
  '?': 2,
  '!!': 3,
  '??': 4,
  '!?': 5,
  '?!': 6,
  '=': 10,
  '⩲': 14,
  '⩱': 15,
  '±': 16,
  '∓': 17,
  '+-': 18,
  '-+': 19,
};

const CODE_TO_NAG: Record<number, NagSymbol> = Object.fromEntries(
  Object.entries(NAG_TO_CODE).map(([sym, code]) => [code, sym as NagSymbol])
);

export type AnnotationBrush = 'green' | 'red' | 'blue' | 'yellow';

export interface BoardAnnotationShape {
  orig: string;
  dest?: string;
  brush: AnnotationBrush;
}

const BRUSH_TO_CODE: Record<AnnotationBrush, string> = {
  green: 'G',
  red: 'R',
  blue: 'B',
  yellow: 'Y',
};

const CODE_TO_BRUSH: Record<string, AnnotationBrush> = {
  G: 'green',
  R: 'red',
  B: 'blue',
  Y: 'yellow',
};

export interface MoveNode {
  id: string;
  parentId: string | 'root';
  san: string;
  uci: string;
  fenAfter: string;
  ply: number;
  comment?: string;
  nags?: NagSymbol[];
  shapes?: BoardAnnotationShape[];
  clk?: string;
  evalTag?: string;
  children: string[];
}

export interface VariationTree {
  initialFen: string;
  rootId: 'root';
  rootComment?: string;
  rootShapes?: BoardAnnotationShape[];
  nodes: Record<string, MoveNode>;
  rootChildren: string[];
}

let nodeSeq = 0;
function makeNodeId(): string {
  nodeSeq += 1;
  return `n${nodeSeq}_${Math.random().toString(36).slice(2, 6)}`;
}

function getChildrenIds(tree: VariationTree, parentId: string | 'root'): string[] {
  return parentId === 'root' ? tree.rootChildren : tree.nodes[parentId]?.children ?? [];
}

function withChildrenIds(
  tree: VariationTree,
  parentId: string | 'root',
  children: string[]
): VariationTree {
  if (parentId === 'root') {
    return { ...tree, rootChildren: children };
  }
  const parent = tree.nodes[parentId];
  if (!parent) return tree;
  return {
    ...tree,
    nodes: {
      ...tree.nodes,
      [parentId]: { ...parent, children },
    },
  };
}

export function createVariationTree(initialFen?: string): VariationTree {
  const fen = initialFen?.trim() || STANDARD_START_FEN;
  return {
    initialFen: fen,
    rootId: 'root',
    nodes: {},
    rootChildren: [],
  };
}

export function getNodeFen(tree: VariationTree, nodeId: string | 'root'): string {
  if (nodeId === 'root') return tree.initialFen;
  return tree.nodes[nodeId]?.fenAfter || tree.initialFen;
}

export function getPathToNode(tree: VariationTree, nodeId: string | 'root'): MoveNode[] {
  if (nodeId === 'root') return [];
  const path: MoveNode[] = [];
  let cur: string | 'root' = nodeId;
  let guard = 0;
  while (cur !== 'root' && guard++ < 1000) {
    const node = tree.nodes[cur];
    if (!node) break;
    path.push(node);
    cur = node.parentId;
  }
  path.reverse();
  return path;
}

export function getMainlineNodes(tree: VariationTree): MoveNode[] {
  const out: MoveNode[] = [];
  let nextId: string | undefined = tree.rootChildren[0];
  let guard = 0;
  while (nextId && guard++ < 1000) {
    const node: MoveNode | undefined = tree.nodes[nextId];
    if (!node) break;
    out.push(node);
    nextId = node.children[0];
  }
  return out;
}

export function getNodeIdAtMainlinePly(tree: VariationTree, ply: number): string {
  if (ply <= 0) return 'root';
  const main = getMainlineNodes(tree);
  return main[Math.min(ply, main.length) - 1]?.id ?? 'root';
}

export function isNodeOnMainline(tree: VariationTree, nodeId: string | 'root'): boolean {
  if (nodeId === 'root') return true;
  let cur: string | 'root' = nodeId;
  let guard = 0;
  while (cur !== 'root' && guard++ < 1000) {
    const node = tree.nodes[cur];
    if (!node) return false;
    const siblings = getChildrenIds(tree, node.parentId);
    if (siblings[0] !== cur) return false;
    cur = node.parentId;
  }
  return true;
}

export function getMainlinePgn(tree: VariationTree): string {
  const main = getMainlineNodes(tree);
  if (main.length === 0) return '';
  const c = new Chess(tree.initialFen);
  for (const n of main) {
    c.move({
      from: n.uci.slice(0, 2),
      to: n.uci.slice(2, 4),
      ...(n.uci[4] ? { promotion: n.uci[4] as 'q' | 'r' | 'b' | 'n' } : {}),
    });
  }
  if (tree.initialFen !== STANDARD_START_FEN) {
    c.setHeader('SetUp', '1');
    c.setHeader('FEN', tree.initialFen);
  }
  return c.pgn();
}

export function getMainlineUcis(tree: VariationTree): string[] {
  return getMainlineNodes(tree).map((n) => n.uci);
}

export function extractMainlineUcisFromPgn(pgn: string | undefined, initialFen?: string): string[] | null {
  if (!pgn || !pgn.trim()) return null;
  try {
    const parsed = parsePgnToTree(pgn, initialFen);
    return getMainlineUcis(parsed.tree);
  } catch {
    return null;
  }
}

export function addMoveToTree(
  tree: VariationTree,
  parentId: string | 'root',
  move: string | { from: string; to: string; promotion?: 'q' | 'r' | 'b' | 'n' }
): { tree: VariationTree; nodeId: string; created: boolean } | null {
  const parentFen = getNodeFen(tree, parentId);
  const parentPly = parentId === 'root' ? 0 : tree.nodes[parentId]?.ply ?? 0;
  try {
    const chess = new Chess(parentFen);
    const played = chess.move(move);
    const uci = `${played.from}${played.to}${played.promotion || ''}`;
    const existingIds = getChildrenIds(tree, parentId);
    for (const cid of existingIds) {
      if (tree.nodes[cid]?.uci === uci) {
        return { tree, nodeId: cid, created: false };
      }
    }
    const id = makeNodeId();
    const newNode: MoveNode = {
      id,
      parentId,
      san: played.san,
      uci,
      fenAfter: chess.fen(),
      ply: parentPly + 1,
      children: [],
    };
    const nextNodes = { ...tree.nodes, [id]: newNode };
    const nextTree = withChildrenIds(
      { ...tree, nodes: nextNodes },
      parentId,
      [...existingIds, id]
    );
    return { tree: nextTree, nodeId: id, created: true };
  } catch {
    return null;
  }
}

export function addLineToTree(
  tree: VariationTree,
  parentId: string | 'root',
  ucis: string[]
): { tree: VariationTree; nodeId: string } {
  let curTree = tree;
  let curId: string | 'root' = parentId;
  for (const u of ucis) {
    if (!u || u.length < 4) break;
    const res = addMoveToTree(curTree, curId, {
      from: u.slice(0, 2),
      to: u.slice(2, 4),
      ...(u[4] ? { promotion: u[4] as 'q' | 'r' | 'b' | 'n' } : {}),
    });
    if (!res) break;
    curTree = res.tree;
    curId = res.nodeId;
  }
  return { tree: curTree, nodeId: curId };
}

export function promoteVariation(tree: VariationTree, nodeId: string): VariationTree {
  if (!tree.nodes[nodeId]) return tree;
  // Find the first ancestor branch where node is not children[0] and promote it.
  let cur: string = nodeId;
  let targetParent: string | 'root' | null = null;
  let targetChild: string | null = null;
  let guard = 0;
  while (cur !== 'root' && guard++ < 1000) {
    const node = tree.nodes[cur];
    if (!node) break;
    const siblings = getChildrenIds(tree, node.parentId);
    if (siblings[0] !== cur) {
      targetParent = node.parentId;
      targetChild = cur;
      break;
    }
    cur = node.parentId;
  }
  if (!targetParent || !targetChild) return tree;
  const siblings = getChildrenIds(tree, targetParent);
  const reordered = [targetChild, ...siblings.filter((id) => id !== targetChild)];
  return withChildrenIds(tree, targetParent, reordered);
}

export function promoteVariationToMainline(tree: VariationTree, nodeId: string): VariationTree {
  if (!tree.nodes[nodeId]) return tree;
  let next = tree;
  let guard = 0;
  while (!isNodeOnMainline(next, nodeId) && guard++ < 64) {
    const promoted = promoteVariation(next, nodeId);
    if (promoted === next) break;
    next = promoted;
  }
  return next;
}

export function deleteVariation(
  tree: VariationTree,
  nodeId: string
): { tree: VariationTree; fallbackNodeId: string } {
  const target = tree.nodes[nodeId];
  if (!target) return { tree, fallbackNodeId: 'root' };

  const toDelete = new Set<string>();
  const stack = [nodeId];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (toDelete.has(id)) continue;
    toDelete.add(id);
    const n = tree.nodes[id];
    if (n) {
      for (const cid of n.children) stack.push(cid);
    }
  }

  const nextNodes: Record<string, MoveNode> = {};
  for (const [id, n] of Object.entries(tree.nodes)) {
    if (!toDelete.has(id)) nextNodes[id] = n;
  }

  const parentId = target.parentId;
  const nextChildren = getChildrenIds(tree, parentId).filter((id) => id !== nodeId);
  const nextTree = withChildrenIds({ ...tree, nodes: nextNodes }, parentId, nextChildren);
  return { tree: nextTree, fallbackNodeId: parentId };
}

/** Deletes all descendants after `nodeId` (keeping `nodeId` itself). For 'root', clears the tree. */
export function truncateFromNode(tree: VariationTree, nodeId: string | 'root'): VariationTree {
  if (nodeId === 'root') {
    return { ...tree, nodes: {}, rootChildren: [] };
  }
  const target = tree.nodes[nodeId];
  if (!target || target.children.length === 0) return tree;

  const toDelete = new Set<string>();
  const stack = [...target.children];
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (toDelete.has(id)) continue;
    toDelete.add(id);
    const n = tree.nodes[id];
    if (n) {
      for (const cid of n.children) stack.push(cid);
    }
  }

  const nextNodes: Record<string, MoveNode> = {};
  for (const [id, n] of Object.entries(tree.nodes)) {
    if (!toDelete.has(id)) nextNodes[id] = n;
  }
  nextNodes[nodeId] = { ...target, children: [] };
  return { ...tree, nodes: nextNodes };
}

/** Moves a node one slot earlier (`-1`) or later (`1`) among its parent's children. */
export function reorderSiblingVariation(
  tree: VariationTree,
  nodeId: string,
  direction: -1 | 1
): VariationTree {
  const node = tree.nodes[nodeId];
  if (!node) return tree;
  const siblings = getChildrenIds(tree, node.parentId);
  const idx = siblings.indexOf(nodeId);
  const targetIdx = idx + direction;
  if (idx === -1 || targetIdx < 0 || targetIdx >= siblings.length) return tree;
  const next = [...siblings];
  const [moved] = next.splice(idx, 1);
  next.splice(targetIdx, 0, moved);
  return withChildrenIds(tree, node.parentId, next);
}

const VALID_SQUARE_RE = /^[a-h][1-8]$/;

export function normalizeShapes(shapes: BoardAnnotationShape[] | undefined): BoardAnnotationShape[] {
  if (!shapes || shapes.length === 0) return [];
  const seen = new Set<string>();
  const out: BoardAnnotationShape[] = [];
  for (const s of shapes) {
    const orig = s.orig?.toLowerCase();
    if (!VALID_SQUARE_RE.test(orig)) continue;
    const dest = s.dest && s.dest.toLowerCase() !== orig && VALID_SQUARE_RE.test(s.dest.toLowerCase())
      ? s.dest.toLowerCase()
      : undefined;
    const brush: AnnotationBrush =
      s.brush === 'red' || s.brush === 'blue' || s.brush === 'yellow' ? s.brush : 'green';
    const key = `${brush}:${orig}:${dest || ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(dest ? { orig, dest, brush } : { orig, brush });
  }
  return out;
}

export function setNodeShapes(
  tree: VariationTree,
  nodeId: string | 'root',
  shapes: BoardAnnotationShape[]
): VariationTree {
  const normalized = normalizeShapes(shapes);
  if (nodeId === 'root') {
    return { ...tree, rootShapes: normalized.length > 0 ? normalized : undefined };
  }
  const node = tree.nodes[nodeId];
  if (!node) return tree;
  return {
    ...tree,
    nodes: {
      ...tree.nodes,
      [nodeId]: { ...node, shapes: normalized.length > 0 ? normalized : undefined },
    },
  };
}

export function parsePgnCommands(rawComment: string): {
  text: string;
  shapes: BoardAnnotationShape[];
  clk?: string;
  evalTag?: string;
} {
  const shapes: BoardAnnotationShape[] = [];
  let clk: string | undefined;
  let evalTag: string | undefined;

  const text = rawComment
    .replace(/\[%([a-zA-Z]+)\s+([^\]]*)\]/g, (_full, cmd: string, rawVal: string) => {
      const key = cmd.toLowerCase();
      const val = rawVal.trim();
      if (key === 'cal') {
        for (const item of val.split(',')) {
          const tok = item.trim();
          const m = tok.match(/^([GRBY])([a-h][1-8])([a-h][1-8])$/i);
          if (m) {
            const brush = CODE_TO_BRUSH[m[1].toUpperCase()] ?? 'green';
            shapes.push({ orig: m[2].toLowerCase(), dest: m[3].toLowerCase(), brush });
          }
        }
      } else if (key === 'csl') {
        for (const item of val.split(',')) {
          const tok = item.trim();
          const m = tok.match(/^([GRBY])([a-h][1-8])$/i);
          if (m) {
            const brush = CODE_TO_BRUSH[m[1].toUpperCase()] ?? 'green';
            shapes.push({ orig: m[2].toLowerCase(), brush });
          }
        }
      } else if (key === 'clk' && val) {
        clk = val;
      } else if (key === 'eval' && val) {
        evalTag = val;
      }
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();

  return { text, shapes: normalizeShapes(shapes), clk, evalTag };
}

export function stripPgnCommands(comment: string): string {
  return comment.replace(/\[%[a-zA-Z]+[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
}

export function formatShapesAsPgnCommands(shapes?: BoardAnnotationShape[]): string[] {
  const normalized = normalizeShapes(shapes);
  if (normalized.length === 0) return [];
  const cal: string[] = [];
  const csl: string[] = [];
  for (const s of normalized) {
    const code = BRUSH_TO_CODE[s.brush] || 'G';
    if (s.dest) cal.push(`${code}${s.orig}${s.dest}`);
    else csl.push(`${code}${s.orig}`);
  }
  const out: string[] = [];
  if (csl.length > 0) out.push(`[%csl ${csl.join(',')}]`);
  if (cal.length > 0) out.push(`[%cal ${cal.join(',')}]`);
  return out;
}

export function setNodeComment(
  tree: VariationTree,
  nodeId: string | 'root',
  comment: string
): VariationTree {
  const trimmed = comment.replace(/[{}]/g, '').trim();
  if (nodeId === 'root') {
    return { ...tree, rootComment: trimmed || undefined };
  }
  const node = tree.nodes[nodeId];
  if (!node) return tree;
  return {
    ...tree,
    nodes: {
      ...tree.nodes,
      [nodeId]: { ...node, comment: trimmed || undefined },
    },
  };
}

export function toggleNodeNag(
  tree: VariationTree,
  nodeId: string,
  nag: NagSymbol
): VariationTree {
  const node = tree.nodes[nodeId];
  if (!node) return tree;
  const isMoveNag = (MOVE_NAGS as readonly string[]).includes(nag);
  const current = node.nags ?? [];
  const hasIt = current.includes(nag);
  let next: NagSymbol[];
  if (hasIt) {
    next = current.filter((n) => n !== nag);
  } else {
    // Allow at most one move nag and one eval nag at a time.
    const filtered = current.filter(
      (n) => (MOVE_NAGS as readonly string[]).includes(n) !== isMoveNag
    );
    next = [...filtered, nag];
  }
  return {
    ...tree,
    nodes: {
      ...tree.nodes,
      [nodeId]: { ...node, nags: next.length > 0 ? next : undefined },
    },
  };
}

interface Token {
  type: 'lpar' | 'rpar' | 'comment' | 'nag' | 'result' | 'symbol';
  value: string;
}

const RESULT_TOKENS = new Set(['1-0', '0-1', '1/2-1/2', '*']);

function tokenizePgnBody(body: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < body.length) {
    const ch = body[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '{') {
      const end = body.indexOf('}', i + 1);
      if (end === -1) {
        tokens.push({ type: 'comment', value: body.slice(i + 1).trim() });
        break;
      }
      tokens.push({ type: 'comment', value: body.slice(i + 1, end).trim() });
      i = end + 1;
      continue;
    }
    if (ch === ';') {
      const end = body.indexOf('\n', i + 1);
      if (end === -1) {
        tokens.push({ type: 'comment', value: body.slice(i + 1).trim() });
        break;
      }
      tokens.push({ type: 'comment', value: body.slice(i + 1, end).trim() });
      i = end + 1;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lpar', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rpar', value: ')' });
      i++;
      continue;
    }
    if (ch === '$') {
      let j = i + 1;
      while (j < body.length && /\d/.test(body[j])) j++;
      tokens.push({ type: 'nag', value: body.slice(i, j) });
      i = j;
      continue;
    }
    // Tolerate a stray comment terminator in pasted or previously saved PGN.
    if (ch === '}') {
      i++;
      continue;
    }
    let j = i;
    while (j < body.length && !/[\s(){};]/.test(body[j])) j++;
    const raw = body.slice(i, j);
    i = j;
    if (RESULT_TOKENS.has(raw)) {
      tokens.push({ type: 'result', value: raw });
    } else if (/^\d+\.+$/.test(raw) || raw === '...') {
      continue; // move number marker
    } else {
      // Strip leading move number attached to move (e.g. "1.e4" or "1...e5")
      const cleaned = raw.replace(/^\d+\.+/, '');
      if (cleaned) {
        tokens.push({ type: 'symbol', value: cleaned });
      }
    }
  }
  return tokens;
}

function splitSanAndInlineNag(sym: string): { san: string; nag?: NagSymbol } {
  const m = sym.match(/^(.+?)(!!|\?\?|!\?|\?!|!|\?)$/);
  if (m) {
    return { san: m[1], nag: m[2] as NagSymbol };
  }
  return { san: sym };
}

export function parsePgnToTree(
  pgn: string,
  overrideInitialFen?: string
): {
  tree: VariationTree;
  headers: Record<string, string>;
  lastMainlineNodeId: string;
} {
  const headers: Record<string, string> = {};
  let rest = (pgn || '').trim();
  const headerRe = /^\s*\[([A-Za-z0-9_]+)\s+"((?:\\.|[^"\\])*)"\]\s*/;
  while (true) {
    const m = rest.match(headerRe);
    if (!m) break;
    headers[m[1]] = m[2].replace(/\\"/g, '"').replace(/\\\\/g, '\\');
    rest = rest.slice(m[0].length);
  }

  const startFen = overrideInitialFen?.trim() || headers.FEN?.trim() || STANDARD_START_FEN;
  let tree = createVariationTree(startFen);
  const tokens = tokenizePgnBody(rest);

  let currentId: string | 'root' = 'root';
  let lastMoveId: string | 'root' = 'root';
  const stack: Array<{ currentId: string | 'root'; lastMoveId: string | 'root' }> = [];
  let inVariationPendingFirstMove = false;

  for (const tok of tokens) {
    if (tok.type === 'result') break;
    if (tok.type === 'lpar') {
      stack.push({ currentId, lastMoveId });
      // RAV starts from the position BEFORE the last move played
      const parentOfLast = lastMoveId === 'root' ? 'root' : tree.nodes[lastMoveId]?.parentId ?? 'root';
      currentId = parentOfLast;
      lastMoveId = parentOfLast;
      inVariationPendingFirstMove = true;
      continue;
    }
    if (tok.type === 'rpar') {
      const saved = stack.pop();
      if (saved) {
        currentId = saved.currentId;
        lastMoveId = saved.lastMoveId;
      }
      inVariationPendingFirstMove = false;
      continue;
    }
    if (tok.type === 'comment') {
      const parsed = parsePgnCommands(tok.value);
      const targetId = lastMoveId;
      if (parsed.text) {
        const existing = targetId === 'root' ? tree.rootComment : tree.nodes[targetId]?.comment;
        const combined = existing ? `${existing} ${parsed.text}` : parsed.text;
        tree = setNodeComment(tree, targetId, combined);
      }
      if (parsed.shapes.length > 0) {
        const existingShapes = targetId === 'root' ? tree.rootShapes : tree.nodes[targetId]?.shapes;
        tree = setNodeShapes(tree, targetId, [...(existingShapes ?? []), ...parsed.shapes]);
      }
      if (targetId !== 'root' && (parsed.clk || parsed.evalTag)) {
        const node = tree.nodes[targetId];
        if (node) {
          tree = {
            ...tree,
            nodes: {
              ...tree.nodes,
              [targetId]: {
                ...node,
                ...(parsed.clk ? { clk: parsed.clk } : {}),
                ...(parsed.evalTag ? { evalTag: parsed.evalTag } : {}),
              },
            },
          };
        }
      }
      void inVariationPendingFirstMove;
      continue;
    }
    if (tok.type === 'nag') {
      const code = Number.parseInt(tok.value.slice(1), 10);
      const sym = CODE_TO_NAG[code];
      if (sym && lastMoveId !== 'root') {
        tree = toggleNodeNag(tree, lastMoveId, sym);
      }
      continue;
    }
    if (tok.type === 'symbol') {
      if (
        (MOVE_NAGS as readonly string[]).includes(tok.value) ||
        (EVAL_NAGS as readonly string[]).includes(tok.value)
      ) {
        if (lastMoveId !== 'root') {
          tree = toggleNodeNag(tree, lastMoveId, tok.value as NagSymbol);
        }
        continue;
      }
      inVariationPendingFirstMove = false;
      const { san, nag } = splitSanAndInlineNag(tok.value);
      const added = addMoveToTree(tree, currentId, san);
      if (!added) continue;
      tree = added.tree;
      currentId = added.nodeId;
      lastMoveId = added.nodeId;
      if (nag) {
        tree = toggleNodeNag(tree, lastMoveId, nag);
      }
    }
  }

  const main = getMainlineNodes(tree);
  return {
    tree,
    headers,
    lastMainlineNodeId: main.length > 0 ? main[main.length - 1].id : 'root',
  };
}

function getMoveNumberInfo(fenBefore: string): { moveNum: number; turn: 'w' | 'b' } {
  const parts = fenBefore.split(' ');
  const turn: 'w' | 'b' = parts[1] === 'b' ? 'b' : 'w';
  const moveNum = Math.max(1, Number.parseInt(parts[5] || '1', 10) || 1);
  return { moveNum, turn };
}

function buildCommentBlock(
  comment?: string,
  shapes?: BoardAnnotationShape[],
  clk?: string,
  evalTag?: string
): string {
  const parts: string[] = [];
  if (evalTag) parts.push(`[%eval ${evalTag}]`);
  if (clk) parts.push(`[%clk ${clk}]`);
  parts.push(...formatShapesAsPgnCommands(shapes));
  if (comment) parts.push(comment.replace(/[{}]/g, '').trim());
  const joined = parts.filter(Boolean).join(' ');
  return joined ? `{${joined}}` : '';
}

function formatNodeToken(node: MoveNode, forceNumber: boolean, fenBefore: string): string {
  const { moveNum, turn } = getMoveNumberInfo(fenBefore);
  const prefix = turn === 'w' ? `${moveNum}. ` : forceNumber ? `${moveNum}... ` : '';
  const nagCodes = (node.nags ?? [])
    .map((n) => NAG_TO_CODE[n])
    .filter((c): c is number => typeof c === 'number')
    .map((c) => ` $${c}`)
    .join('');
  const block = buildCommentBlock(node.comment, node.shapes, node.clk, node.evalTag);
  const comment = block ? ` ${block}` : '';
  return `${prefix}${node.san}${nagCodes}${comment}`;
}

function serializeLine(
  tree: VariationTree,
  firstNodeId: string,
  parentFen: string,
  forceFirstNumber: boolean
): string {
  const tokens: string[] = [];
  let curId: string | undefined = firstNodeId;
  let fenBefore = parentFen;
  let needNum = forceFirstNumber;

  let guard = 0;
  while (curId && guard++ < 1000) {
    const node: MoveNode | undefined = tree.nodes[curId];
    if (!node) break;
    tokens.push(formatNodeToken(node, needNum, fenBefore));

    const parentId = node.parentId;
    const siblings = getChildrenIds(tree, parentId);
    // Only emit sibling variations for the main continuation at this branch point
    if (siblings[0] === node.id && siblings.length > 1) {
      for (const altId of siblings.slice(1)) {
        const altText = serializeLine(tree, altId, fenBefore, true);
        if (altText) tokens.push(`(${altText})`);
      }
      needNum = true;
    } else {
      needNum = Boolean(node.comment || (node.shapes && node.shapes.length > 0) || node.clk || node.evalTag);
    }

    fenBefore = node.fenAfter;
    curId = node.children[0];
  }
  return tokens.join(' ');
}

export function serializeTreeToPgn(
  tree: VariationTree,
  headers?: Record<string, string>
): string {
  const outHeaders: Record<string, string> = { ...(headers ?? {}) };
  if (tree.initialFen !== STANDARD_START_FEN) {
    outHeaders.SetUp = '1';
    outHeaders.FEN = tree.initialFen;
  }
  const headerLines = Object.entries(outHeaders)
    .filter(([, v]) => typeof v === 'string' && v.trim() !== '')
    .map(([k, v]) => `[${k} "${v.replace(/"/g, '\\"')}"]`);

  const bodyParts: string[] = [];
  const rootBlock = buildCommentBlock(tree.rootComment, tree.rootShapes);
  if (rootBlock) {
    bodyParts.push(rootBlock);
  }
  if (tree.rootChildren.length > 0) {
    const main = serializeLine(tree, tree.rootChildren[0], tree.initialFen, true);
    if (main) bodyParts.push(main);
  }
  const result = outHeaders.Result || '*';
  const movetext = bodyParts.length > 0 ? `${bodyParts.join(' ')} ${result}` : result;
  return headerLines.length > 0 ? `${headerLines.join('\n')}\n\n${movetext}` : movetext;
}
