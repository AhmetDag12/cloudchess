import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpCircle,
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MessageSquarePlus,
  Pencil,
  Scissors,
  Trash2,
} from 'lucide-react';
import { useI18n } from '../../i18n';
import { copyToClipboard } from '../../utils/chessHelpers';
import {
  EVAL_NAGS,
  getMainlineNodes,
  isNodeOnMainline,
  MOVE_NAGS,
  serializeTreeToPgn,
  type MoveNode,
  type NagSymbol,
  type VariationTree,
} from '../../utils/variationTree';

import type { AnalyzedMove, GameAnalysis } from '../../engine/analyzer';
import { MoveBadge } from '../MoveBadge';

interface VariationMoveTreeProps {
  tree: VariationTree;
  activeNodeId: string;
  headers?: Record<string, string>;
  unifiedPgn?: string;
  analysis?: GameAnalysis | null;
  hideNavControls?: boolean;
  hideMoveNumbers?: boolean;
  maxHeightClass?: string;
  commentFocusSignal?: number;
  onSelectNode: (nodeId: string) => void;
  onToggleNag: (nodeId: string, nag: NagSymbol) => void;
  onSetComment: (nodeId: string, comment: string) => void;
  onPromoteVariation: (nodeId: string) => void;
  onPromoteOneLevel?: (nodeId: string) => void;
  onDeleteVariation: (nodeId: string) => void;
  onTruncateFromNode?: (nodeId: string) => void;
  onReorderVariation?: (nodeId: string, direction: -1 | 1) => void;
}

function getMovePrefix(fenBefore: string, forceNumber: boolean): string {
  const parts = fenBefore.split(' ');
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const num = Math.max(1, Number.parseInt(parts[5] || '1', 10) || 1);
  if (turn === 'w') return `${num}.`;
  return forceNumber ? `${num}...` : '';
}

function shortAnalyzedEval(mv?: AnalyzedMove): string | null {
  if (!mv) return null;
  const ev = mv.evalAfter;
  if (ev.mate !== undefined) return `${ev.mate > 0 ? '+' : '-'}M${Math.abs(ev.mate)}`;
  if (ev.cp !== undefined) return `${ev.cp > 0 ? '+' : ''}${(ev.cp / 100).toFixed(1)}`;
  return null;
}

function isShortInlineVariation(tree: VariationTree, startId: string): boolean {
  let cur: string | undefined = startId;
  let count = 0;
  while (cur && count <= 3) {
    const node: MoveNode | undefined = tree.nodes[cur];
    if (!node) break;
    if (node.comment || node.children.length > 1) return false;
    count++;
    cur = node.children[0];
  }
  return count > 0 && count <= 2;
}

