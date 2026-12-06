import { BarChart3, History, Trash2, X } from 'lucide-react';
import type { SavedGame } from '../storage/history';

interface Props {
  open: boolean;
  games: SavedGame[];
  onClose: () => void;
  onInspectGame: (game: SavedGame) => void;
  onDeleteGame: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryDrawer({
  open,
  games,
  onClose,
  onInspectGame,
  onDeleteGame,
  onClearAll,
}: Props) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Oyun Geçmişi"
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
            Oyun Geçmişi ({games.length})
          </div>
          <div className="flex items-center gap-2">
            {games.length > 0 && (
              <button
                onClick={onClearAll}
                className="text-[11px] px-2 py-1 rounded-lg bg-tehlike/15 hover:bg-tehlike/25 text-tehlike border border-tehlike/40"
              >
                Tümünü Sil
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {games.length === 0 ? (
            <p className="text-center text-sm text-metin-soluk py-10">Henüz tamamlanmış oyun yok.</p>
          ) : (
            games.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl bg-yuzey border border-cizgi space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-metin truncate">
                    {g.whiteName || 'Beyaz'} <span className="text-metin-soluk font-normal">vs</span>{' '}
                    {g.blackName || 'Siyah'}
                  </span>
                  <span className="font-bold font-mono px-2 py-0.5 rounded bg-yuzey-2 text-ana shrink-0">
                    {g.result}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-metin-soluk">
                  <span>{new Date(g.date).toLocaleString('tr-TR')}</span>
                  {g.roomCode && <span className="font-mono text-metin-soluk">{g.roomCode}</span>}
                </div>
                <div className="text-xs font-medium text-ana truncate">
                  {g.opening || 'Açılış kaydı yok'}
                </div>
                <div className="flex items-center justify-between pt-1 gap-2">
                  <span className="text-[11px] text-metin-soluk font-mono">
                    {g.whiteAccuracy !== undefined
                      ? `B %${g.whiteAccuracy} / S %${g.blackAccuracy}`
                      : 'Henüz analiz edilmedi'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onDeleteGame(g.id)}
                      className="p-1.5 rounded-lg text-metin-soluk hover:text-tehlike hover:bg-tehlike/15"
                      title="Maçı sil"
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
                      <BarChart3 className="w-3.5 h-3.5" /> Analiz Et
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
