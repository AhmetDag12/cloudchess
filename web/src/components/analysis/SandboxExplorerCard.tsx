import { BookOpen, Play } from 'lucide-react';
import type { PromotionPiece } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import type { ExplorerMoveItem } from '../../utils/openingExplorer';

interface SandboxExplorerCardProps {
  en: boolean;
  tablebaseText: string | null;
  explorerMoves: ExplorerMoveItem[];
  onPlayMove: (from: string, to: string, promo?: PromotionPiece) => void;
}

export function SandboxExplorerCard({
  en,
  tablebaseText,
  explorerMoves,
  onPlayMove,
}: SandboxExplorerCardProps) {
  const isOfflineEco = explorerMoves.every((m) => m.source === 'offline_eco');

  return (
    <>
      {tablebaseText && (
        <div className="p-3 rounded-xl bg-yuzey border border-ana/40 text-xs text-ana font-medium">
          {tablebaseText}
        </div>
      )}

      {explorerMoves.length > 0 && (
        <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-metin-soluk">
            <span className="flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-ana" />
              {isOfflineEco
                ? en
                  ? 'Opening book (ECO)'
                  : 'Açılış Kitabı (ECO)'
                : en
                  ? 'Lichess masters explorer'
                  : 'Lichess Usta Açılış Kaşifi'}
            </span>
            {isOfflineEco && (
              <span className="text-[10px] font-mono text-metin-soluk">
                {en ? 'Offline ECO' : 'Yerleşik ECO'}
              </span>
            )}
          </div>
          <div className="space-y-1">
            {explorerMoves.map((em) => {
              const total = em.white + em.draws + em.black;
              const wPct = total ? Math.round((em.white / total) * 100) : 0;
              const dPct = total ? Math.round((em.draws / total) * 100) : 0;
              const bPct = Math.max(0, 100 - wPct - dPct);
              return (
                <button
                  key={em.uci}
                  onClick={() =>
                    onPlayMove(
                      em.uci.slice(0, 2),
                      em.uci.slice(2, 4),
                      em.uci.length > 4 ? (em.uci[4] as PromotionPiece) : undefined
                    )
                  }
                  className={`w-full grid ${
                    em.source === 'offline_eco'
                      ? 'grid-cols-[54px_1fr]'
                      : 'grid-cols-[54px_54px_1fr]'
                  } items-center gap-2 px-2 py-1 rounded-lg hover:bg-yuzey-2 text-left text-[11px] transition-colors`}
                  title={em.openingName}
                >
                  <span className="font-mono font-bold text-metin flex items-center gap-1">
                    <Play className="w-2.5 h-2.5 text-ana shrink-0" /> {em.san}
                  </span>
                  {em.source === 'offline_eco' ? (
                    <span className="text-metin-soluk text-[10px] truncate">
                      {em.openingName || (en ? 'ECO continuation' : 'ECO devam hamlesi')}
                    </span>
                  ) : (
                    <>
                      <span className="font-mono text-metin-soluk text-[10px]">
                        {total.toLocaleString(uiText('tr-TR', 'en-US'))}
                      </span>
                      <div className="h-3 rounded overflow-hidden flex border border-cizgi text-[9px] font-mono font-bold">
                        <div
                          style={{ width: `${wPct}%` }}
                          className="bg-[#eef3ec] text-[#16201a] flex items-center justify-center"
                        >
                          {wPct >= 18 ? `${wPct}%` : ''}
                        </div>
                        <div
                          style={{ width: `${dPct}%` }}
                          className="bg-[#68776e] text-white flex items-center justify-center"
                        >
                          {dPct >= 18 ? `${dPct}%` : ''}
                        </div>
                        <div
                          style={{ width: `${bPct}%` }}
                          className="bg-[#1e2822] text-[#eef3ec] flex items-center justify-center"
                        >
                          {bPct >= 18 ? `${bPct}%` : ''}
                        </div>
                      </div>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
