import { useEffect, useState } from 'react';
import {
  ArrowUpCircle,
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MessageSquarePlus,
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

interface VariationMoveTreeProps {
  tree: VariationTree;
  activeNodeId: string;
  headers?: Record<string, string>;
  hideNavControls?: boolean;
  onSelectNode: (nodeId: string) => void;
  onToggleNag: (nodeId: string, nag: NagSymbol) => void;
  onSetComment: (nodeId: string, comment: string) => void;
  onPromoteVariation: (nodeId: string) => void;
  onDeleteVariation: (nodeId: string) => void;
}

function getMovePrefix(fenBefore: string, forceNumber: boolean): string {
  const parts = fenBefore.split(' ');
  const turn = parts[1] === 'b' ? 'b' : 'w';
  const num = Math.max(1, Number.parseInt(parts[5] || '1', 10) || 1);
  if (turn === 'w') return `${num}.`;
  return forceNumber ? `${num}...` : '';
}

function MoveChip({
  node,
  prefix,
  active,
  onSelect,
}: {
  node: MoveNode;
  prefix: string;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <button
      type="button"
      data-node-id={node.id}
      onClick={() => onSelect(node.id)}
      className={`inline-flex items-baseline gap-0.5 px-1.5 py-0.5 rounded font-mono text-[12px] transition-colors touch-manipulation ${
        active
          ? 'bg-safran/30 text-metin font-bold ring-1 ring-safran/60'
          : 'hover:bg-yuzey-2 text-metin'
      }`}
    >
      {prefix && <span className="text-metin-soluk text-[10px] mr-0.5 font-normal">{prefix}</span>}
      <span>{node.san}</span>
      {node.nags && node.nags.length > 0 && (
        <span className="text-[11px] font-bold text-ana ml-0.5">{node.nags.join('')}</span>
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
        els.push(
          <div
            key={`var-${altId}`}
            className="w-full border-l-2 border-ana/40 pl-2 my-1 text-[11px] flex flex-wrap items-baseline gap-y-0.5 bg-zemin/40 rounded-r py-0.5"
          >
            <span className="text-metin-soluk mr-0.5">(</span>
            {renderLineNodes(tree, altId, fenBefore, activeNodeId, onSelect, depth + 1)}
            <span className="text-metin-soluk">)</span>
          </div>
        );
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
  hideNavControls = false,
  onSelectNode,
  onToggleNag,
  onSetComment,
  onPromoteVariation,
  onDeleteVariation,
}: VariationMoveTreeProps) {
  const { t, lang } = useI18n();
  const en = lang === 'en';
  const [commentOpen, setCommentOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [copied, setCopied] = useState(false);

  const activeNode = activeNodeId === 'root' ? null : tree.nodes[activeNodeId] ?? null;
  const onMainline = isNodeOnMainline(tree, activeNodeId);
  const mainline = getMainlineNodes(tree);

  useEffect(() => {
    setCommentDraft(activeNodeId === 'root' ? tree.rootComment || '' : activeNode?.comment || '');
  }, [activeNodeId, activeNode?.comment, tree.rootComment]);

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

  const annotatedPgn = serializeTreeToPgn(tree, headers);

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
    onSetComment(activeNodeId, commentDraft);
    setCommentOpen(false);
  };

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
      <div className="h-52 overflow-y-auto p-2.5 text-xs flex flex-wrap items-baseline content-start gap-y-1">
        {tree.rootComment && (
          <div className="w-full text-[11px] italic text-metin-soluk mb-1 pb-1 border-b border-cizgi/60">
            {tree.rootComment}
          </div>
        )}
        {tree.rootChildren.length === 0 ? (
          <p className="w-full text-center text-metin-soluk py-8">{t('moves.empty')}</p>
        ) : (
          renderLineNodes(tree, tree.rootChildren[0], tree.initialFen, activeNodeId, onSelectNode)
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

            {!onMainline && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onPromoteVariation(activeNode.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-ana/40 bg-ana/10 text-ana text-[11px] font-semibold hover:bg-ana/20"
                >
                  <ArrowUpCircle className="w-3 h-3" />
                  {en ? 'Promote to main line' : 'Ana hat yap'}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteVariation(activeNode.id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-tehlike/40 bg-tehlike/10 text-tehlike text-[11px] font-semibold hover:bg-tehlike/20"
                >
                  <Trash2 className="w-3 h-3" />
                  {en ? 'Delete branch' : 'Varyantı sil'}
                </button>
              </div>
            )}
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
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={commentDraft}
              onChange={(e) => setCommentDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveComment();
              }}
              placeholder={en ? 'Write a move annotation...' : 'Hamle notu yaz...'}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-[11px] text-metin focus:outline-none focus:border-ana"
            />
            <button
              type="button"
              onClick={handleSaveComment}
              className="px-2.5 py-1.5 rounded-lg bg-ana text-ana-ustu text-[11px] font-semibold"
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
              {en ? 'Copy Annotated PGN' : 'Açıklamalı PGN Kopyala'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            >
              <Download className="w-3 h-3" /> {t('moves.download')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
