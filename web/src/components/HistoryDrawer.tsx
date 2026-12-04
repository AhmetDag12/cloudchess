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
    <div onClick={onClose} className="fixed inset-0 z-50 bg-black/75 flex justify-end">
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#0b0e11] border-l border-slate-800 h-full flex flex-col"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-[#12171e]">
          <div className="flex items-center gap-2 font-semibold text-slate-100">
            <History className="w-4 h-4 text-[#e5a93c]" />
            Oyun Geçmişi ({games.length})
          </div>
          <div className="flex items-center gap-2">
            {games.length > 0 && (
              <button
                onClick={onClearAll}
                className="text-[11px] px-2 py-1 rounded-lg bg-rose-950/50 hover:bg-rose-900/50 text-rose-300 border border-rose-900/60"
              >
                Tümünü Sil
              </button>
            )}
            <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {games.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-10">Henüz tamamlanmış oyun yok.</p>
          ) : (
            games.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl bg-[#12171e] border border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-100 truncate">
                    {g.whiteName || 'Beyaz'} <span className="text-slate-500 font-normal">vs</span>{' '}
                    {g.blackName || 'Siyah'}
                  </span>
                  <span className="font-bold font-mono px-2 py-0.5 rounded bg-[#1b222c] text-[#e5a93c] shrink-0">
                    {g.result}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>{new Date(g.date).toLocaleString('tr-TR')}</span>
                  {g.roomCode && <span className="font-mono text-slate-500">{g.roomCode}</span>}
                </div>
                <div className="text-xs font-medium text-emerald-300 truncate">
                  {g.opening || 'Açılış kaydı yok'}
                </div>
                <div className="flex items-center justify-between pt-1 gap-2">
                  <span className="text-[11px] text-slate-400 font-mono">
                    {g.whiteAccuracy !== undefined
                      ? `B %${g.whiteAccuracy} / S %${g.blackAccuracy}`
                      : 'Henüz analiz edilmedi'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onDeleteGame(g.id)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/40"
                      title="Maçı sil"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        onInspectGame(g);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-[#e5a93c]/20 text-[#e5a93c] hover:bg-[#e5a93c]/30 font-medium"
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
