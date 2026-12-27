import { uiText, isEnglish } from '../i18n/language.ts';
import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, History, Search, Swords, Trash2, X } from 'lucide-react';
import { useI18n } from '../i18n';
import type { SavedGame } from '../storage/history';
import {
  getAllStoredGames,
  inferGameSource,
  type GameSource,
  type StoredGameRecord,
} from '../storage/idb';
import { downloadTextFile } from '../utils/annotatedPgn';
import { copyToClipboard } from '../utils/chessHelpers';
import {
  DEFAULT_HISTORY_FILTER,
  exportGamesToPgn,
  filterHistoryGames,
  getGameClassCount,
  hasActiveHistoryFilter,
  summarizeHistoryCounts,
  type HistoryAnalysisFilter,
  type HistoryColorFilter,
  type HistoryFilterState,
  type HistoryOutcomeFilter,
  type HistoryResultFilter,
  type HistorySortMode,
} from '../utils/historyFilter';
import {
  hasActiveDbQuery,
  searchGameDatabase,
  type DbEndgameFilter,
  type DbPawnStructureFilter,
  type DbThemeFilter,
  type GameDatabaseQuery,
} from '../utils/gameDatabaseSearch';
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

const SOURCE_ORDER: GameSource[] = ['cloudchess', 'bot', 'lichess', 'chesscom', 'pgn'];
const SOURCE_BADGE: Record<GameSource, string> = {
  cloudchess: 'CloudChess',
  bot: 'Maia',
  lichess: 'Lichess',
  chesscom: 'Chess.com',
  pgn: 'PGN',
};

