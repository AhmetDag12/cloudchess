import { BookOpen, Database, Play, Trophy } from 'lucide-react';
import type { PromotionPiece } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import type { ExplorerMoveItem } from '../../utils/openingExplorer';
import { localizeOpeningLabel } from '../../utils/openingStudy.ts';

export interface TablebaseMoveRow {
  uci: string;
  san: string;
  category: string;
  dtz?: number | null;
  dtm?: number | null;
}

export interface ExplorerTopGame {
  id: string;
  white?: string;
  whiteRating?: number;
  black?: string;
  blackRating?: number;
  year?: number;
  winner?: 'white' | 'black' | null;
}

export type SandboxExplorerTab = 'sample' | 'masters' | 'lichess' | 'my_games';

interface SandboxExplorerCardProps {
  en: boolean;
  isEndgame7?: boolean;
  tablebaseText: string | null;
  tablebaseMoves?: TablebaseMoveRow[];
  explorerTab?: SandboxExplorerTab;
  onChangeExplorerTab?: (tab: SandboxExplorerTab) => void;
  lichessRating?: number;
  lichessSpeed?: string;
  onChangeLichessFilter?: (rating: number | undefined, speed: string | undefined) => void;
  explorerMoves: ExplorerMoveItem[];
  explorerAuthRequired?: boolean;
  explorerTopGames?: ExplorerTopGame[];
  onOpenTopGame?: (gameId: string, startReplay?: boolean) => void;
  onPlayMove: (from: string, to: string, promo?: PromotionPiece) => void;
  onPreviewUci?: (uci: string | null) => void;
}

function wdlBadgeClass(cat: string): string {
  // From opponent's perspective in Syzygy move list: opponent loss = good for mover!
  if (cat === 'loss' || cat === 'blessed-loss') {
    return 'bg-ana/15 border-ana/40 text-ana';
  }
  if (cat === 'win' || cat === 'cursed-win') {
    return 'bg-tehlike/15 border-tehlike/40 text-tehlike';
  }
  return 'bg-yuzey-2 border-cizgi text-metin-soluk';
}

function wdlShortLabel(cat: string, en: boolean): string {
  // Display from side-to-move's outcome (opposite of opponent category in tablebase API).
  if (cat === 'loss') return en ? 'Win' : 'Kazanç';
  if (cat === 'blessed-loss') return en ? 'Draw*' : 'Ber.*';
  if (cat === 'win') return en ? 'Loss' : 'Kayıp';
  if (cat === 'cursed-win') return en ? 'Draw*' : 'Ber.*';
  return en ? 'Draw' : 'Ber.';
}

