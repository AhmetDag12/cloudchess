import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Download,
  Folder,
  GitBranch,
  PauseCircle,
  Play,
  PlayCircle,
  Swords,
  Trash2,
} from 'lucide-react';
import type { Key } from '@lichess-org/chessground/types';
import type { RepertoireEntry } from '../../storage/idb';
import {
  buildRepertoireVisualTree,
  type RepertoireVisualNode,
} from '../../utils/repertoireStats';

interface RepertoireTreeBrowserProps {
  en: boolean;
  entries: RepertoireEntry[];
  color: 'w' | 'b';
  selectedEntryId?: string | null;
  onSelectEntry: (entry: RepertoireEntry) => void;
  onPreviewFen?: (fen: string, lastMove?: [Key, Key]) => void;
  onOpenLineInExplorer: (lineSans: string[]) => void;
  onStudyBranch: (rootNormFen: string) => void;
  onExportBranch: (rootNormFen: string, label: string) => void;
  onToggleSuspend: (entry: RepertoireEntry) => void;
  onSetFolder: (entry: RepertoireEntry, folder: string) => void;
  onDeleteBranch: (entryIds: string[]) => void;
  onPlayFromFen?: (fen: string) => void;
}

function collectSubtreeEntryIds(node: RepertoireVisualNode): string[] {
  const ids: string[] = [];
  if (node.entry) ids.push(node.entry.id);
  for (const child of node.children) {
    ids.push(...collectSubtreeEntryIds(child));
  }
  return Array.from(new Set(ids));
}

function maturityBadgeClass(maturity?: RepertoireVisualNode['maturity'], isDue?: boolean): string {
  if (maturity === 'suspended') return 'bg-yuzey-2 border-cizgi text-metin-soluk line-through opacity-70';
  if (isDue) return 'bg-safran/20 border-safran/60 text-safran font-bold';
  if (maturity === 'mature') return 'bg-ana/15 border-ana/50 text-ana font-semibold';
  if (maturity === 'learning') return 'bg-yuzey-2 border-ana/30 text-metin font-semibold';
  return 'bg-zemin border-cizgi text-metin-soluk';
}