const DEFAULT_DB_QUERY: GameDatabaseQuery = {
  positionFen: '',
  pawnStructure: 'all',
  endgame: 'all',
  theme: 'all',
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
  const en = lang === 'en';
  const [idbGames, setIdbGames] = useState<StoredGameRecord[]>([]);
  const [filter, setFilter] = useState<HistoryFilterState>(DEFAULT_HISTORY_FILTER);
  const [dbQuery, setDbQuery] = useState<GameDatabaseQuery>(DEFAULT_DB_QUERY);
  const [page, setPage] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClearAll(false);
      return;
    }
    let active = true;
    getAllStoredGames(null).then((rows) => {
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

  const counts = useMemo(() => summarizeHistoryCounts(mergedList), [mergedList]);
  const filteredList = useMemo(() => {
    const base = filterHistoryGames(mergedList, filter);
    return hasActiveDbQuery(dbQuery) ? searchGameDatabase(base, dbQuery) : base;
  }, [mergedList, filter, dbQuery]);
  const pageSize = 25;
  const pages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const current = Math.min(page, pages - 1);
  const pageRows = filteredList.slice(current * pageSize, (current + 1) * pageSize);
  useEffect(() => setPage(0), [filter, dbQuery]);
  const isFiltered = hasActiveHistoryFilter(filter) || hasActiveDbQuery(dbQuery);
  const presentSources = SOURCE_ORDER.filter((src) => (counts.bySource[src] ?? 0) > 0);

  if (!open) return null;

  const handleCopySingle = async (g: StoredGameRecord) => {
    const pgn = exportGamesToPgn([g]);
    if (!pgn) return;
    const ok = await copyToClipboard(pgn);
    if (ok) {
      setCopiedId(g.id);
      window.setTimeout(() => setCopiedId((cur) => (cur === g.id ? null : cur)), 1600);
    }
  };

  const handleDownloadSingle = (g: StoredGameRecord) => {
    const pgn = exportGamesToPgn([g]);
    if (!pgn) return;
    const slug = `${g.whiteName || 'white'}-${g.blackName || 'black'}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'game';
    downloadTextFile(`cloudchess-${slug}.pgn`, pgn);
  };

  const handleDownloadFiltered = () => {
    if (filteredList.length === 0) return;
    const pgn = exportGamesToPgn(filteredList);
    if (!pgn) return;
    downloadTextFile(`cloudchess-history-${filteredList.length}.pgn`, pgn);
  };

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
        <div className="flex items-center justify-between p-4 border-b border-cizgi bg-yuzey gap-2">
          <div className="flex items-center gap-2 font-semibold text-metin min-w-0 truncate">
            <History className="w-4 h-4 text-ana shrink-0" />
            <span className="truncate">{t('history.title')} ({mergedList.length})</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenImport && !confirmClearAll && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenImport();
                }}
                className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg bg-ana/15 hover:bg-ana/25 text-ana border border-ana/40 font-semibold"
              >
                <Download className="w-3 h-3" />
                {en ? 'Import' : 'İçe Aktar'}
              </button>
            )}
            {mergedList.length > 0 && (
              confirmClearAll ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmClearAll(false);
                      setIdbGames([]);
                      setFilter(DEFAULT_HISTORY_FILTER);
                      onClearAll();
                    }}
                    className="text-[11px] px-2 py-1 rounded-lg bg-tehlike text-tehlike-ustu font-semibold"
                  >
                    {en ? 'Confirm clear' : 'Evet, temizle'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClearAll(false)}
                    className="text-[11px] px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin-soluk"
                  >
                    {en ? 'Cancel' : 'Vazgeç'}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(true)}
                  className="text-[11px] px-2 py-1 rounded-lg bg-tehlike/15 hover:bg-tehlike/25 text-tehlike border border-tehlike/40"
                >
                  {t('history.clearAll')}
                </button>
              )
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={en ? 'Close history' : 'Geçmişi kapat'}
              className="p-1 rounded-lg text-metin-soluk hover:text-metin hover:bg-yuzey-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Arama ve filtre şeridi */}
        {mergedList.length > 0 && (
          <div className="p-3 border-b border-cizgi bg-yuzey/60 space-y-2 text-xs max-h-[48vh] supports-[height:100dvh]:max-h-[48dvh] overflow-y-auto">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-metin-soluk absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={filter.query}
                onChange={(e) => setFilter((f) => ({ ...f, query: e.target.value }))}
                aria-label={en ? 'Search players or openings' : 'Oyuncu veya açılış ara'}
                placeholder={en ? 'Search player, opening, ECO…' : 'Oyuncu, açılış, ECO ara…'}
                className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-zemin border border-cizgi text-metin placeholder:text-metin-soluk text-xs focus:outline-none focus:border-ana"
              />
              {filter.query && (
                <button
                  type="button"
                  onClick={() => setFilter((f) => ({ ...f, query: '' }))}
                  aria-label={en ? 'Clear search' : 'Aramayı temizle'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-metin-soluk hover:text-metin"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {presentSources.length > 1 && (
              <div className="flex flex-wrap gap-1" role="group" aria-label={en ? 'Source filter' : 'Kaynak filtresi'}>
                <button
                  type="button"
                  aria-pressed={filter.source === 'all'}
                  onClick={() => setFilter((f) => ({ ...f, source: 'all' }))}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors ${
                    filter.source === 'all'
                      ? 'bg-ana/15 border-ana text-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                >
                  {en ? 'All' : 'Tümü'} ({counts.total})
                </button>
                {presentSources.map((src) => (
                  <button
                    key={src}
                    type="button"
                    aria-pressed={filter.source === src}
                    onClick={() => setFilter((f) => ({ ...f, source: src }))}
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors ${
                      filter.source === src
                        ? 'bg-ana/15 border-ana text-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                  >
                    {SOURCE_BADGE[src]} ({counts.bySource[src]})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              <select
                value={filter.result}
                aria-label={en ? 'Filter by result' : 'Sonuca göre filtrele'}
                onChange={(e) =>
                  setFilter((f) => ({ ...f, result: e.target.value as HistoryResultFilter }))
                }
                className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
              >
                <option value="all">{en ? 'All results' : 'Tüm sonuçlar'}</option>
                <option value="1-0">1-0</option>
                <option value="0-1">0-1</option>
                <option value="1/2-1/2">½-½</option>
              </select>
              <select
                value={filter.analysis}
                aria-label={en ? 'Filter by analysis' : 'Analiz durumuna göre filtrele'}
                onChange={(e) =>
                  setFilter((f) => ({ ...f, analysis: e.target.value as HistoryAnalysisFilter }))
                }
                className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
              >
                <option value="all">{en ? 'All games' : 'Tüm maçlar'}</option>
                <option value="analyzed">
                  {en ? 'Analyzed' : 'Analizli'} ({counts.analyzed})
                </option>
                <option value="unanalyzed">
                  {en ? 'Unanalyzed' : 'Analizsiz'} ({counts.total - counts.analyzed})
                </option>
                <option value="brilliant">
                  {en ? 'Brilliant (!!)' : 'Parlak (!!)'}
                  {counts.brilliantGames > 0 ? ` (${counts.brilliantGames})` : ''}
                </option>
              </select>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <select
                value={filter.myColor ?? 'all'}
                aria-label={en ? 'My side' : 'Tarafım'}
                onChange={(e) =>
                  setFilter((f) => ({ ...f, myColor: e.target.value as HistoryColorFilter }))
                }
                className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
              >
                <option value="all">{en ? 'Any color' : 'Tüm renkler'}</option>
                <option value="w">{en ? 'As White' : 'Beyazla'}</option>
                <option value="b">{en ? 'As Black' : 'Siyahla'}</option>
              </select>
              <select
                value={filter.outcome ?? 'all'}
                aria-label={en ? 'My outcome' : 'Kişisel sonuç'}
                onChange={(e) =>
                  setFilter((f) => ({ ...f, outcome: e.target.value as HistoryOutcomeFilter }))
                }
                className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
              >
                <option value="all">{en ? 'W/D/L: All' : 'Sonuç: Tümü'}</option>
                <option value="win">{en ? 'Wins' : 'Galibiyet'}</option>
                <option value="draw">{en ? 'Draws' : 'Berabere'}</option>
                <option value="loss">{en ? 'Losses' : 'Mağlubiyet'}</option>
              </select>
              <select
                value={filter.sort ?? 'newest'}
                aria-label={en ? 'Sort games' : 'Sırala'}
                onChange={(e) =>
                  setFilter((f) => ({ ...f, sort: e.target.value as HistorySortMode }))
                }
                className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
              >
                <option value="newest">{en ? 'Newest' : 'En yeni'}</option>
                <option value="oldest">{en ? 'Oldest' : 'En eski'}</option>
                <option value="accuracy">{en ? 'Best accuracy' : 'En yüksek doğruluk'}</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['from', 'to'] as const).map(key => (
                <label key={key} className="text-[11px] text-metin-soluk min-w-0">
                  {key === 'from' ? (en ? 'From' : 'Başlangıç') : (en ? 'Through' : 'Bitiş')}
                  <input type="date" className="mt-1 block w-full min-w-0 rounded-lg border border-cizgi bg-zemin px-2 py-1 text-metin"
                    min={key === 'to' ? filter.from : undefined} max={key === 'from' ? filter.to : undefined}
                    value={filter[key] ?? ''} onChange={e => setFilter({ ...filter, [key]: e.target.value })} />
                </label>
              ))}
            </div>
            <details className="rounded-lg bg-zemin/80 border border-cizgi p-2">
              <summary className="cursor-pointer font-semibold text-[11px] text-metin flex items-center justify-between gap-2">
                <span>
                  {en ? 'Position, Structure & Theme Search' : 'Pozisyon, Piyon Yapısı & Tema Ara'}
                </span>
                {hasActiveDbQuery(dbQuery) && (
                  <span className="px-1.5 py-0.5 rounded bg-ana/15 text-ana text-[10px] font-mono">
                    {en ? 'Active' : 'Aktif'}
                  </span>
                )}
              </summary>
              <div className="mt-2 space-y-1.5">
                <input
                  type="text"
                  value={dbQuery.positionFen ?? ''}
                  onChange={(e) => setDbQuery((q) => ({ ...q, positionFen: e.target.value }))}
                  aria-label={en ? 'Search by FEN position' : 'FEN konumuna göre ara'}
                  placeholder={en ? 'Paste FEN to find games reaching it…' : 'Bu konuma ulaşan maçları bul (FEN yapıştır)…'}
                  className="w-full px-2 py-1 rounded-lg bg-yuzey border border-cizgi font-mono text-[10px] text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                />
                <div className="grid grid-cols-3 gap-1">
                  <select
                    value={dbQuery.pawnStructure ?? 'all'}
                    aria-label={en ? 'Pawn structure' : 'Piyon yapısı'}
                    onChange={(e) =>
                      setDbQuery((q) => ({ ...q, pawnStructure: e.target.value as DbPawnStructureFilter }))
                    }
                    className="px-1.5 py-1 rounded-lg bg-yuzey border border-cizgi text-[10px] text-metin"
                  >
                    <option value="all">{en ? 'Structure: All' : 'Yapı: Tümü'}</option>
                    <option value="iqp">{en ? 'IQP (Isolani)' : 'İzole Vezir Piyonu'}</option>
                    <option value="carlsbad">Carlsbad</option>
                    <option value="maroczy">Maróczy</option>
                    <option value="french_chain">{en ? 'French Chain' : 'Fransız Zinciri'}</option>
                    <option value="kid_chain">{en ? "KID Chain" : 'Şah Hint Zinciri'}</option>
                    <option value="stonewall">Stonewall</option>
                    <option value="hedgehog">{en ? 'Hedgehog' : 'Kirpi'}</option>
                    <option value="hanging_pawns">{en ? 'Hanging Pawns' : 'Asılı Piyonlar'}</option>
                    <option value="caro_slav">Caro-Slav</option>
                  </select>
                  <select
                    value={dbQuery.endgame ?? 'all'}
                    aria-label={en ? 'Endgame type' : 'Oyunsonu türü'}
                    onChange={(e) =>
                      setDbQuery((q) => ({ ...q, endgame: e.target.value as DbEndgameFilter }))
                    }
                    className="px-1.5 py-1 rounded-lg bg-yuzey border border-cizgi text-[10px] text-metin"
                  >
                    <option value="all">{en ? 'Endgame: All' : 'Oyunsonu: Tümü'}</option>
                    <option value="rook">{en ? 'Rook endgame' : 'Kale oyunsonu'}</option>
                    <option value="pawn">{en ? 'Pawn endgame' : 'Piyon oyunsonu'}</option>
                    <option value="minor">{en ? 'Minor piece' : 'Hafif taş'}</option>
                    <option value="opp_bishops">{en ? 'Opp. bishops' : 'Ters renkli fil'}</option>
                    <option value="queen">{en ? 'Queen endgame' : 'Vezir oyunsonu'}</option>
                  </select>
                  <select
                    value={dbQuery.theme ?? 'all'}
                    aria-label={en ? 'Strategic theme' : 'Stratejik tema'}
                    onChange={(e) =>
                      setDbQuery((q) => ({ ...q, theme: e.target.value as DbThemeFilter }))
                    }
                    className="px-1.5 py-1 rounded-lg bg-yuzey border border-cizgi text-[10px] text-metin"
                  >
                    <option value="all">{en ? 'Theme: All' : 'Tema: Tümü'}</option>
                    <option value="opposite_castling">{en ? 'Opposite castling' : 'Ters kanat rok'}</option>
                    <option value="passed_pawn">{en ? 'Passed pawn' : 'Geçer piyon'}</option>
                    <option value="queen_sacrifice">{en ? 'Queen sacrifice' : 'Vezir fedası'}</option>
                    <option value="miniature">{en ? 'Miniature (≤20m)' : 'Minyatür (≤20h)'}</option>
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-1 pt-1">
                  {(
                    [
                      {
                        labelTr: 'IQP',
                        labelEn: 'IQP',
                        active: dbQuery.pawnStructure === 'iqp',
                        onClick: () =>
                          setDbQuery((q) => ({
                            ...q,
                            pawnStructure: q.pawnStructure === 'iqp' ? 'all' : 'iqp',
                          })),
                      },
                      {
                        labelTr: 'Carlsbad',
                        labelEn: 'Carlsbad',
                        active: dbQuery.pawnStructure === 'carlsbad',
                        onClick: () =>
                          setDbQuery((q) => ({
                            ...q,
                            pawnStructure: q.pawnStructure === 'carlsbad' ? 'all' : 'carlsbad',
                          })),
                      },
                      {
                        labelTr: 'Kale Sonu',
                        labelEn: 'Rook Endg',
                        active: dbQuery.endgame === 'rook',
                        onClick: () =>
                          setDbQuery((q) => ({
                            ...q,
                            endgame: q.endgame === 'rook' ? 'all' : 'rook',
                          })),
                      },
                      {
                        labelTr: 'Minyatür',
                        labelEn: 'Miniatures',
                        active: dbQuery.theme === 'miniature',
                        onClick: () =>
                          setDbQuery((q) => ({
                            ...q,
                            theme: q.theme === 'miniature' ? 'all' : 'miniature',
                          })),
                      },
                      {
                        labelTr: 'Galibiyet',
                        labelEn: 'Wins',
                        active: filter.outcome === 'win',
                        onClick: () =>
                          setFilter((f) => ({
                            ...f,
                            outcome: f.outcome === 'win' ? 'all' : 'win',
                          })),
                      },
                      {
                        labelTr: 'Mağlubiyet',
                        labelEn: 'Losses',
                        active: filter.outcome === 'loss',
                        onClick: () =>
                          setFilter((f) => ({
                            ...f,
                            outcome: f.outcome === 'loss' ? 'all' : 'loss',
                          })),
                      },
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.labelEn}
                      type="button"
                      aria-pressed={preset.active}
                      onClick={preset.onClick}
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold transition-colors ${
                        preset.active
                          ? 'bg-ana/15 border-ana text-ana'
                          : 'bg-yuzey border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {en ? preset.labelEn : preset.labelTr}
                    </button>
                  ))}
                </div>
              </div>
            </details>

            {filteredList.length > 0 && (() => {
              let w = 0;
              let d = 0;
              let b = 0;
              let accSum = 0;
              let accCount = 0;
              for (const g of filteredList) {
                if (g.result === '1-0') w++;
                else if (g.result === '1/2-1/2') d++;
                else if (g.result === '0-1') b++;
                const acc =
                  g.userColor === 'w'
                    ? g.whiteAccuracy
                    : g.userColor === 'b'
                      ? g.blackAccuracy
                      : g.whiteAccuracy ?? g.blackAccuracy;
                if (typeof acc === 'number' && Number.isFinite(acc)) {
                  accSum += acc;
                  accCount++;
                }
              }
              const avgAcc = accCount > 0 ? Math.round(accSum / accCount) : null;
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[10px] font-mono">
                  <span className="text-metin-soluk">
                    <span className="text-ana font-bold">{w}</span>
                    {' / '}
                    <span>{d}</span>
                    {' / '}
                    <span className="text-tehlike font-bold">{b}</span>
                    <span className="ml-1 font-sans">({en ? '1-0 / ½ / 0-1' : '1-0 / ½ / 0-1'})</span>
                  </span>
                  {avgAcc !== null && (
                    <span className="text-safran font-semibold">
                      {en ? 'Avg acc:' : 'Ort. doğr.:'} {avgAcc}%
                    </span>
                  )}
                </div>
              );
            })()}

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-mono text-metin-soluk">
                {filteredList.length} / {mergedList.length} {en ? 'games' : 'maç'}
              </span>
              <div className="flex items-center gap-1.5">
                {isFiltered && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilter(DEFAULT_HISTORY_FILTER);
                      setDbQuery(DEFAULT_DB_QUERY);
                    }}
                    className="px-2 py-0.5 rounded-md border border-cizgi bg-zemin text-metin-soluk hover:text-metin text-[10px] font-semibold"
                  >
                    {en ? 'Reset' : 'Temizle'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={filteredList.length === 0}
                  onClick={handleDownloadFiltered}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-ana/40 bg-ana/10 text-ana hover:bg-ana/20 text-[10px] font-semibold disabled:opacity-40"
                >
                  <Download className="w-3 h-3" />
                  {en ? 'Export PGN' : 'PGN İndir'}
                </button>
              </div>
            </div>
          </div>
        )}

        {pages > 1 && (
          <nav aria-label={en ? 'Game history pages' : 'Geçmiş sayfaları'} className="flex items-center justify-between px-3 py-1 text-xs border-b border-cizgi">
            <button type="button" className="py-2 text-ana disabled:opacity-40" disabled={!current}
              onClick={() => setPage(current - 1)}>← {en ? 'Previous' : 'Önceki'}</button>
            <span aria-live="polite">{current + 1} / {pages}</span>
            <button type="button" className="py-2 text-ana disabled:opacity-40" disabled={current + 1 >= pages}
              onClick={() => setPage(current + 1)}>{en ? 'Next' : 'Sonraki'} →</button>
          </nav>
        )}
        <div key={current} className="flex-1 overflow-y-auto p-3 space-y-2">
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
                    {en ? 'Import Lichess / Chess.com' : 'Lichess / Chess.com Aktar'}
                  </button>
                )}
              </div>
            </div>
          ) : filteredList.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-3">
              <p className="text-xs text-metin-soluk">
                {en ? 'No games match the current filters.' : 'Seçili filtrelere uyan maç bulunamadı.'}
              </p>
              <button
                type="button"
                onClick={() => setFilter(DEFAULT_HISTORY_FILTER)}
                className="px-3 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana text-xs font-semibold"
              >
                {en ? 'Reset filters' : 'Filtreleri sıfırla'}
              </button>
            </div>
          ) : (
            pageRows.map((g) => {
              const brilliantCount = getGameClassCount(g, 'Brilliant');
              const greatCount = getGameClassCount(g, 'Great');
              const blunderCount = getGameClassCount(g, 'Blunder');
              return (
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
                        {g.whiteName || uiText("Beyaz", "White")}{' '}
                        <span className="text-metin-soluk font-normal">vs</span>{' '}
                        {g.blackName || uiText("Siyah", "Black")}
                      </span>
                    </div>
                    <span className="font-bold font-mono px-2 py-0.5 rounded bg-yuzey-2 text-ana shrink-0">
                      {g.result}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-metin-soluk">
                    <span>{new Date(g.date).toLocaleString(en ? 'en-US' : 'tr-TR')}</span>
                    {g.roomCode && <span className="font-mono text-metin-soluk">{g.roomCode}</span>}
                  </div>
                  <div className="text-xs font-medium text-ana truncate">
                    {g.opening || (en ? 'No opening recorded' : 'Açılış kaydı yok')}
                  </div>
                  {(brilliantCount > 0 || greatCount > 0 || blunderCount > 0) && (
                    <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                      {brilliantCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/40 text-ana font-semibold">
                          !! {brilliantCount}
                        </span>
                      )}
                      {greatCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-bilgi/15 border border-bilgi/40 text-metin font-semibold">
                          ! {greatCount}
                        </span>
                      )}
                      {blunderCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-tehlike/15 border border-tehlike/40 text-tehlike font-semibold">
                          ?? {blunderCount}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1 gap-2">
                    <span className="text-[11px] text-metin-soluk font-mono">
                      {g.whiteAccuracy !== undefined
                        ? isEnglish()
                          ? `W ${g.whiteAccuracy}% / B ${g.blackAccuracy}%`
                          : `B %${g.whiteAccuracy} / S %${g.blackAccuracy}`
                        : t('history.notAnalyzed')}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleCopySingle(g)}
                        className="p-1.5 rounded-lg text-metin-soluk hover:text-safran hover:bg-safran/15"
                        title={en ? 'Copy PGN' : 'PGN kopyala'}
                        aria-label={en ? 'Copy PGN' : 'PGN kopyala'}
                      >
                        {copiedId === g.id ? (
                          <Check className="w-3.5 h-3.5 text-ana" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadSingle(g)}
                        className="p-1.5 rounded-lg text-metin-soluk hover:text-ana hover:bg-ana/15"
                        title={en ? 'Download PGN' : 'PGN indir'}
                        aria-label={en ? 'Download PGN' : 'PGN indir'}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIdbGames((prev) => prev.filter((item) => item.id !== g.id));
                          onDeleteGame(g.id);
                        }}
                        className="p-1.5 rounded-lg text-metin-soluk hover:text-tehlike hover:bg-tehlike/15"
                        title={uiText("Maçı sil", "Delete game")}
                        aria-label={uiText("Maçı sil", "Delete game")}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onInspectGame(g);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-safran/20 text-ana hover:bg-safran/30 font-medium"
                      >
                        <StudioMenuIcon name="analysis" className="w-3.5 h-3.5 shrink-0" />{' '}
                        {t('history.analyze')}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
