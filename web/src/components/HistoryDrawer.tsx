import { History, X, BarChart3 } from 'lucide-react';
import type { SavedGame } from '../storage/history';

interface Props {
  open: boolean;
  games: SavedGame[];
  onClose: () => void;
  onInspectGame: (game: SavedGame) => void;
}

export function HistoryDrawer({ open, games, onClose, onInspectGame }: Props) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex justify-end">
      <div className="w-full max-w-md bg-zinc-950 border-l border-zinc-800 h-full flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <div className="flex items-center gap-2 font-semibold text-zinc-100">
            <History className="w-4 h-4 text-amber-400" />
            Oyun Gecmisi ({games.length})
          </div>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {games.length === 0 ? (
            <p className="text-center text-sm text-zinc-500 py-10">Henuz tamamlanmis oyun yok.</p>
          ) : (
            games.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">{new Date(g.date).toLocaleString('tr-TR')}</span>
                  <span className="font-bold px-2 py-0.5 rounded bg-zinc-800 text-zinc-100">
                    {g.result}
                  </span>
                </div>
                <div className="text-sm font-medium text-emerald-300 truncate">
                  {g.opening || 'Bilinmeyen Acilis'}
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-zinc-400">
                    {g.whiteAccuracy !== undefined
                      ? `Accuracy: B %${g.whiteAccuracy} / S %${g.blackAccuracy}`
                      : 'Henuz analiz edilmedi'}
                  </span>
                  <button
                    onClick={() => {
                      onInspectGame(g);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30"
                  >
                    <BarChart3 className="w-3.5 h-3.5" /> Analiz Et
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