export function RepertoireTreeBrowser({
  en,
  entries,
  color,
  selectedEntryId,
  onSelectEntry,
  onPreviewFen,
  onOpenLineInExplorer,
  onStudyBranch,
  onExportBranch,
  onToggleSuspend,
  onSetFolder,
  onDeleteBranch,
  onPlayFromFen,
}: RepertoireTreeBrowserProps) {
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [folderDraft, setFolderDraft] = useState('');
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);

  const { roots, orphans } = useMemo(
    () => buildRepertoireVisualTree(entries, color),
    [entries, color]
  );

  const toggleCollapse = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderNode = (node: RepertoireVisualNode, depth: number) => {
    const hasKids = node.children.length > 0;
    const isCollapsed = collapsed.has(node.id);
    const isSelected =
      selectedNodeId === node.id || (Boolean(node.entry) && node.entry?.id === selectedEntryId);
    const isHard = Boolean(node.entry && ((node.entry.lapses || 0) >= 2 || (node.entry.memory?.difficulty ?? 5) >= 7));

    return (
      <div key={node.id} className={depth > 0 ? 'pl-3 border-l border-cizgi/60 ml-1.5' : ''}>
        <div
          className={`flex items-center gap-1.5 py-1 px-1.5 rounded-lg text-xs transition-colors ${
            isSelected ? 'bg-yuzey-2 ring-1 ring-ana/40' : 'hover:bg-yuzey-2/60'
          }`}
        >
          {hasKids ? (
            <button
              type="button"
              onClick={() => toggleCollapse(node.id)}
              className="p-0.5 text-metin-soluk hover:text-metin shrink-0"
              aria-label={isCollapsed ? 'Expand' : 'Collapse'}
            >
              {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}

          <button
            type="button"
            onClick={() => {
              setSelectedNodeId(node.id);
              if (node.entry) {
                onSelectEntry(node.entry);
              } else if (onPreviewFen) {
                const lm: [Key, Key] | undefined =
                  node.uci.length >= 4
                    ? [node.uci.slice(0, 2) as Key, node.uci.slice(2, 4) as Key]
                    : undefined;
                onPreviewFen(node.fenAfter, lm);
              }
            }}
            className="flex-1 min-w-0 flex items-center gap-1.5 text-left"
          >
            <span className="font-mono text-[10px] text-metin-soluk shrink-0">{node.movePrefix}</span>
            {node.isUserMove ? (
              <span
                className={`px-1.5 py-0.5 rounded border font-mono text-[11px] shrink-0 ${maturityBadgeClass(
                  node.maturity,
                  node.isDue
                )}`}
              >
                {node.san}
              </span>
            ) : (
              <span className="font-mono text-[11px] text-metin-soluk shrink-0">{node.san}</span>
            )}

            {isHard && (
              <span
                className="px-1 py-0.5 rounded bg-tehlike/15 border border-tehlike/40 text-[9px] font-bold text-tehlike shrink-0"
                title={en ? 'High lapses / hard card' : 'Sık unutulan zor kart'}
              >
                {en ? 'Hard' : 'Zor'}
              </span>
            )}

            {node.entry?.folder && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-[10px] text-metin-soluk truncate max-w-[90px]">
                <Folder className="w-2.5 h-2.5 text-safran shrink-0" />
                {node.entry.folder}
              </span>
            )}

            {node.transpositionCount >= 2 && (
              <span
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-ana/10 border border-ana/35 text-[10px] text-ana font-medium shrink-0"
                title={
                  en
                    ? `Transposition reached via ${node.transpositionCount} paths`
                    : `${node.transpositionCount} farklı hattan ulaşılıyor`
                }
              >
                <GitBranch className="w-2.5 h-2.5" />
                {node.transpositionCount}
              </span>
            )}

            {node.entry?.note && (
              <span className="text-[10px] text-metin-soluk truncate">{node.entry.note}</span>
            )}
          </button>

          <span className="font-mono text-[10px] text-metin-soluk shrink-0 tabular">
            {node.subtreeCards}
            {node.dueCards > 0 && <span className="text-safran ml-1">·{node.dueCards}</span>}
          </span>
        </div>

        {isSelected && (
          <div className="ml-5 my-1 p-2 rounded-lg bg-zemin border border-cizgi flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => onStudyBranch(node.isUserMove ? node.normFenBefore : node.normFenAfter)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-ana text-ana-ustu font-semibold hover:opacity-95"
            >
              <Play className="w-3 h-3" /> {en ? 'Drill branch' : 'Bu dalı çalış'}
            </button>
            <button
              type="button"
              onClick={() => onOpenLineInExplorer(node.lineSans)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
            >
              <Compass className="w-3 h-3 text-ana" /> {en ? 'Open in explorer' : 'Gezginde aç'}
            </button>
            {onPlayFromFen && (
              <button
                type="button"
                onClick={() => onPlayFromFen(node.fenAfter)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
              >
                <Swords className="w-3 h-3 text-safran" /> {en ? 'Play vs Maia' : 'Maia ile oyna'}
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onExportBranch(node.isUserMove ? node.normFenBefore : node.normFenAfter, node.san)
              }
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin"
            >
              <Download className="w-3 h-3" /> PGN
            </button>
            {node.entry && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleSuspend(node.entry!)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-yuzey-2 border border-cizgi hover:border-safran/60 text-metin-soluk hover:text-metin"
                >
                  {node.entry.suspended ? (
                    <>
                      <PlayCircle className="w-3 h-3 text-ana" /> {en ? 'Resume' : 'Aktifleştir'}
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3 h-3 text-safran" /> {en ? 'Suspend' : 'Askıya al'}
                    </>
                  )}
                </button>
                {editingFolderId === node.entry.id ? (
                  <form
                    className="inline-flex items-center gap-1"
                    onSubmit={(e) => {
                      e.preventDefault();
                      onSetFolder(node.entry!, folderDraft.trim());
                      setEditingFolderId(null);
                    }}
                  >
                    <input
                      type="text"
                      value={folderDraft}
                      onChange={(e) => setFolderDraft(e.target.value)}
                      placeholder={en ? 'Folder name…' : 'Klasör adı…'}
                      className="px-1.5 py-0.5 rounded bg-yuzey border border-cizgi text-[11px] w-28"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="px-1.5 py-0.5 rounded bg-ana text-ana-ustu text-[10px] font-semibold"
                    >
                      OK
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setFolderDraft(node.entry?.folder || '');
                      setEditingFolderId(node.entry!.id);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-yuzey-2 border border-cizgi text-metin-soluk hover:text-metin"
                  >
                    <Folder className="w-3 h-3" /> {en ? 'Folder' : 'Klasör'}
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => {
                const ids = collectSubtreeEntryIds(node);
                if (ids.length > 0) onDeleteBranch(ids);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-tehlike/10 border border-tehlike/35 text-tehlike font-medium ml-auto"
              title={en ? 'Prune this branch' : 'Bu dalı buda'}
            >
              <Trash2 className="w-3 h-3" /> {en ? 'Prune' : 'Buda'}
            </button>
          </div>
        )}

        {hasKids && !isCollapsed && (
          <div>{node.children.map((child) => renderNode(child, depth + 1))}</div>
        )}
      </div>
    );
  };

  if (roots.length === 0 && orphans.length === 0) {
    return (
      <p className="text-xs text-metin-soluk py-3 text-center">
        {en ? 'No moves saved for this color yet.' : 'Bu renk için henüz hamle kaydedilmedi.'}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-[10px] text-metin-soluk px-1">
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-ana" /> {en ? 'Mature' : 'Olgun'}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-safran" /> {en ? 'Due' : 'Vadesi gelen'}
        </span>
        <span className="inline-flex items-center gap-1">
          <GitBranch className="w-3 h-3 text-ana" /> {en ? 'Transposition' : 'Transpozisyon'}
        </span>
      </div>

      <div className="max-h-96 overflow-y-auto pr-1 space-y-1">
        {roots.map((r) => renderNode(r, 0))}
      </div>

      {orphans.length > 0 && (
        <div className="pt-2 border-t border-cizgi space-y-1">
          <div className="text-[11px] font-semibold text-metin-soluk">
            {en
              ? `Standalone / setup positions (${orphans.length})`
              : `Bağımsız / özel konumlar (${orphans.length})`}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {orphans.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => onSelectEntry(o)}
                className={`px-2 py-1 rounded-lg border font-mono text-[11px] ${
                  selectedEntryId === o.id
                    ? 'bg-ana/15 border-ana text-ana font-bold'
                    : 'bg-zemin border-cizgi text-metin hover:border-ana/50'
                }`}
              >
                {o.san}
                {o.openingName ? ` · ${o.openingName.slice(0, 18)}` : ''}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
