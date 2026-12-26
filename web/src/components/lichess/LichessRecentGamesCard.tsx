import { History, RefreshCw } from 'lucide-react';
import { useI18n } from '../../i18n';
import type { LichessRecentGame } from '../../lichess/boardApi';
import { formatLichessStatus } from '../../lichess/replay';
import { StudioMenuIcon } from '../MenuIcons';

interface LichessRecentGamesCardProps {
  recentGames: LichessRecentGame[];
  accountId: string;
  loadingRecent: boolean;
  onRefresh: () => void;
  onOpenAnalysis: (game: LichessRecentGame) => void;
}

export function LichessRecentGamesCard({
  recentGames,
  accountId,
  loadingRecent,
  onRefresh,
  onOpenAnalysis,
}: LichessRecentGamesCardProps) {
  const { t, lang } = useI18n();

  return (
    <div className="lg:col-span-5 kart p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-metin inline-flex items-center gap-1.5">
          <History className="w-4 h-4 text-safran" />
          {t('lichess.recentGames')}
        </span>
        <button
          type="button"
          disabled={loadingRecent}
          onClick={onRefresh}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin disabled:opacity-50"
          title={t('lichess.refresh')}
          aria-label={t('lichess.refresh')}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingRecent ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {recentGames.length === 0 ? (
        <p className="text-xs text-metin-soluk py-6 text-center">{t('lichess.recentEmpty')}</p>
      ) : (
        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-0.5">
          {recentGames.map((g) => {
            const isWhite = g.players.white.user?.id?.toLowerCase() === accountId.toLowerCase();
            const opp = isWhite ? g.players.black : g.players.white;
            const oppName =
              opp.user?.name || (opp.aiLevel ? `Stockfish Lv.${opp.aiLevel}` : 'Opponent');
            const myWon = (isWhite && g.winner === 'white') || (!isWhite && g.winner === 'black');
            const lost = Boolean(g.winner) && !myWon;
            const statusInfo = formatLichessStatus(g.status, g.winner, lang);

            return (
              <div
                key={g.id}
                className="p-2.5 rounded-xl bg-zemin border border-cizgi flex items-center justify-between gap-2"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-metin truncate">
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 rounded-full border shrink-0 ${
                        isWhite ? 'bg-[#f1efe9] border-cizgi' : 'bg-[#262421] border-metin-soluk'
                      }`}
                    />
                    <span className="truncate">
                      vs {oppName} {opp.rating ? `(${opp.rating})` : ''}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-metin-soluk truncate">
                    {g.speed} • {g.opening?.name || statusInfo.headline}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                      myWon
                        ? 'bg-ana/15 text-ana'
                        : lost
                          ? 'bg-tehlike/15 text-tehlike'
                          : 'bg-yuzey-2 text-metin-soluk'
                    }`}
                  >
                    {myWon ? 'W' : lost ? 'L' : '½'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAnalysis(g)}
                    className="px-2 py-1 rounded-lg bg-yuzey-2 hover:border-ana/50 border border-cizgi text-[11px] font-semibold text-metin inline-flex items-center gap-1"
                  >
                    <StudioMenuIcon name="analysis" className="w-3.5 h-3.5 text-ana shrink-0" />
                    <span className="hidden sm:inline">{t('lichess.analyzeStockfish')}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