export function SandboxExplorerCard({
  en,
  isEndgame7 = false,
  tablebaseText,
  tablebaseMoves = [],
  explorerTab = 'masters',
  onChangeExplorerTab,
  lichessRating,
  lichessSpeed,
  onChangeLichessFilter,
  explorerMoves,
  explorerAuthRequired = false,
  explorerTopGames = [],
  onOpenTopGame,
  onPlayMove,
  onPreviewUci,
}: SandboxExplorerCardProps) {
  const isOfflineEco = explorerMoves.length > 0 && explorerMoves.every((m) => m.source === 'offline_eco');
  const isSample = explorerTab === 'sample' || (explorerMoves.length > 0 && explorerMoves.every((m) => m.source === 'sample'));

  if (!tablebaseText && tablebaseMoves.length === 0 && isEndgame7) {
    return null;
  }

  return (
    <div className="space-y-2">
      {(tablebaseText || tablebaseMoves.length > 0) && (
        <div className="bg-yuzey border border-ana/40 rounded-xl p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-ana">
            <Database className="w-3.5 h-3.5 shrink-0" />
            <span>{tablebaseText || (en ? 'Syzygy 7-piece tablebase' : 'Syzygy 7-taş tablosu')}</span>
          </div>
          {tablebaseMoves.length > 0 && (
            <div className="max-h-44 overflow-y-auto divide-y divide-cizgi/60 rounded-lg border border-cizgi bg-zemin/60">
              {tablebaseMoves.slice(0, 12).map((row) => (
                <button
                  key={row.uci}
                  type="button"
                  onClick={() =>
                    onPlayMove(
                      row.uci.slice(0, 2),
                      row.uci.slice(2, 4),
                      row.uci.length > 4 ? (row.uci[4] as PromotionPiece) : undefined
                    )
                  }
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] hover:bg-yuzey-2 transition-colors"
                >
                  <span className="font-mono font-bold text-metin flex items-center gap-1">
                    <Play className="w-2.5 h-2.5 text-ana shrink-0" />
                    {row.san}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {typeof row.dtm === 'number' && (
                      <span className="font-mono text-[10px] text-metin-soluk">DTM {Math.abs(row.dtm)}</span>
                    )}
                    {typeof row.dtz === 'number' && (
                      <span className="font-mono text-[10px] text-metin-soluk">DTZ {Math.abs(row.dtz)}</span>
                    )}
                    <span className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${wdlBadgeClass(row.category)}`}>
                      {wdlShortLabel(row.category, en)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!isEndgame7 && (onChangeExplorerTab || explorerMoves.length > 0) && (
        <div
          className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2"
          onMouseLeave={() => onPreviewUci?.(null)}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-metin-soluk">
              <BookOpen className="w-3.5 h-3.5 text-ana" />
              {isSample && !isOfflineEco
                ? en
                  ? 'Rating tree'
                  : 'Elo ağacı'
                : isOfflineEco
                ? en
                  ? 'Opening book (ECO)'
                  : 'Açılış Kitabı (ECO)'
                : explorerTab === 'my_games'
                  ? en
                    ? 'My games'
                    : 'Kendi Oyunlarım'
                  : explorerTab === 'lichess'
                    ? 'Lichess DB'
                    : en
                      ? 'Masters DB'
                      : 'Usta DB'}
            </span>
            {onChangeExplorerTab && (
              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-zemin border border-cizgi text-[10px]">
                {(
                  [
                    ['sample', en ? 'Rating tree' : 'Elo ağacı'],
                    ['masters', en ? 'Masters' : 'Ustalar'],
                    ['lichess', 'Lichess'],
                    ['my_games', en ? 'Mine' : 'Oyunlarım'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeExplorerTab(id)}
                    className={`px-2 py-0.5 rounded-md font-semibold transition-colors ${
                      explorerTab === id
                        ? 'bg-ana/15 text-ana'
                        : 'text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {explorerTab === 'lichess' && onChangeLichessFilter && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <select
                value={lichessRating ?? ''}
                onChange={(e) =>
                  onChangeLichessFilter(e.target.value ? Number(e.target.value) : undefined, lichessSpeed)
                }
                className="px-1.5 py-1 rounded-md bg-zemin border border-cizgi text-metin"
              >
                <option value="">{en ? 'All ratings' : 'Tüm puanlar'}</option>
                {[1200, 1600, 1800, 2000, 2200, 2500].map((r) => (
                  <option key={r} value={r}>{r}+</option>
                ))}
              </select>
              <select
                value={lichessSpeed ?? ''}
                onChange={(e) =>
                  onChangeLichessFilter(lichessRating, e.target.value || undefined)
                }
                className="px-1.5 py-1 rounded-md bg-zemin border border-cizgi text-metin"
              >
                <option value="">{en ? 'All speeds' : 'Tüm tempolar'}</option>
                <option value="bullet">Bullet</option>
                <option value="blitz">Blitz</option>
                <option value="rapid">Rapid</option>
                <option value="classical">Classical</option>
              </select>
            </div>
          )}

          {explorerAuthRequired && explorerTab !== 'sample' && (
            <p className="text-[10px] text-safran bg-safran/10 border border-safran/30 rounded-lg px-2 py-1">
              {en
                ? 'Live databases need a Lichess connection. Showing the local rating tree.'
                : 'Canlı veritabanı için Lichess bağlantısı gerekir. Yerel Elo ağacı gösteriliyor.'}
            </p>
          )}

          {explorerMoves.length === 0 ? (
            <p className="text-[11px] text-metin-soluk py-1">
              {explorerTab === 'my_games'
                ? en
                  ? 'No local games reached this position.'
                  : 'Bu konuma ulaşan yerel oyununuz yok.'
                : en
                  ? 'No database moves found for this position.'
                  : 'Bu konum için veritabanı hamlesi bulunamadı.'}
            </p>
          ) : (
            <div className="space-y-1">
              {explorerMoves.map((em) => {
                const total = em.white + em.draws + em.black;
                const wPct = total ? Math.round((em.white / total) * 100) : 0;
                const dPct = total ? Math.round((em.draws / total) * 100) : 0;
                const bPct = Math.max(0, 100 - wPct - dPct);
                return (
                  <button
                    key={em.uci}
                    type="button"
                    onMouseEnter={() => onPreviewUci?.(em.uci)}
                    onFocus={() => onPreviewUci?.(em.uci)}
                    onBlur={() => onPreviewUci?.(null)}
                    onClick={() => {
                      onPreviewUci?.(null);
                      onPlayMove(
                        em.uci.slice(0, 2),
                        em.uci.slice(2, 4),
                        em.uci.length > 4 ? (em.uci[4] as PromotionPiece) : undefined
                      );
                    }}
                    className={`w-full grid ${
                      em.source === 'offline_eco'
                        ? 'grid-cols-[54px_1fr]'
                        : 'grid-cols-[52px_50px_1fr]'
                    } items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-yuzey-2 text-left text-[11px] transition-colors`}
                    title={em.openingName ? localizeOpeningLabel(em.openingName, en) : undefined}
                  >
                    <span className="font-mono font-bold text-metin flex items-center gap-1">
                      <Play className="w-2.5 h-2.5 text-ana shrink-0" /> {em.san}
                    </span>
                    {em.source === 'offline_eco' ? (
                      <span className="text-metin-soluk text-[10px] truncate">
                        {em.openingName ? localizeOpeningLabel(em.openingName, en) : (en ? 'ECO continuation' : 'ECO devam hamlesi')}
                      </span>
                    ) : (
                      <>
                        <span className="font-mono text-metin-soluk text-[10px] leading-tight">
                          <span>{total.toLocaleString(uiText('tr-TR', 'en-US'))}</span>
                          {em.averageRating ? (
                            <span className="block text-[9px] opacity-75">~{em.averageRating}</span>
                          ) : null}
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
          )}

          {explorerTopGames.length > 0 && onOpenTopGame && (
            <div className="pt-1.5 border-t border-cizgi/60 space-y-1">
              <div className="flex items-center gap-1 text-[10px] font-semibold text-metin-soluk">
                <Trophy className="w-3 h-3 text-safran" />
                <span>{en ? 'Top games' : 'Örnek usta oyunları'}</span>
              </div>
              {explorerTopGames.slice(0, 4).map((g) => (
                <div
                  key={g.id}
                  className="flex items-center gap-1 rounded-lg bg-zemin/60 hover:bg-yuzey-2 transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onOpenTopGame(g.id, false)}
                    className="flex-1 min-w-0 flex items-center justify-between gap-2 px-2 py-1 text-[10px] text-metin text-left"
                  >
                    <span className="truncate">
                      {g.white || '?'} {g.whiteRating ? `(${g.whiteRating})` : ''} – {g.black || '?'}{' '}
                      {g.blackRating ? `(${g.blackRating})` : ''}
                    </span>
                    <span className="font-mono text-metin-soluk shrink-0">
                      {g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '½-½'}
                      {g.year ? ` · ${g.year}` : ''}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenTopGame(g.id, true)}
                    className="px-1.5 py-1 mr-1 rounded bg-ana/15 text-ana hover:bg-ana/25 text-[9px] font-bold shrink-0"
                    title={en ? 'Start ChessBase Replay Training on this game' : 'Bu maçta Tekrar Antrenmanı (Hamle Tahmini) başlat'}
                  >
                    {en ? 'Guess' : 'Tahmin'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