function MoveChip({
  node,
  prefix,
  active,
  analyzed,
  onSelect,
}: {
  node: MoveNode;
  prefix: string;
  active: boolean;
  analyzed?: AnalyzedMove;
  onSelect: (id: string) => void;
}) {
  const hasShapes = Boolean(node.shapes && node.shapes.length > 0);
  const showClassBadge =
    analyzed &&
    analyzed.classification !== 'Good' &&
    analyzed.classification !== 'Best' &&
    analyzed.classification !== 'Book';
  const evalChip = node.evalTag
    ? node.evalTag
    : showClassBadge
      ? shortAnalyzedEval(analyzed)
      : null;

  return (
    <button
      type="button"
      data-node-id={node.id}
      onClick={() => onSelect(node.id)}
      className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded font-mono text-[12px] transition-colors touch-manipulation ${
        active
          ? 'bg-safran/30 text-metin font-bold ring-1 ring-safran/60'
          : 'hover:bg-yuzey-2 text-metin'
      }`}
    >
      {prefix && <span className="text-metin-soluk text-[10px] mr-0.5 font-normal">{prefix}</span>}
      <span>{node.san}</span>
      {showClassBadge && analyzed && (
        <MoveBadge classification={analyzed.classification} size="xs" />
      )}
      {node.nags && node.nags.length > 0 && (
        <span className="text-[11px] font-bold text-ana ml-0.5">{node.nags.join('')}</span>
      )}
      {evalChip && (
        <span className="text-[9px] font-mono text-metin-soluk ml-0.5 opacity-80">{evalChip}</span>
      )}
      {hasShapes && (
        <Pencil
          className="w-2.5 h-2.5 text-ana/80 ml-0.5 self-center shrink-0"
          aria-hidden="true"
        />
      )}
    </button>
  );
}

function renderLineNodes(
  tree: VariationTree,
  firstNodeId: string,
  parentFen: string,
  activeNodeId: string,
  onSelect: (id: string) => void,
  analyzedByNodeId: Map<string, AnalyzedMove>,
  depth = 0
): React.ReactNode[] {
  const els: React.ReactNode[] = [];
  let curId: string | undefined = firstNodeId;
  let fenBefore = parentFen;
  let forceNum = true;
  let guard = 0;

  while (curId && guard++ < 500) {
    const node: MoveNode | undefined = tree.nodes[curId];
    if (!node) break;
    const prefix = getMovePrefix(fenBefore, forceNum);
    const siblings: string[] =
      node.parentId === 'root' ? tree.rootChildren : tree.nodes[node.parentId]?.children ?? [];

    els.push(
      <span key={node.id} className="inline-flex flex-wrap items-baseline gap-0.5 mr-1">
        <MoveChip
          node={node}
          prefix={prefix}
          active={activeNodeId === node.id}
          analyzed={analyzedByNodeId.get(node.id)}
          onSelect={onSelect}
        />
        {node.comment && (
          <span className="text-[11px] italic text-metin-soluk break-words mr-0.5">
            {node.comment}
          </span>
        )}
      </span>
    );

    if (siblings[0] === node.id && siblings.length > 1) {
      for (const altId of siblings.slice(1)) {
        if (isShortInlineVariation(tree, altId)) {
          els.push(
            <span
              key={`var-${altId}`}
              className="inline-flex flex-wrap items-baseline gap-0.5 mx-0.5 px-1 rounded bg-zemin/60 border border-cizgi/50 text-[11px]"
            >
              <span className="text-metin-soluk">(</span>
              {renderLineNodes(tree, altId, fenBefore, activeNodeId, onSelect, analyzedByNodeId, depth + 1)}
              <span className="text-metin-soluk">)</span>
            </span>
          );
        } else {
          els.push(
            <div
              key={`var-${altId}`}
              className="w-full border-l-2 border-ana/40 pl-2 my-1 text-[11px] flex flex-wrap items-baseline gap-y-0.5 bg-zemin/40 rounded-r py-0.5"
            >
              <span className="text-metin-soluk mr-0.5">(</span>
              {renderLineNodes(tree, altId, fenBefore, activeNodeId, onSelect, analyzedByNodeId, depth + 1)}
              <span className="text-metin-soluk">)</span>
            </div>
          );
        }
      }
      forceNum = true;
    } else {
      forceNum = Boolean(node.comment);
    }

    fenBefore = node.fenAfter;
    curId = node.children[0];
  }

  return els;
}

export function VariationMoveTree({
  tree,
  activeNodeId,
  headers,
  unifiedPgn,
  analysis,
  hideNavControls = false,
  maxHeightClass = 'h-52',
  commentFocusSignal = 0,
  onSelectNode,
  onToggleNag,
  onSetComment,
  onPromoteVariation,
  onPromoteOneLevel,
  onDeleteVariation,
  onTruncateFromNode,
  onReorderVariation,
}: VariationMoveTreeProps) {
  const { t, lang } = useI18n();
  const en = lang === 'en';
  const [commentOpen, setCommentOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [copied, setCopied] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const draftByNodeRef = useRef<Map<string, string>>(new Map());
  const prevCommentSignalRef = useRef(commentFocusSignal);

  useEffect(() => {
    if (commentFocusSignal > prevCommentSignalRef.current) {
      setCommentOpen(true);
    }
    prevCommentSignalRef.current = commentFocusSignal;
  }, [commentFocusSignal]);

  const activeNode = activeNodeId === 'root' ? null : tree.nodes[activeNodeId] ?? null;
  const onMainline = isNodeOnMainline(tree, activeNodeId);
  const mainline = getMainlineNodes(tree);

  const siblings: string[] = activeNode
    ? activeNode.parentId === 'root'
      ? tree.rootChildren
      : tree.nodes[activeNode.parentId]?.children ?? []
    : [];
  const siblingIndex = activeNode ? siblings.indexOf(activeNode.id) : -1;
  const canMoveUp = siblingIndex > 0;
  const canMoveDown = siblingIndex >= 0 && siblingIndex < siblings.length - 1;

  // Restore unsaved draft if user navigated away and returned to the same node.
  useEffect(() => {
    const saved = draftByNodeRef.current.get(activeNodeId);
    if (saved !== undefined) {
      setCommentDraft(saved);
    } else {
      setCommentDraft(activeNodeId === 'root' ? tree.rootComment || '' : activeNode?.comment || '');
    }
  }, [activeNodeId, activeNode?.comment, tree.rootComment]);

  // Auto-scroll active move into view inside the tree container.
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container || activeNodeId === 'root') return;
    const el = container.querySelector<HTMLElement>(`[data-node-id="${activeNodeId}"]`);
    if (el) {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [activeNodeId]);

  const prevNodeId = activeNode ? activeNode.parentId : 'root';
  const nextNodeId =
    activeNodeId === 'root' ? tree.rootChildren[0] : activeNode?.children[0];
  const lastFromActive = (() => {
    let cur = activeNodeId;
    let guard = 0;
    while (guard++ < 1000) {
      const next = cur === 'root' ? tree.rootChildren[0] : tree.nodes[cur]?.children[0];
      if (!next) return cur;
      cur = next;
    }
    return cur;
  })();

  const annotatedPgn = unifiedPgn || serializeTreeToPgn(tree, headers);

  const handleCopy = async () => {
    if (await copyToClipboard(annotatedPgn)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([annotatedPgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudchess-study-${Date.now()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveComment = () => {
    draftByNodeRef.current.delete(activeNodeId);
    onSetComment(activeNodeId, commentDraft);
    setCommentOpen(false);
  };

  const handleDraftChange = (val: string) => {
    setCommentDraft(val);
    draftByNodeRef.current.set(activeNodeId, val);
  };

  const analyzedByNodeId = (() => {
    const map = new Map<string, AnalyzedMove>();
    if (!analysis) return map;
    for (const mv of analysis.moves) {
      const node = mainline[mv.ply - 1];
      if (node) map.set(node.id, mv);
    }
    return map;
  })();

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl overflow-hidden flex flex-col">
      {!hideNavControls && (
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5 border-b border-cizgi bg-zemin/40">
          <button
            type="button"
            disabled={activeNodeId === 'root'}
            onClick={() => onSelectNode('root')}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors"
            aria-label={t('moves.first')}
            title={t('moves.first')}
          >
            <ChevronFirst className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={activeNodeId === 'root'}
            onClick={() => onSelectNode(prevNodeId)}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors"
            aria-label={t('moves.prev')}
            title={t('moves.prev')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!nextNodeId}
            onClick={() => nextNodeId && onSelectNode(nextNodeId)}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors"
            aria-label={t('moves.next')}
            title={t('moves.next')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!nextNodeId && mainline.length === 0}
            onClick={() => onSelectNode(lastFromActive)}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors"
            aria-label={t('moves.last')}
            title={t('moves.last')}
          >
            <ChevronLast className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Hamle ağacı alanı */}
      <div
        ref={scrollContainerRef}
        className={`${maxHeightClass} overflow-y-auto p-2.5 text-xs flex flex-wrap items-baseline content-start gap-y-1`}
      >
        {tree.rootComment && (
          <div className="w-full text-[11px] italic text-metin-soluk mb-1 pb-1 border-b border-cizgi/60">
            {tree.rootComment}
          </div>
        )}
        {tree.rootChildren.length === 0 ? (
          <p className="w-full text-center text-metin-soluk py-6">{t('moves.empty')}</p>
        ) : (
          renderLineNodes(
            tree,
            tree.rootChildren[0],
            tree.initialFen,
            activeNodeId,
            onSelectNode,
            analyzedByNodeId
          )
        )}
      </div>

      {/* Aktif hamle not & NAG araç çubuğu */}
      <div className="px-2.5 py-2 border-t border-cizgi bg-zemin/40 space-y-2">
        {activeNode ? (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1">
              {[...MOVE_NAGS, ...EVAL_NAGS].map((nag) => {
                const selected = activeNode.nags?.includes(nag);
                return (
                  <button
                    key={nag}
                    type="button"
                    aria-pressed={Boolean(selected)}
                    onClick={() => onToggleNag(activeNode.id, nag)}
                    className={`px-1.5 py-0.5 rounded border text-[11px] font-mono font-bold transition-colors ${
                      selected
                        ? 'bg-ana text-ana-ustu border-ana'
                        : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {nag}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setCommentOpen((v) => !v)}
                className="ml-auto inline-flex items-center gap-1 px-2 py-0.5 rounded border border-cizgi bg-yuzey hover:border-ana/60 text-[11px] font-medium text-metin"
              >
                <MessageSquarePlus className="w-3 h-3 text-ana" />
                {en ? 'Note' : 'Not'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!onMainline && (
                <>
                  {onPromoteOneLevel && (
                    <button
                      type="button"
                      onClick={() => onPromoteOneLevel(activeNode.id)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-cizgi bg-yuzey text-metin text-[11px] font-medium hover:border-ana/50"
                      title={en ? 'Promote one level up' : 'Bir seviye yukarı çıkar'}
                    >
                      <ArrowUp className="w-3 h-3 text-ana" />
                      {en ? 'Promote 1' : '1 Üste'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onPromoteVariation(activeNode.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-ana/40 bg-ana/10 text-ana text-[11px] font-semibold hover:bg-ana/20"
                  >
                    <ArrowUpCircle className="w-3 h-3" />
                    {en ? 'Main line' : 'Ana hat yap'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteVariation(activeNode.id)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-tehlike/40 bg-tehlike/10 text-tehlike text-[11px] font-semibold hover:bg-tehlike/20"
                  >
                    <Trash2 className="w-3 h-3" />
                    {en ? 'Delete branch' : 'Varyantı sil'}
                  </button>
                </>
              )}
              {onMainline && onTruncateFromNode && activeNode.children.length > 0 && (
                <button
                  type="button"
                  onClick={() => onTruncateFromNode(activeNode.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-tehlike/35 bg-yuzey text-tehlike text-[11px] font-medium hover:bg-tehlike/10"
                >
                  <Scissors className="w-3 h-3" />
                  {en ? 'Delete after here' : 'Buradan sonrasını sil'}
                </button>
              )}
              {onReorderVariation && siblings.length > 1 && (
                <div className="inline-flex items-center gap-1 ml-auto">
                  <button
                    type="button"
                    disabled={!canMoveUp}
                    onClick={() => onReorderVariation(activeNode.id, -1)}
                    className="p-1 rounded border border-cizgi bg-yuzey text-metin-soluk hover:text-metin disabled:opacity-35"
                    title={en ? 'Move variation up' : 'Varyantı yukarı taşı'}
                    aria-label={en ? 'Move variation up' : 'Varyantı yukarı taşı'}
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={!canMoveDown}
                    onClick={() => onReorderVariation(activeNode.id, 1)}
                    className="p-1 rounded border border-cizgi bg-yuzey text-metin-soluk hover:text-metin disabled:opacity-35"
                    title={en ? 'Move variation down' : 'Varyantı aşağı taşı'}
                    aria-label={en ? 'Move variation down' : 'Varyantı aşağı taşı'}
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-metin-soluk">
              {en ? 'Starting position' : 'Başlangıç konumu'}
            </span>
            <button
              type="button"
              onClick={() => setCommentOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-cizgi bg-yuzey hover:border-ana/60 text-[11px] font-medium text-metin"
            >
              <MessageSquarePlus className="w-3 h-3 text-ana" />
              {en ? 'Position note' : 'Konum notu'}
            </button>
          </div>
        )}

        {(commentOpen || (activeNodeId === 'root' && tree.rootComment)) && (
          <div className="flex items-end gap-1.5">
            <textarea
              rows={2}
              value={commentDraft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  handleSaveComment();
                }
              }}
              placeholder={en ? 'Write a move annotation... (Ctrl+Enter to save)' : 'Hamle notu yaz... (Kaydetmek için Ctrl+Enter)'}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-[11px] text-metin focus:outline-none focus:border-ana resize-y"
            />
            <button
              type="button"
              onClick={handleSaveComment}
              className="px-2.5 py-1.5 rounded-lg bg-ana text-ana-ustu text-[11px] font-semibold shrink-0"
            >
              {en ? 'Save' : 'Kaydet'}
            </button>
          </div>
        )}

        {tree.rootChildren.length > 0 && (
          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-cizgi/50">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            >
              {copied ? <Check className="w-3 h-3 text-ana" /> : <Copy className="w-3 h-3" />}{' '}
              {en ? 'Copy PGN' : 'PGN Kopyala'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            >
              <Download className="w-3 h-3 text-ana" /> {en ? 'Download PGN' : 'PGN İndir'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
