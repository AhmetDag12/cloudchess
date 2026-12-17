import { uiText, isEnglish } from '../i18n/language.ts';
import { useEffect, useMemo, useState } from 'react';
import { Download, History, Swords, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { SavedGame } from '../storage/history';
import { getAllStoredGames, inferGameSource, type StoredGameRecord } from '../storage/idb';
import { StudioMenuIcon } from './MenuIcons';

interface Props {
  open: boolean;
  games: SavedGame[];
  onClose: () => void;
  onInspectGame: (game: SavedGame) => void;
  onDeleteGame: (id: string) => void;
  onClearAll: () => void;
  onStartPlay?: () => void;
  onOpenImport?: () => void;
}

const SOURCE_BADGE: Record<string, string> = {
  cloudchess: 'CloudChess',
  bot: 'Maia',
  lichess: 'Lichess',
  chesscom: 'Chess.com',
  pgn: 'PGN',
};

export function HistoryDrawer({
  open,
  games,
  onClose,
  onInspectGame,
  onDeleteGame,
  onClearAll,
  onStartPlay,
  onOpenImport,
}: Props) {
  const { lang, t } = useI18n();
  const [idbGames, setIdbGames] = useState<StoredGameRecord[]>([]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    getAllStoredGames(200).then((rows) => {
      if (active) setIdbGames(rows);
    });
    return () => {
      active = false;
    };
  }, [open, games]);

  const mergedList = useMemo(() => {
    const mergedMap = new Map<string, StoredGameRecord>();
    for (const row of idbGames) {
      mergedMap.set(row.id, row);
    }
    for (const g of games) {
      const existing = mergedMap.get(g.id);
      if (!existing) {
        mergedMap.set(g.id, { ...g, source: inferGameSource(g) });
      } else {
        mergedMap.set(g.id, {
          ...existing,
          ...g,
          whiteAccuracy: g.whiteAccuracy ?? existing.whiteAccuracy,
          blackAccuracy: g.blackAccuracy ?? existing.blackAccuracy,
        });
      }
    }
    return Array.from(mergedMap.values()).sort(
      (a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)
    );
  }, [idbGames, games]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('history.title')}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-zemin border-l border-cizgi h-full flex flex-col"
      >
        <div className="flex items-center justify-between p-4 border-b border-cizgi bg-yuzey">
          <div className="flex items-center gap-2 font-semibold text-metin">
            <History className="w-4 h-4 text-ana" />
            {t('history.title')} ({mergedList.length})
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenImport && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImport();
                }}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-ana/15 hover:bg-ana/25 text-ana border border-ana/40 font-semibold"
              >
                <Download className="w-3 h-3" />
                {lang === 'en' ? 'Import' : 'İçe Aktar'}
              </button>
            )}
            {mergedList.length > 0 && (
              <button
                onClick={() => {
                  setIdbGames([]);
                  onClearAll();
                }}
                className="text-[11px] px-2 py-1 rounded-lg bg-tehlike/15 hover:bg-tehlike/25 text-tehlike border border-tehlike/40"
              >
                {t('history.clearAll')}
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {mergedList.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-4">
              <div className="mx-auto w-14 h-14 rounded-2xl bg-yuzey border border-cizgi flex items-center justify-center text-3xl text-ana shadow-sm">
                ♛
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-metin">{t('history.empty')}</p>
                <p className="text-xs text-metin-soluk">{t('history.emptySub')}</p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {onStartPlay && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onStartPlay();
                    }}
                    className="btn-tok btn-tok-ana inline-flex items-center gap-2 text-xs"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {t('history.playNow')}
                  </button>
                )}
                {onOpenImport && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenImport();
                    }}
                    className="btn-tok btn-ikincil inline-flex items-center gap-2 text-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {lang === 'en' ? 'Import Lichess / Chess.com' : 'Lichess / Chess.com Aktar'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            mergedList.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl bg-yuzey border border-cizgi space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi font-mono text-[10px] text-metin-soluk shrink-0">
                      {SOURCE_BADGE[g.source] || g.source}
                    </span>
                    <span className="font-semibold text-metin truncate">
                      {g.whiteName || uiText("Beyaz", "White")} <span className="text-metin-soluk font-normal">vs</span>{' '}
                      {g.blackName || uiText("Siyah", "Black")}
                    </span>
                  </div>
                  <span className="font-bold font-mono px-2 py-0.5 rounded bg-yuzey-2 text-ana shrink-0">
                    {g.result}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-metin-soluk">
                  <span>{new Date(g.date).toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')}</span>
                  {g.roomCode && <span className="font-mono text-metin-soluk">{g.roomCode}</span>}
                </div>
                <div className="text-xs font-medium text-ana truncate">
                  {g.opening || (lang === 'en' ? 'No opening recorded' : 'Açılış kaydı yok')}
                </div>
                <div className="flex items-center justify-between pt-1 gap-2">
                  <span className="text-[11px] text-metin-soluk font-mono">
                    {g.whiteAccuracy !== undefined
                      ? (isEnglish() ? `W ${g.whiteAccuracy}% / B ${g.blackAccuracy}%` : `B %${g.whiteAccuracy} / S %${g.blackAccuracy}`)
                      : t('history.notAnalyzed')}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setIdbGames((prev) => prev.filter((item) => item.id !== g.id));
                        onDeleteGame(g.id);
                      }}
                      className="p-1.5 rounded-lg text-metin-soluk hover:text-tehlike hover:bg-tehlike/15"
                      title={uiText("Maçı sil", "Delete game")}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        onInspectGame(g);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-safran/20 text-ana hover:bg-safran/30 font-medium"
                    >
                      <StudioMenuIcon name="analysis" className="w-3.5 h-3.5 shrink-0" /> {t('history.analyze')}
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
