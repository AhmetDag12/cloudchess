import { CoachCard } from './CoachCard';
import { PageHeader } from './ui/PageHeader';
import { CategoryIntro } from './CategoryIntro';
import { RetryPositions } from './RetryPositions';
import { uiText, percent } from '../i18n/language.ts';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Flame,
  Play,
  RefreshCw,
  Settings,
  Sparkles,
  Square,
  Target,
  TrendingUp,
  Upload,
} from 'lucide-react';
import type { UserProfile } from '../../../shared/protocol';
import { useI18n } from '../i18n';
import { reviewNames } from '../utils/reviewNames';
import {
  getAllMistakeCards,
  getAllRepertoire,
  getAllStoredGames,
  updateStoredGameAnalysis,
  type MistakeCardRecord,
  type PieceLetter,
  type RepertoireEntry,
  type StoredGameRecord,
} from '../storage/idb';
import { isMistakeCardDue } from '../utils/mistakeFsrs';
import {
  computePersonalInsights,
  filterInsightGames,
  loadOrCreateWeeklyPlan,
  resolveUserColor,
  regenerateWeeklyPlan,
  type InsightDateRange,
  type InsightFilterState,
  type InsightSpeedFilter,
  type OpeningInsightStat,
  type WeeklyPuzzlePlan,
} from '../utils/insightsEngine';
import { MOVE_CLASSES } from '../engine/analyzer';
import { themeLabelTr } from '../utils/lichessApi';
import type { ReviewContext } from './AnalysisSandboxView';
import { MoveBadge } from './MoveBadge';
import { CourseDeparture } from './CourseDeparture';
import { useDepartures } from './useDepartures';
import { matchCourseIdByOpeningName } from '../utils/courseLookup';

interface InsightsViewProps {
  profile: UserProfile | null;
  libraryVersion?: number;
  initialRetryOpen?: boolean;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenImport: () => void;
  onAnalyzeGame: (ctx: ReviewContext, fromRetry?: boolean) => void;
  onStartThemedPuzzles: (theme: string, planDate?: string) => void;
  onOpenOpenings?: () => void;
  onOpenOpeningCourse?: import('../utils/courseDeviation').CourseLink;
  onOpenLessons?: (tab?: 'endgame' | 'positional') => void;
  onPlayFromFen?: (fen: string) => void;
}

const DEFAULT_INSIGHT_FILTER: InsightFilterState = {
  dateRange: 'all',
  source: 'all',
  color: 'all',
  speed: 'all',
};

const MOTIF_LABELS_EN: Record<string, string> = {
  missedMate: 'Missed Mate',
  backRankMate: 'Back Rank Mate',
  allowsMate: 'Allowed Mate',
  fork: 'Fork',
  pin: 'Pin',
  skewer: 'Skewer',
  hangingPiece: 'Hanging Piece',
  trappedPiece: 'Trapped Piece',
  missedTactic: 'Missed Tactic',
  endgameTechnique: 'Endgame Technique',
  kingSafety:'King safety', development:'Development', doubledPawns:'Doubled pawns',
  positional: 'Positional',
};

const MOTIF_LABELS_TR: Record<string, string> = {
  get missedMate() { return uiText("Kaçırılan Mat", "Missed mate"); },
  get backRankMate() { return uiText("Arka Sıra Matı", "Back rank mate"); },
  get allowsMate() { return uiText("Mata İzin Verme", "Allowed mate"); },
  get fork() { return uiText("Çatal", "Fork"); },
  get pin() { return uiText("Açmaz", "Pin"); },
  get skewer() { return uiText("Şiş", "Skewer"); },
  get hangingPiece() { return uiText("Boşta Taş", "Hanging piece"); },
  get trappedPiece() { return uiText("Sıkışmış Taş", "Trapped piece"); },
  get missedTactic() { return uiText("Kaçan Taktik", "Missed tactic"); },
  get endgameTechnique() { return uiText("Oyunsonu Tekniği", "Endgame technique"); },
  kingSafety:'Şah güvenliği', development:'Gelişim', doubledPawns:'Üst üste piyonlar',
  get positional() { return uiText("Pozisyonel Hata", "Positional mistake"); },
};

const PIECE_LABELS: Record<PieceLetter, { tr: string; en: string }> = {
  p: { tr: 'Piyon', en: 'Pawn' },
  n: { tr: 'At', en: 'Knight' },
  b: { tr: 'Fil', en: 'Bishop' },
  r: { tr: 'Kale', en: 'Rook' },
  q: { tr: 'Vezir', en: 'Queen' },
  k: { tr: 'Şah', en: 'King' },
};

type OpeningSortMode = 'games' | 'worst_score' | 'worst_acc' | 'exit_eval';

export function InsightsView({
  profile,
  libraryVersion = 0,
  initialRetryOpen = false,
  onBack,
  onOpenSettings,
  onOpenImport,
  onAnalyzeGame,
  onStartThemedPuzzles,
  onOpenOpenings,
  onOpenOpeningCourse,
  onOpenLessons,
  onPlayFromFen,
}: InsightsViewProps) {
  const { t, lang } = useI18n();
  const [report, setReport] = useState<'overview' | 'patterns' | 'openings' | 'week'>('overview');
  const [games, setGames] = useState<StoredGameRecord[]>([]);
  const [dueMistakesCount, setDueMistakesCount] = useState(0);
  const [dueRepertoireCount, setDueRepertoireCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedSide, setOpeningSide] = useState<'w' | 'b' | null>(null);
  const [openingSort, setOpeningSort] = useState<OpeningSortMode>('games');
  const [showAllOpenings, setShowAllOpenings] = useState(false);
  const [expandedOpeningKey, setExpandedOpeningKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<InsightFilterState>(DEFAULT_INSIGHT_FILTER);
  const [retryOpen, setRetryOpen] = useState(Boolean(initialRetryOpen));
  const [retryLaunchMode, setRetryLaunchMode] = useState<'free' | 'due'>('free');
  const [expandedKpi, setExpandedKpi] = useState<'adv' | 'res' | 'tilt' | null>(null);
  const [batchProgress, setBatchProgress] = useState<{
    done: number;
    total: number;
    currentLabel: string;
  } | null>(null);
  const batchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => () => batchAbortRef.current?.abort(), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const now = Date.now();
    Promise.all([
      getAllStoredGames(500),
      getAllMistakeCards().catch((): MistakeCardRecord[] => []),
      getAllRepertoire().catch((): RepertoireEntry[] => []),
    ])
      .then(([rows, mCards, repEntries]) => {
        if (!active) return;
        setGames(rows);
        setDueMistakesCount(mCards.filter((c) => isMistakeCardDue(c, now)).length);
        setDueRepertoireCount(repEntries.filter((r) => !r.suspended && r.dueAt <= now).length);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [libraryVersion]);

  const userNames = useMemo(() => reviewNames(profile), [profile]);
  const ownerId = profile?.userId ?? 'guest';

  const hasFilter =
    filter.dateRange !== 'all' ||
    filter.source !== 'all' ||
    filter.color !== 'all' ||
    filter.speed !== 'all';

  const filteredGames = useMemo(
    () => (hasFilter ? filterInsightGames(games, filter, userNames) : games),
    [games, filter, userNames, hasFilter]
  );

  const unfilteredInsights = useMemo(
    () => computePersonalInsights(games, userNames),
    [games, userNames]
  );
  const insights = useMemo(
    () => (hasFilter ? computePersonalInsights(filteredGames, userNames) : unfilteredInsights),
    [filteredGames, userNames, hasFilter, unfilteredInsights]
  );

  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPuzzlePlan | null>(null);

  useEffect(() => {
    if (!loading && unfilteredInsights.totalGames > 0) {
      setWeeklyPlan(loadOrCreateWeeklyPlan(unfilteredInsights, ownerId));
    }
  }, [unfilteredInsights, loading, ownerId]);

  const gameById = useMemo(() => {
    const map = new Map<string, StoredGameRecord>();
    const names = new Set(userNames.map((name) => name.trim().toLowerCase()).filter(Boolean));
    for (const g of filteredGames) map.set(g.id, { ...g, userColor: resolveUserColor(g, names) });
    return map;
  }, [filteredGames, userNames]);

  const departures = useDepartures(gameById);
  const pendingDeepGames = useMemo(() => {
    const names = new Set(userNames.map((name) => name.trim().toLowerCase()).filter(Boolean));
    return filteredGames.filter((g) => {
      if (!g.pgn) return false;
      const color = resolveUserColor(g, names);
      if (!color) return false;
      return !g.analysisSummary || (g.analysisSummary.depth ?? 0) === 0;
    });
  }, [filteredGames, userNames]);

  const startBatchDeepAnalysis = async () => {
    if (batchProgress || pendingDeepGames.length === 0) return;
    const queue = pendingDeepGames.slice(0, 15);
    const controller = new AbortController();
    batchAbortRef.current = controller;
    setBatchProgress({ done: 0, total: queue.length, currentLabel: '' });

    let sfClient: import('../engine/stockfish').StockfishClient | null = null;
    try {
      const [{ analyzePgn }, { StockfishClient }, { buildPersistedAnalysisSummary }] = await Promise.all([
        import('../engine/analyzer'),
        import('../engine/stockfish'),
        import('../utils/analysisPersistence'),
      ]);
      sfClient = new StockfishClient();
      const depth = 11;
      for (let i = 0; i < queue.length; i++) {
        if (controller.signal.aborted) break;
        const g = queue[i];
        const opp = g.userColor === 'w' ? g.blackName : g.whiteName;
        setBatchProgress({
          done: i,
          total: queue.length,
          currentLabel: `${opp || g.opening || g.date.slice(0, 10)}`,
        });
        try {
          const analysis = await analyzePgn(
            g.pgn,
            undefined,
            depth,
            controller.signal,
            g.initialFen,
            false,
            sfClient
          );
          if (controller.signal.aborted) break;
          const summary = buildPersistedAnalysisSummary(analysis, g.pgn, depth);
          await updateStoredGameAnalysis(g.id, summary, g);
          setGames((prev) =>
            prev.map((row) =>
              row.id === g.id
                ? {
                    ...row,
                    whiteAccuracy: summary.whiteAccuracy,
                    blackAccuracy: summary.blackAccuracy,
                    analysisSummary: summary,
                  }
                : row
            )
          );
        } catch {
          if (controller.signal.aborted) break;
        }
      }
    } finally {
      sfClient?.terminate();
      batchAbortRef.current = null;
      setBatchProgress(null);
    }
  };

  const phaseLabel = (phase: 'opening' | 'middlegame' | 'endgame') => {
    if (lang === 'en') {
      return phase === 'opening' ? 'Opening' : phase === 'middlegame' ? 'Middlegame' : 'Endgame';
    }
    return phase === 'opening' ? uiText("Açılış", "Opening") : phase === 'middlegame' ? uiText("Oyunortası", "Middlegame") : uiText("Oyunsonu", "Endgame");
  };

  const motifTitle = (motif: string) =>
    lang === 'en' ? MOTIF_LABELS_EN[motif] || motif : MOTIF_LABELS_TR[motif] || motif;

  const openingSide = selectedSide ?? (insights.openingsWhite.length || !insights.openingsBlack.length ? 'w' : 'b');
  const openingList = useMemo(() => {
    const raw = openingSide === 'w' ? insights.openingsWhite : insights.openingsBlack;
    const list: OpeningInsightStat[] = [...raw];
    if (openingSort === 'worst_score') {
      list.sort((a, b) => a.winRate - b.winRate || b.games - a.games);
    } else if (openingSort === 'worst_acc') {
      list.sort((a, b) => (a.avgAccuracy ?? 999) - (b.avgAccuracy ?? 999) || b.games - a.games);
    } else if (openingSort === 'exit_eval') {
      list.sort((a, b) => (a.avgOpeningExitCp ?? 9999) - (b.avgOpeningExitCp ?? 9999) || b.games - a.games);
    } else {
      list.sort((a, b) => b.games - a.games || b.winRate - a.winRate);
    }
    return list;
  }, [openingSide, insights.openingsWhite, insights.openingsBlack, openingSort]);

  // Sparkline SVG koordinatlari (son 40 mac + 5 maclik hareketli ortalama)
  const sparkline = useMemo(() => {
    const allPts = insights.accuracyTrend;
    const pts = allPts.slice(-40);
    if (pts.length === 0) return null;
    const w = 480;
    const h = 110;
    const padX = 14;
    const padY = 14;
    const coords = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? w / 2
          : padX + (idx / (pts.length - 1)) * (w - padX * 2);
      const clamped = Math.max(0, Math.min(100, p.accuracy));
      const y = h - padY - (clamped / 100) * (h - padY * 2);
      const ma = Math.max(0, Math.min(100, p.movingAvg5 ?? p.accuracy));
      const maY = h - padY - (ma / 100) * (h - padY * 2);
      return { x, y, maY, point: p };
    });
    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const maPolyline = coords.map((c) => `${c.x.toFixed(1)},${c.maY.toFixed(1)}`).join(' ');
    return { w, h, coords, polyline, maPolyline, totalCount: allPts.length };
  }, [insights.accuracyTrend]);

  return (
    <div className="insights-view min-h-full bg-zemin text-metin flex flex-col">
      <header className="insights-header sticky top-0 z-10 bg-yuzey/95 backdrop-blur border-b border-cizgi px-3 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center justify-center min-h-11 min-w-11 p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={t('bot.backToLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <PageHeader
            icon={<BarChart3 className="w-4 h-4 text-ana shrink-0" />}
            title={<>
              <span className="hidden sm:block truncate">{t('insights.title')}</span>
              <span className="sm:hidden truncate">{t('nav.insights')}</span>
            </>}
            description={<span className="hidden sm:block line-clamp-2">{t('insights.subtitle')}</span>}
          />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenImport}
            className="insights-import inline-flex items-center justify-center gap-1.5 min-h-11 px-3 py-1.5 rounded-xl bg-ana text-ana-ustu text-xs font-semibold hover:bg-ana-hover transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
            <span className="hidden sm:block">{t('insights.importScanCta')}</span>
            <span className="sm:hidden">{lang === 'en' ? 'Import' : 'İçe aktar'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center justify-center min-h-11 min-w-11 p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={t('nav.settings')}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="insights-page flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4 space-y-4">
        {loading ? (
          <div className="kart p-6 text-center text-xs text-metin-soluk">
            {t('insights.loading')}
          </div>
        ) : unfilteredInsights.totalGames === 0 ? (
          <div className="insights-start kart">
            <CategoryIntro scene="review" label={t('nav.insights')} heading={games.length
              ? uiText('Oynadığın tarafı seç', 'Choose your side') : t('insights.emptyTitle')}/>
            <p className="text-sm text-metin-soluk">{games.length > 0
              ? (lang === 'en' ? 'Choose your side when reviewing a game to include it here.' : 'Maçı kişisel istatistiklerine eklemek için analizde oynadığın rengi seç.')
              : t('insights.emptyDesc')}</p>
            <button
              type="button"
              onClick={onOpenImport}
              className="insights-import-cta inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-ana text-ana-ustu text-xs font-semibold hover:bg-ana-hover transition-colors"
            >
              <Upload className="w-3.5 h-3.5" /> {t('insights.importScanCta')}
            </button>
            <ol className="insights-steps">
              <li>{uiText('Maçını yükle', 'Load a game')}<p>{uiText('PGN kaydını içe aktar ve oynadığın rengi seç.', 'Import a PGN and select the side you played.')}</p></li>
              <li>{uiText('Hamleleri incele', 'Review moves')}<p>{uiText('Stockfish ile tam analiz başlat.', 'Run a full analysis with Stockfish.')}</p></li>
              <li>{uiText('Tekrar çalış', 'Practice')}<p>{uiText('Kaçırdığın fırsatları tekrar oyna veya haftalık planını aç.', 'Replay missed chances or open your weekly plan.')}</p></li>
            </ol>
          </div>
        ) : (
          <>
            <div className="choice-bar report-nav" role="group" aria-label={t('nav.insights')}>
              {([
                ['overview', uiText('Genel', 'Overview')],
                ['patterns', uiText('Hatalar', 'Mistakes')],
                ['openings', uiText('Açılışlar', 'Openings')],
                ['week', uiText('Planım', 'My plan')],
              ] as const).map(([id, label]) => (
                <button key={id} type="button" aria-pressed={report === id} onClick={() => setReport(id)}>{label}</button>
              ))}
            </div>

            <div className="insights-filters flex flex-wrap items-center gap-1.5 text-xs">
              <select
                aria-label={lang === 'en' ? 'Date range' : 'Tarih aralığı'}
                value={filter.dateRange}
                onChange={(e) => setFilter((f) => ({ ...f, dateRange: e.target.value as InsightDateRange }))}
                className="min-h-10 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin text-xs"
              >
                <option value="all">{lang === 'en' ? 'All time' : 'Tüm zamanlar'}</option>
                <option value="7d">{lang === 'en' ? 'Last 7 days' : 'Son 7 gün'}</option>
                <option value="30d">{lang === 'en' ? 'Last 30 days' : 'Son 30 gün'}</option>
                <option value="90d">{lang === 'en' ? 'Last 90 days' : 'Son 90 gün'}</option>
              </select>
              <select
                aria-label={lang === 'en' ? 'Source' : 'Kaynak'}
                value={filter.source}
                onChange={(e) => setFilter((f) => ({ ...f, source: e.target.value as InsightFilterState['source'] }))}
                className="min-h-10 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin text-xs"
              >
                <option value="all">{lang === 'en' ? 'All sources' : 'Tüm kaynaklar'}</option>
                <option value="cloudchess">CloudChess</option>
                <option value="bot">Maia</option>
                <option value="lichess">Lichess</option>
                <option value="chesscom">Chess.com</option>
                <option value="pgn">PGN</option>
              </select>
              <select
                aria-label={lang === 'en' ? 'Color' : 'Renk'}
                value={filter.color}
                onChange={(e) => setFilter((f) => ({ ...f, color: e.target.value as InsightFilterState['color'] }))}
                className="min-h-10 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin text-xs"
              >
                <option value="all">{lang === 'en' ? 'Both colors' : 'Her iki renk'}</option>
                <option value="w">{t('lobby.white')}</option>
                <option value="b">{t('lobby.black')}</option>
              </select>
              <select
                aria-label={lang === 'en' ? 'Time control' : 'Tempo'}
                value={filter.speed}
                onChange={(e) => setFilter((f) => ({ ...f, speed: e.target.value as InsightSpeedFilter }))}
                className="min-h-10 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi text-metin text-xs"
              >
                <option value="all">{lang === 'en' ? 'All speeds' : 'Tüm tempolar'}</option>
                <option value="bullet">Bullet</option>
                <option value="blitz">Blitz</option>
                <option value="rapid">Rapid</option>
                <option value="classical">{lang === 'en' ? 'Classical' : 'Klasik'}</option>
              </select>
              {hasFilter && (
                <button
                  type="button"
                  onClick={() => setFilter(DEFAULT_INSIGHT_FILTER)}
                  className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin text-xs font-semibold"
                >
                  {lang === 'en' ? 'Reset' : 'Sıfırla'}
                </button>
              )}
            </div>

            {departures && <CoachCard report={insights} games={gameById} period={filter.dateRange} departures={departures} motif={motifTitle} />}
            {!!departures?.length && <details className="kart p-3">
              <summary className="cursor-pointer font-bold">{uiText('İlk kurs sapmaları', 'First course deviations')} · {departures.length}</summary>
              <div className="space-y-2 max-h-96 overflow-auto">
                {departures.map(d => <div key={d.gameId}>
                  <p className="ust-etiket mt-2">{d.date} · {gameById.get(d.gameId)?.whiteName} – {gameById.get(d.gameId)?.blackName}</p>
                  <CourseDeparture item={d} open={onOpenOpeningCourse} />
                </div>)}
              </div>
            </details>}

            <section hidden={report !== 'overview'} className="space-y-4">
            {insights.deepAnalyzedGames > 0 && (
              <RetryPositions
                key={`${ownerId}-${retryLaunchMode}`}
                owner={ownerId}
                initialActive={retryOpen}
                initialMode={retryLaunchMode}
                hideColorFilter
                onPlayFromFen={onPlayFromFen}
                analyze={(target) => {
                  const rec = target.gameId ? gameById.get(target.gameId) : undefined;
                  if (target.pgn || rec?.pgn) {
                    onAnalyzeGame({
                      id: target.gameId ?? rec?.id,
                      pgn: target.pgn ?? rec?.pgn ?? '',
                      initialFen: target.initialFen ?? rec?.initialFen,
                      userColor: target.color,
                      whiteName: target.whiteName ?? rec?.whiteName,
                      blackName: target.blackName ?? rec?.blackName,
                      result: target.result ?? rec?.result,
                      openingLabel: rec?.opening,
                      initialPly: target.initialPly,
                      autoAnalyze: false,
                    }, true);
                  } else {
                    onAnalyzeGame({ pgn: '', initialFen: target.fen, userColor: target.color }, true);
                  }
                }}
                games={gameById}
                motif={motifTitle}
                train={onStartThemedPuzzles}
              />
            )}
            {(insights.unanalyzedGames > 0 || batchProgress) && (
              <div className="kart p-3.5 border-safran/50 bg-safran/10 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-metin space-y-0.5">
                    <div>
                      <strong>{insights.unanalyzedGames}</strong> {t('insights.unanalyzedBanner')}
                    </div>
                    {insights.evalSummaryGames > 0 && (
                      <div className="text-[11px] text-metin-soluk">
                        {lang === 'en'
                          ? `${insights.evalSummaryGames} imported Lichess eval game(s) can be upgraded to Stockfish deep analysis for tactical motifs & drills.`
                          : `${insights.evalSummaryGames} Lichess eval maçı taktik motifler ve alıştırmalar için Stockfish derin analizine yükseltilebilir.`}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {batchProgress ? (
                      <button
                        type="button"
                        onClick={() => batchAbortRef.current?.abort()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-tehlike text-tehlike-ustu font-bold hover:opacity-95"
                      >
                        <Square className="w-3 h-3" /> {lang === 'en' ? 'Cancel' : 'Durdur'}
                      </button>
                    ) : (
                      <>
                        {pendingDeepGames.length > 0 && (
                          <button
                            type="button"
                            onClick={() => void startBatchDeepAnalysis()}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-safran text-safran-ustu font-bold hover:opacity-95"
                          >
                            <Play className="w-3 h-3" />{' '}
                            {lang === 'en'
                              ? `Deep analyze (${Math.min(15, pendingDeepGames.length)})`
                              : `Derin analiz (${Math.min(15, pendingDeepGames.length)})`}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={onOpenImport}
                          className="px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-metin font-semibold"
                        >
                          {t('insights.batchAnalyzeCta')}
                        </button>
                      </>
                    )}
                  </div>
                </div>
                {batchProgress && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-mono text-[11px] text-metin-soluk">
                      <span className="truncate">
                        {lang === 'en' ? 'Analyzing' : 'Analiz ediliyor'}: {batchProgress.currentLabel || '…'}
                      </span>
                      <span>
                        {batchProgress.done}/{batchProgress.total}
                      </span>
                    </div>
                    <progress
                      className="w-full h-1.5 accent-safran"
                      max={Math.max(1, batchProgress.total)}
                      value={batchProgress.done}
                    />
                  </div>
                )}
              </div>
            )}

            {/* KPI Kartlari */}
            <div className="kpi-strip grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="kart p-3.5 space-y-1">
                <div className="text-[11px] text-metin-soluk">{t('insights.kpiTotalGames')}</div>
                <div className="text-xl font-extrabold font-mono text-metin tabular">
                  {insights.totalGames}
                </div>
              </div>
              <div className="kart p-3.5 space-y-1">
                <div className="text-[11px] text-metin-soluk">{t('insights.kpiAnalyzed')}</div>
                <div className="text-xl font-extrabold font-mono text-ana tabular">
                  {insights.deepAnalyzedGames}
                  {insights.analyzedGames > insights.deepAnalyzedGames && (
                    <span className="text-[11px] font-normal text-metin-soluk ml-1">
                      (+{insights.analyzedGames - insights.deepAnalyzedGames})
                    </span>
                  )}
                </div>
              </div>
              <div className="kart p-3.5 space-y-1">
                <div className="text-[11px] text-metin-soluk">{t('insights.kpiAvgAccuracy')}</div>
                <div className="text-xl font-extrabold font-mono text-metin tabular">
                  {insights.avgAccuracy !== null ? percent(insights.avgAccuracy) : '—'}
                </div>
              </div>
              <div className="kart p-3.5 space-y-1">
                <div className="text-[11px] text-metin-soluk">{t('insights.kpiTimeTrouble')}</div>
                <div className="text-xl font-extrabold font-mono text-safran tabular">
                  {insights.timePressure.multiplier !== null ? `${insights.timePressure.multiplier}x` : '—'}
                </div>
              </div>
            </div>

            {/* Trend + Evre Bazli Dogruluk */}
            <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-3">
              <div className="kart p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-metin">
                    <TrendingUp className="w-4 h-4 text-ana" />
                    <span>{t('insights.trendTitle')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-mono text-metin-soluk">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-0.5 bg-safran inline-block" />
                      {lang === 'en' ? '5g avg' : '5m ort'}
                    </span>
                    <span>
                      {sparkline
                        ? sparkline.totalCount > sparkline.coords.length
                          ? `${sparkline.coords.length}/${sparkline.totalCount}`
                          : `${sparkline.totalCount}`
                        : '0'}
                    </span>
                  </div>
                </div>

                {sparkline ? (
                  <div className="space-y-1.5">
                    <svg
                      viewBox={`0 0 ${sparkline.w} ${sparkline.h}`}
                      className="w-full h-28 bg-zemin rounded-xl border border-cizgi p-1 overflow-visible"
                      role="img"
                      aria-label={t('insights.trendTitle')}
                    >
                      <line
                        x1="14"
                        x2={sparkline.w - 14}
                        y1={sparkline.h - 14 - 0.8 * (sparkline.h - 28)}
                        y2={sparkline.h - 14 - 0.8 * (sparkline.h - 28)}
                        stroke="currentColor"
                        strokeOpacity="0.12"
                        strokeDasharray="3 3"
                      />
                      <polyline
                        fill="none"
                        stroke="var(--ink-green)"
                        strokeOpacity="0.45"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={sparkline.polyline}
                      />
                      {sparkline.coords.length >= 3 && (
                        <polyline
                          fill="none"
                          stroke="var(--ink-gold)"
                          strokeWidth="2.4"
                          strokeLinejoin="round"
                          strokeLinecap="round"
                          points={sparkline.maPolyline}
                        />
                      )}
                      {sparkline.coords.map((c) => {
                        const rec = gameById.get(c.point.gameId);
                        return (
                          <circle
                            key={c.point.gameId}
                            cx={c.x}
                            cy={c.y}
                            r="3.5"
                            fill="var(--ink-green)"
                            className="cursor-pointer hover:opacity-80"
                            onClick={() => {
                              if (!rec) return;
                              onAnalyzeGame({
                                id: rec.id,
                                userColor: rec.userColor,
                                pgn: rec.pgn,
                                initialFen: rec.initialFen,
                                result: rec.result,
                                whiteName: rec.whiteName,
                                blackName: rec.blackName,
                                openingLabel: rec.opening,
                                autoAnalyze: !rec.analysisSummary || (rec.analysisSummary.depth ?? 0) === 0,
                              });
                            }}
                          >
                            <title>{`${percent(c.point.accuracy)} (5g: ${percent(c.point.movingAvg5 ?? c.point.accuracy)}) • ${c.point.opening || c.point.date.slice(0, 10)}`}</title>
                          </circle>
                        );
                      })}
                    </svg>
                    <p className="text-[11px] text-metin-soluk">{t('insights.trendHint')}</p>
                  </div>
                ) : (
                  <p className="text-xs text-metin-soluk py-4 text-center">
                    {t('insights.needAnalyzedGames')}
                  </p>
                )}
              </div>

              <div className="kart p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-metin">{t('insights.phaseTitle')}</span>
                  {insights.weakestPhase && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-safran/15 border border-safran/40 text-safran">
                      {t('insights.focusLabel')}: {phaseLabel(insights.weakestPhase)}
                    </span>
                  )}
                </div>
                <div className="space-y-2.5 text-xs">
                  {(['opening', 'middlegame', 'endgame'] as const).map((phase) => {
                    const val = insights.phaseAverages[phase];
                    const isWeakest = insights.weakestPhase === phase;
                    return (
                      <div key={phase} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className={isWeakest ? 'font-bold text-safran' : 'text-metin'}>
                            {phaseLabel(phase)} · {insights.phaseSamples[phase]} {lang==='en'?'games':'maç'}
                          </span>
                          <span className="font-mono font-bold tabular text-metin">
                            {val !== null ? percent(val) : '—'}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-zemin border border-cizgi overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              isWeakest ? 'bg-safran' : 'bg-ana'
                            }`}
                            style={{ width: `${val !== null ? Math.max(4, Math.min(100, val)) : 0}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {insights.weakestPhase && (
                  <div className="space-y-1.5">
                    <button className="w-full min-h-10 bg-ana/10 rounded-xl p-2 text-ana font-semibold text-xs"
                      onClick={()=>onStartThemedPuzzles(insights.weakestPhase!)}>
                      {lang==='en'?'Practice this phase':'Bu evreyi çalış'} · {phaseLabel(insights.weakestPhase)} →
                    </button>
                    {insights.weakestPhase === 'opening' && onOpenOpenings && (
                      <button type="button" className="w-full min-h-10 bg-zemin border border-cizgi hover:border-ana/50 rounded-xl p-2 text-metin font-semibold text-xs transition-colors"
                        onClick={onOpenOpenings}>
                        {lang==='en'?'Open opening repertoire':'Açılış repertuvarına git'} →
                      </button>
                    )}
                    {insights.weakestPhase === 'endgame' && onOpenLessons && (
                      <button type="button" className="w-full min-h-10 bg-zemin border border-cizgi hover:border-ana/50 rounded-xl p-2 text-metin font-semibold text-xs transition-colors"
                        onClick={()=>onOpenLessons('endgame')}>
                        {lang==='en'?'Open endgame lessons':'Oyunsonu derslerine git'} →
                      </button>
                    )}
                    {insights.weakestPhase === 'middlegame' && onOpenLessons && (
                      <button type="button" className="w-full min-h-10 bg-zemin border border-cizgi hover:border-ana/50 rounded-xl p-2 text-metin font-semibold text-xs transition-colors"
                        onClick={()=>onOpenLessons('positional')}>
                        {lang==='en'?'Study positional plans':'Konumsal plan derslerini çalış'} →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Aimchess Düzeyi Performans Sütunları */}
            {(insights.advantageConversion.opportunities > 0 ||
              insights.resourcefulness.opportunities > 0 ||
              insights.pieceAccuracy.some((p) => p.moves > 0) ||
              insights.timeBehavior.hasData ||
              insights.terminationSplit.hasData ||
              insights.opponentBands.hasData ||
              insights.tilt.hasData) && (
              <div className="space-y-3">
                {/* Üst Satır: Avantaj Dönüştürme, Savunma Direnci, Dürtüsel vs Zaman Sıkışması & Tilt */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setExpandedKpi((k) => (k === 'adv' ? null : 'adv'))}
                    className={`kart p-3.5 space-y-1 text-left transition-colors ${
                      expandedKpi === 'adv' ? 'border-ana' : 'hover:border-ana/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-metin-soluk">
                      <span>{lang === 'en' ? 'Advantage conversion (+3.0)' : 'Avantaj dönüştürme (+3.0)'}</span>
                      {insights.advantageConversion.lowSample && (
                        <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-[9px] font-mono">
                          n&lt;5
                        </span>
                      )}
                    </div>
                    <div className="text-xl font-extrabold font-mono text-ana tabular">
                      {insights.advantageConversion.rate !== null
                        ? percent(insights.advantageConversion.rate)
                        : '—'}
                    </div>
                    <div className="text-[10px] text-metin-soluk font-mono">
                      {insights.advantageConversion.converted}/{insights.advantageConversion.opportunities}{' '}
                      {lang === 'en' ? 'winning games' : 'kazanç maç'}
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedKpi((k) => (k === 'res' ? null : 'res'))}
                    className={`kart p-3.5 space-y-1 text-left transition-colors ${
                      expandedKpi === 'res' ? 'border-safran' : 'hover:border-safran/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-metin-soluk">
                      <span>{lang === 'en' ? 'Resourcefulness (−3.0)' : 'Savunma direnci (−3.0)'}</span>
                      {insights.resourcefulness.lowSample && (
                        <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-[9px] font-mono">
                          n&lt;5
                        </span>
                      )}
                    </div>
                    <div className="text-xl font-extrabold font-mono text-safran tabular">
                      {insights.resourcefulness.rate !== null
                        ? percent(insights.resourcefulness.rate)
                        : '—'}
                    </div>
                    <div className="text-[10px] text-metin-soluk font-mono">
                      {insights.resourcefulness.saved}/{insights.resourcefulness.opportunities}{' '}
                      {lang === 'en' ? 'saved (W/D)' : 'kurtarılan'}
                    </div>
                  </button>

                  <div className="kart p-3.5 space-y-1">
                    <div className="text-[11px] text-metin-soluk">
                      {lang === 'en' ? 'Impulsive vs Time trouble' : 'Dürtüsel vs Zaman sıkışması'}
                    </div>
                    <div className="text-sm font-extrabold font-mono text-metin tabular flex items-baseline gap-2">
                      <span className="text-tehlike">{insights.timeBehavior.fastMistakes}</span>
                      <span className="text-[10px] text-metin-soluk font-sans">≤5s</span>
                      <span className="text-cizgi">/</span>
                      <span className="text-safran">{insights.timeBehavior.lowClockMistakes}</span>
                      <span className="text-[10px] text-metin-soluk font-sans">≤10%</span>
                    </div>
                    {insights.timeBehavior.phaseTimePct && (
                      <div className="text-[10px] text-metin-soluk font-mono">
                        {lang === 'en' ? 'Time' : 'Süre'}: {insights.timeBehavior.phaseTimePct[0]}% /{' '}
                        {insights.timeBehavior.phaseTimePct[1]}% / {insights.timeBehavior.phaseTimePct[2]}%
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedKpi((k) => (k === 'tilt' ? null : 'tilt'))}
                    className={`kart p-3.5 space-y-1 text-left transition-colors ${
                      expandedKpi === 'tilt' ? 'border-ana' : 'hover:border-ana/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] text-metin-soluk">
                      <span>{lang === 'en' ? 'Tilt impact (30m session)' : 'Tilt etkisi (30 dk oturum)'}</span>
                      {insights.tilt.lowSample && (
                        <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-[9px] font-mono">
                          n&lt;5
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-extrabold font-mono tabular flex items-baseline gap-2">
                      <span className="text-ana">
                        {insights.tilt.normalScoreRate !== null ? percent(insights.tilt.normalScoreRate) : '—'}
                      </span>
                      <span className="text-[10px] text-metin-soluk">→</span>
                      <span
                        className={
                          !insights.tilt.lowSample &&
                          insights.tilt.afterLossScoreRate !== null &&
                          insights.tilt.normalScoreRate !== null &&
                          insights.tilt.afterLossScoreRate < insights.tilt.normalScoreRate - 8
                            ? 'text-tehlike'
                            : 'text-metin'
                        }
                      >
                        {insights.tilt.afterLossScoreRate !== null ? percent(insights.tilt.afterLossScoreRate) : '—'}
                      </span>
                    </div>
                    <div className="text-[10px] text-metin-soluk">
                      {insights.tilt.afterStreakGames > 0 && insights.tilt.afterStreakScoreRate !== null
                        ? lang === 'en'
                          ? `After 2+ losses: ${percent(insights.tilt.afterStreakScoreRate)} (${insights.tilt.afterStreakGames}g)`
                          : `2+ kayıp sonrası: ${percent(insights.tilt.afterStreakScoreRate)} (${insights.tilt.afterStreakGames} maç)`
                        : lang === 'en'
                          ? `${insights.tilt.afterLossGames} games after a loss`
                          : `Kayıp sonrası ${insights.tilt.afterLossGames} maç`}
                    </div>
                  </button>
                </div>

                {expandedKpi && (() => {
                  const ids =
                    expandedKpi === 'adv'
                      ? insights.advantageConversion.sampleGameIds ?? []
                      : expandedKpi === 'res'
                        ? insights.resourcefulness.sampleGameIds ?? []
                        : insights.tilt.sampleGameIds ?? [];
                  const heading =
                    expandedKpi === 'adv'
                      ? lang === 'en'
                        ? 'Unconverted +3.0 games'
                        : 'Dönüştürülemeyen +3.0 maçlar'
                      : expandedKpi === 'res'
                        ? lang === 'en'
                          ? 'Games from −3.0 positions'
                          : '−3.0 geriden oynanan maçlar'
                        : lang === 'en'
                          ? 'Games played right after a loss (≤30m)'
                          : 'Kayıp sonrası 30 dk içinde oynanan maçlar';
                  return (
                    <div className="kart p-3 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-metin">{heading}</span>
                        <button
                          type="button"
                          onClick={() => setExpandedKpi(null)}
                          className="text-[11px] text-metin-soluk hover:text-metin"
                        >
                          {lang === 'en' ? 'Close' : 'Kapat'}
                        </button>
                      </div>
                      {ids.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {ids.map((gid) => {
                            const rec = gameById.get(gid);
                            if (!rec) return null;
                            const opp = rec.userColor === 'w' ? rec.blackName : rec.whiteName;
                            return (
                              <button
                                key={gid}
                                type="button"
                                onClick={() =>
                                  onAnalyzeGame({
                                    id: rec.id,
                                    userColor: rec.userColor,
                                    pgn: rec.pgn,
                                    initialFen: rec.initialFen,
                                    result: rec.result,
                                    whiteName: rec.whiteName,
                                    blackName: rec.blackName,
                                    openingLabel: rec.opening,
                                    autoAnalyze: !rec.analysisSummary || (rec.analysisSummary.depth ?? 0) === 0,
                                  })
                                }
                                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-zemin border border-cizgi hover:border-ana/50 text-left text-[11px]"
                              >
                                <span className="truncate text-metin">
                                  vs {opp || '?'} · <span className="font-mono">{rec.result}</span>
                                </span>
                                <span className="font-mono text-metin-soluk shrink-0">
                                  {rec.date.slice(0, 10)} →
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[11px] text-metin-soluk">
                          {lang === 'en' ? 'No sample games in this filter.' : 'Bu filtrede örnek maç yok.'}
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* Alt Satır: Taş Bazlı Doğruluk + Bitiriş & Rakip Puan Bandı */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
                  {insights.pieceAccuracy.some((p) => p.moves > 0) && (
                    <div className="kart p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-metin">
                          {lang === 'en' ? 'Piece accuracy & errors' : 'Taş bazlı doğruluk ve hata'}
                        </span>
                        {insights.weakestPiece && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-safran/15 border border-safran/40 text-safran">
                            {lang === 'en' ? 'Focus' : 'Odak'}:{' '}
                            {lang === 'en'
                              ? PIECE_LABELS[insights.weakestPiece].en
                              : PIECE_LABELS[insights.weakestPiece].tr}
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {insights.pieceAccuracy.map((item) => {
                          const isWeak = insights.weakestPiece === item.piece;
                          return (
                            <div
                              key={item.piece}
                              className={`p-2 rounded-xl border ${
                                isWeak ? 'bg-safran/10 border-safran/40' : 'bg-zemin border-cizgi'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-metin">
                                  {lang === 'en' ? PIECE_LABELS[item.piece].en : PIECE_LABELS[item.piece].tr}
                                </span>
                                <span className="font-mono font-bold text-ana">
                                  {item.accuracy !== null ? percent(item.accuracy) : '—'}
                                </span>
                              </div>
                              <div className="text-[10px] font-mono text-metin-soluk mt-0.5">
                                {item.moves} {lang === 'en' ? 'moves' : 'hamle'} · {item.errors}{' '}
                                {lang === 'en' ? 'err' : 'hata'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {(insights.terminationSplit.hasData || insights.opponentBands.hasData) && (
                    <div className="kart p-4 space-y-3">
                      {insights.terminationSplit.hasData && (
                        <div className="space-y-1.5">
                          <div className="font-bold text-metin">
                            {lang === 'en' ? 'How games end' : 'Bitiriş dağılımı'}
                          </div>
                          <div className="grid grid-cols-4 gap-1.5 text-center">
                            {([
                              ['checkmate', lang === 'en' ? 'Mate' : 'Mat'],
                              ['resign', lang === 'en' ? 'Resign' : 'Terk'],
                              ['timeout', lang === 'en' ? 'Time' : 'Süre'],
                              ['draw', lang === 'en' ? 'Draw' : 'Berabere'],
                            ] as const).map(([key, label]) => {
                              const b = insights.terminationSplit[key];
                              return (
                                <div key={key} className="p-2 rounded-lg bg-zemin border border-cizgi">
                                  <div className="text-[10px] text-metin-soluk">{label}</div>
                                  <div className="font-mono font-bold text-sm text-metin">{b.total}</div>
                                  {key !== 'draw' && b.total > 0 && (
                                    <div className="text-[9px] font-mono text-metin-soluk">
                                      <span className="text-ana">{b.wins}W</span> /{' '}
                                      <span className="text-tehlike">{b.losses}L</span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {insights.opponentBands.hasData && (
                        <div className="space-y-1.5">
                          <div className="font-bold text-metin">
                            {lang === 'en' ? 'By opponent rating' : 'Rakip puan bandına göre'}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            {([
                              ['lower', lang === 'en' ? 'Lower (<-75)' : 'Düşük (<-75)'],
                              ['equal', lang === 'en' ? 'Similar (±75)' : 'Denk (±75)'],
                              ['higher', lang === 'en' ? 'Higher (>+75)' : 'Yüksek (>+75)'],
                            ] as const).map(([key, label]) => {
                              const b = insights.opponentBands[key];
                              return (
                                <div key={key} className="p-2 rounded-lg bg-zemin border border-cizgi">
                                  <div className="text-[10px] text-metin-soluk truncate">{label}</div>
                                  <div className="font-mono font-bold text-sm text-ana">
                                    {b.scoreRate !== null ? percent(b.scoreRate) : '—'}
                                  </div>
                                  <div className="text-[9px] font-mono text-metin-soluk">
                                    {b.games} {lang === 'en' ? 'g' : 'm'}
                                    {b.avgAccuracy !== null ? ` · ${percent(b.avgAccuracy)}` : ''}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            </section>
            <section hidden={report !== 'patterns'} className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-3">
              <div className="kart p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-metin">
                  <Target className="w-4 h-4 text-safran" />
                  <span>{t('insights.blindSpotsTitle')}</span>
                </div>

                {insights.topMistakeMotifs.length > 0 ? (
                  <div className="space-y-2">
                    {insights.topMistakeMotifs.slice(0, 6).map((spot) => (
                      <div
                        key={spot.motif}
                        className="p-2.5 rounded-xl bg-zemin border border-cizgi flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="font-bold text-metin flex items-center gap-2">
                            <span>{motifTitle(spot.motif)}</span>
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-tehlike/15 text-tehlike">
                              {spot.count}x
                            </span>
                          </div>
                          <div className="text-[11px] text-metin-soluk">
                            {t('insights.avgLoss')}: {percent(spot.avgWinDrop)} win
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {spot.samplePgn && (
                            <button
                              type="button"
                              onClick={() =>
                                onAnalyzeGame({
                                  id: spot.sampleGameId,
                                  result: gameById.get(spot.sampleGameId || '')?.result,
                                  userColor: gameById.get(spot.sampleGameId || '')?.userColor,
                                  pgn: spot.samplePgn || '',
                                  initialFen: spot.sampleFen,
                                  whiteName: spot.sampleWhiteName,
                                  blackName: spot.sampleBlackName,
                                  openingLabel: spot.sampleOpening,
                                  initialPly: spot.samplePly,
                                  autoAnalyze: !(gameById.get(spot.sampleGameId || '')?.analysisSummary && (gameById.get(spot.sampleGameId || '')?.analysisSummary?.depth ?? 0) > 0),
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-[11px] text-metin-soluk hover:text-metin"
                            >
                              {t('insights.inspectSample')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onStartThemedPuzzles(spot.puzzleTheme)}
                            className="px-2.5 py-1.5 rounded-lg bg-safran/20 border border-safran/50 text-safran font-semibold text-[11px] hover:bg-safran/30 transition-colors"
                          >
                            {t('insights.practiceThemeCta')} →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-metin-soluk py-3">{t('insights.noBlindSpots')}</p>
                )}
              </div>

              <div className="kart p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-metin">
                  <Clock className="w-4 h-4 text-ana" />
                  <span>{t('insights.timePressureTitle')}</span>
                </div>

                {insights.timePressure.hasData ? (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-xl bg-zemin border border-cizgi space-y-0.5">
                        <div className="text-[10px] text-metin-soluk">
                          {t('insights.normalClockLabel')}
                        </div>
                        <div className="text-lg font-extrabold font-mono text-metin">
                          {insights.timePressure.normalMoves ? percent(insights.timePressure.normalRate) : '—'}
                        </div>
                        <div className="text-[10px] font-mono text-metin-soluk">
                          {insights.timePressure.normalMistakes}/{insights.timePressure.normalMoves}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-xl bg-safran/10 border border-safran/40 space-y-0.5">
                        <div className="text-[10px] text-safran font-semibold">
                          {t('insights.lowClockLabel')}
                        </div>
                        <div className="text-lg font-extrabold font-mono text-safran">
                          {insights.timePressure.lowClockMoves ? percent(insights.timePressure.lowClockRate) : '—'}
                        </div>
                        <div className="text-[10px] font-mono text-metin-soluk">
                          {insights.timePressure.lowClockMistakes}/{insights.timePressure.lowClockMoves}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11px] text-metin-soluk leading-relaxed">
                      {insights.timePressure.multiplier === null
                        ? (lang === 'en' ? 'Not enough data for a reliable comparison.' : 'Güvenilir bir karşılaştırma için yeterli veri yok.')
                        : lang === 'en'
                        ? `Under time trouble (≤10% of base clock, max 30s), your mistake rate is ${insights.timePressure.multiplier}x compared to normal clock situations.`
                        : `Zaman sıkışmasında (temel sürenin ≤%10’u, en fazla 30 sn) hata oranın normal süreye göre ${insights.timePressure.multiplier}x seviyesinde.`}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-metin-soluk leading-relaxed">
                    {t('insights.noClockData')}
                  </p>
                )}
              </div>
            </div>

            {/* En Parlak & Harika Anlar + Hamle Sınıfları Dağılımı */}
            {(insights.analyzedGames > 0 || insights.totalClassifiedMoves > 0) && (
              <div className="grid grid-cols-1 lg:grid-cols-[1.25fr_1fr] gap-3">
                <div className="kart p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-metin">
                      <Sparkles className="w-4 h-4 text-ana" />
                      <span>
                        {lang === 'en' ? 'Brilliant & Great moments' : 'Parlak ve Harika anların'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-mono tabular">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ana/10 border border-ana/35 text-ana font-bold">
                        <MoveBadge classification="Brilliant" size="xs" /> {insights.brilliantCount}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-yuzey-2 border border-cizgi text-metin font-bold">
                        <MoveBadge classification="Great" size="xs" /> {insights.greatCount}
                      </span>
                    </div>
                  </div>

                  {insights.bestMoments.length > 0 ? (
                    <div className="space-y-2">
                      {insights.bestMoments.slice(0, 6).map((item) => (
                        <div
                          key={`${item.gameId}-${item.ply}`}
                          className="p-2.5 rounded-xl bg-zemin border border-cizgi flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-1.5 font-bold text-metin">
                              <MoveBadge classification={item.classification} size="xs" />
                              <span className="font-mono">{item.san}</span>
                              {item.opening && (
                                <span className="text-[10px] font-normal text-metin-soluk truncate">
                                  · {item.opening}
                                </span>
                              )}
                            </div>
                            {(item.textTr || item.textEn) && (
                              <p className="text-[11px] text-metin-soluk leading-snug line-clamp-2">
                                {lang === 'en' ? item.textEn || item.textTr : item.textTr || item.textEn}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onAnalyzeGame({
                                id: item.gameId,
                                result: gameById.get(item.gameId)?.result,
                                userColor: gameById.get(item.gameId)?.userColor,
                                pgn: item.pgn,
                                initialFen: item.initialFen,
                                whiteName: item.whiteName,
                                blackName: item.blackName,
                                openingLabel: item.opening,
                                initialPly: item.ply,
                                autoAnalyze: !(gameById.get(item.gameId)?.analysisSummary && (gameById.get(item.gameId)?.analysisSummary?.depth ?? 0) > 0),
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-[11px] font-semibold text-ana shrink-0"
                          >
                            {lang === 'en' ? 'Review' : 'Analizde aç'} →
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-metin-soluk py-2">
                      {lang === 'en'
                        ? 'Re-analyze games to collect Brilliant and Great move explanations here.'
                        : 'Yeni analizlerde bulduğun Parlak ve Harika hamlelerin açıklamaları burada listelenir.'}
                    </p>
                  )}
                </div>

                {insights.totalClassifiedMoves > 0 && (
                  <div className="kart p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-metin">
                        {lang === 'en' ? 'Move classification breakdown' : 'Hamle sınıfları dağılımı'}
                      </span>
                      <span className="font-mono text-[10px] text-metin-soluk tabular">
                        {insights.totalClassifiedMoves} {lang === 'en' ? 'moves' : 'hamle'}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-[11px]">
                      {MOVE_CLASSES.map((cls) => {
                        const count = insights.classTotals[cls] ?? 0;
                        const pct = insights.totalClassifiedMoves
                          ? Math.round((count / insights.totalClassifiedMoves) * 100)
                          : 0;
                        return (
                          <div key={cls} className="grid grid-cols-[120px_1fr_54px] items-center gap-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <MoveBadge classification={cls} size="xs" showLabel />
                            </div>
                            <div className="h-2 rounded-full bg-zemin border border-cizgi overflow-hidden">
                              <div
                                className={`h-full ${
                                  cls === 'Brilliant' || cls === 'Best' || cls === 'Great'
                                    ? 'bg-ana'
                                    : cls === 'Blunder' || cls === 'Miss'
                                      ? 'bg-tehlike'
                                      : cls === 'Mistake' || cls === 'Inaccuracy'
                                        ? 'bg-safran'
                                        : 'bg-metin-soluk/45'
                                }`}
                                style={{ width: `${count > 0 ? Math.max(3, pct) : 0}%` }}
                              />
                            </div>
                            <span className="font-mono text-[10px] text-metin-soluk text-right tabular">
                              {count} ({pct}%)
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            </section>
            <section hidden={report !== 'openings'}>
            <div className="kart p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-metin">{t('insights.openingsTitle')}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={lang === 'en' ? 'Sort openings' : 'Açılış sıralama'}
                    value={openingSort}
                    onChange={(e) => setOpeningSort(e.target.value as OpeningSortMode)}
                    className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
                  >
                    <option value="games">{lang === 'en' ? 'Most played' : 'En çok oynanan'}</option>
                    <option value="worst_score">{lang === 'en' ? 'Lowest score' : 'En düşük skor'}</option>
                    <option value="worst_acc">{lang === 'en' ? 'Lowest accuracy' : 'En düşük doğruluk'}</option>
                    <option value="exit_eval">{lang === 'en' ? 'Worst opening exit' : 'En kötü çıkış eval'}</option>
                  </select>
                  <div className="inline-flex p-0.5 rounded-lg bg-zemin border border-cizgi text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setOpeningSide('w');
                        setExpandedOpeningKey(null);
                      }}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        openingSide === 'w' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk'
                      }`}
                    >
                      {t('lobby.white')} ({insights.openingsWhite.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpeningSide('b');
                        setExpandedOpeningKey(null);
                      }}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        openingSide === 'b' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk'
                      }`}
                    >
                      {t('lobby.black')} ({insights.openingsBlack.length})
                    </button>
                  </div>
                </div>
              </div>

              {openingList.length > 0 ? (
                <div className="space-y-2">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-cizgi text-[11px] text-metin-soluk">
                          <th className="py-1.5 pr-2 font-medium">{t('insights.openingCol')}</th>
                          <th className="py-1.5 px-2 font-medium text-right">{t('insights.gamesCol')}</th>
                          <th className="py-1.5 px-2 font-medium text-right">W/D/L</th>
                          <th className="py-1.5 px-2 font-medium text-right">{t('insights.scoreCol')}</th>
                          <th className="py-1.5 px-2 font-medium text-right">{t('analysis.accuracyShort')}</th>
                          <th className="py-1.5 pl-2 font-medium text-right">
                            {lang === 'en' ? 'Exit' : 'Çıkış'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cizgi/60">
                        {(showAllOpenings ? openingList.slice(0, 40) : openingList.slice(0, 18)).map((op) => {
                          const rowKey = `${op.eco}-${op.name}`;
                          const isExpanded = expandedOpeningKey === rowKey;
                          const exitPawns =
                            op.avgOpeningExitCp !== null
                              ? `${op.avgOpeningExitCp >= 0 ? '+' : ''}${(op.avgOpeningExitCp / 100).toFixed(1)}`
                              : '—';
                          return (
                            <Fragment key={rowKey}>
                              <tr
                                className="hover:bg-yuzey-2/60 transition-colors cursor-pointer"
                                onClick={() =>
                                  setExpandedOpeningKey((prev) => (prev === rowKey ? null : rowKey))
                                }
                              >
                                <td className="py-2 pr-2 font-medium text-metin">
                                  {op.eco ? (
                                    <span className="font-mono text-[10px] text-safran mr-1.5">
                                      {op.eco}
                                    </span>
                                  ) : null}
                                  <span>{op.name}</span>
                                </td>
                                <td className="py-2 px-2 text-right font-mono">{op.games}</td>
                                <td className="py-2 px-2 text-right font-mono text-[11px] text-metin-soluk">
                                  {op.wins}/{op.draws}/{op.losses}
                                </td>
                                <td className="py-2 px-2 text-right font-mono font-bold text-ana">
                                  {percent(op.winRate)}
                                </td>
                                <td className="py-2 px-2 text-right font-mono text-metin-soluk">
                                  {op.avgAccuracy !== null ? percent(op.avgAccuracy) : '—'}
                                </td>
                                <td
                                  className={`py-2 pl-2 text-right font-mono text-[11px] ${
                                    op.avgOpeningExitCp === null
                                      ? 'text-metin-soluk'
                                      : op.avgOpeningExitCp >= 50
                                        ? 'text-ana'
                                        : op.avgOpeningExitCp <= -50
                                          ? 'text-tehlike'
                                          : 'text-metin-soluk'
                                  }`}
                                >
                                  {exitPawns}
                                </td>
                              </tr>
                              {isExpanded && (
                                <tr key={`${rowKey}-games`} className="bg-zemin/80">
                                  <td colSpan={6} className="p-2.5">
                                    <div className="space-y-1.5">
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="text-[11px] font-semibold text-metin-soluk">
                                          {lang === 'en'
                                            ? `Games in ${op.name} (${op.gameIds.length})`
                                            : `${op.name} maçların (${op.gameIds.length})`}
                                        </div>
                                        {onOpenOpeningCourse && (() => {
                                          const matchedCourseId = matchCourseIdByOpeningName(op.name);
                                          if (!matchedCourseId) return null;
                                          return (
                                            <button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                onOpenOpeningCourse(matchedCourseId);
                                              }}
                                              className="inline-flex items-center gap-1 rounded-full border border-ana/30 bg-ana/10 px-2.5 py-0.5 text-[11px] font-semibold text-ana hover:bg-ana/15 transition-colors cursor-pointer"
                                            >
                                              {uiText('Kursu çalış →', 'Study course →')}
                                            </button>
                                          );
                                        })()}
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                        {op.gameIds.slice(0, 8).map((gid) => {
                                          const rec = gameById.get(gid);
                                          if (!rec) return null;
                                          const opp = rec.userColor === 'w' ? rec.blackName : rec.whiteName;
                                          const acc =
                                            rec.userColor === 'w'
                                              ? (rec.analysisSummary?.whiteAccuracy ?? rec.whiteAccuracy)
                                              : (rec.analysisSummary?.blackAccuracy ?? rec.blackAccuracy);
                                          return (
                                            <button
                                              key={gid}
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                onAnalyzeGame({
                                                  id: rec.id,
                                                  userColor: rec.userColor,
                                                  pgn: rec.pgn,
                                                  initialFen: rec.initialFen,
                                                  result: rec.result,
                                                  whiteName: rec.whiteName,
                                                  blackName: rec.blackName,
                                                  openingLabel: rec.opening,
                                                  autoAnalyze: !rec.analysisSummary,
                                                });
                                              }}
                                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-left text-[11px] transition-colors"
                                            >
                                              <span className="truncate text-metin">
                                                vs {opp || '?'} · <span className="font-mono">{rec.result}</span>
                                              </span>
                                              <span className="font-mono text-metin-soluk shrink-0">
                                                {typeof acc === 'number' ? percent(acc) : rec.date.slice(0, 10)} →
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Fragment>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {openingList.length > 18 && (
                    <button
                      type="button"
                      onClick={() => setShowAllOpenings((v) => !v)}
                      className="text-xs font-semibold text-metin-soluk hover:text-metin"
                    >
                      {showAllOpenings
                        ? lang === 'en'
                          ? 'Show fewer'
                          : 'Daha az göster'
                        : lang === 'en'
                          ? `Show all (${Math.min(40, openingList.length)})`
                          : `Tümünü göster (${Math.min(40, openingList.length)})`}
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-metin-soluk py-2">{t('insights.noOpeningData')}</p>
              )}
              {onOpenOpenings && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onOpenOpenings}
                    className="text-xs font-semibold text-ana hover:underline"
                  >
                    {lang === 'en' ? 'Explore repertoire & openings →' : 'Açılış repertuvarına git →'}
                  </button>
                </div>
              )}
            </div>

            </section>
            <section hidden={report !== 'week'} className="weekly-study space-y-3">
            {/* Harmanlanmış Sakin Çalışma Özeti */}
            <div className="kart p-4 space-y-2.5">
              <div className="text-xs font-bold text-metin">
                {lang === 'en' ? 'Today’s blended study queue' : 'Bugünün harmanlanmış çalışma listesi'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setRetryOpen(true);
                    setRetryLaunchMode(dueMistakesCount > 0 ? 'due' : 'free');
                    setReport('overview');
                  }}
                  className="p-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-left space-y-0.5 transition-colors"
                >
                  <div className="text-[11px] text-metin-soluk">
                    {lang === 'en' ? 'Mistake Coach (FSRS)' : 'Hata Koçu (FSRS)'}
                  </div>
                  <div className="font-mono font-bold text-ana">
                    {dueMistakesCount} {lang === 'en' ? 'due cards' : 'vadesi gelen kart'}
                  </div>
                </button>
                {onOpenOpenings && (
                  <button
                    type="button"
                    onClick={onOpenOpenings}
                    className="p-2.5 rounded-xl bg-zemin border border-cizgi hover:border-ana/50 text-left space-y-0.5 transition-colors"
                  >
                    <div className="text-[11px] text-metin-soluk">
                      {lang === 'en' ? 'Opening Repertoire (FSRS)' : 'Açılış Repertuvarı (FSRS)'}
                    </div>
                    <div className="font-mono font-bold text-ana">
                      {dueRepertoireCount} {lang === 'en' ? 'due moves' : 'vadesi gelen hamle'}
                    </div>
                  </button>
                )}
                {insights.weakestPhase && onOpenLessons && (
                  <button
                    type="button"
                    onClick={() =>
                      insights.weakestPhase === 'opening' && onOpenOpenings
                        ? onOpenOpenings()
                        : onOpenLessons(insights.weakestPhase === 'endgame' ? 'endgame' : 'positional')
                    }
                    className="p-2.5 rounded-xl bg-zemin border border-cizgi hover:border-safran/60 text-left space-y-0.5 transition-colors"
                  >
                    <div className="text-[11px] text-metin-soluk">
                      {lang === 'en' ? 'Weakest phase focus' : 'Zayıf faz dersi'}
                    </div>
                    <div className="font-semibold text-safran">{phaseLabel(insights.weakestPhase)} →</div>
                  </button>
                )}
              </div>
            </div>

            <div className="kart p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-metin">
                  <Flame className="w-4 h-4 text-safran" />
                  <span>{weeklyPlan && !weeklyPlan.personalized
                    ? (lang === 'en' ? '7-Day Starter Puzzle Plan' : '7 Günlük Başlangıç Bulmaca Planı')
                    : t('insights.weeklyPlanTitle')}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setWeeklyPlan(regenerateWeeklyPlan(unfilteredInsights, ownerId))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-[11px] font-medium text-metin-soluk hover:text-metin"
                >
                  <RefreshCw className="w-3 h-3" /> {t('insights.regeneratePlan')}
                </button>
              </div>

              <p className="text-xs text-metin-soluk">
                {lang === 'en' ? 'Only puzzles solved without hints on today’s theme count.' : 'Hedefe yalnızca bugünün temasında ipucu almadan çözdüğün bulmacalar eklenir.'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2">
                {weeklyPlan?.days.map((day) => {
                  const done = day.completedCount >= day.targetCount;
                  const pct = Math.min(100, Math.round((day.completedCount / day.targetCount) * 100));
                  return (
                    <div
                      key={day.dayIndex}
                      className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 text-xs ${
                        done
                          ? 'bg-ana/10 border-ana/50'
                          : 'bg-zemin border-cizgi'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10px] font-mono text-metin-soluk">
                          <span>
                            {lang === 'en' ? `Day ${day.dayIndex + 1}` : `${day.dayIndex + 1}. Gün`}
                          </span>
                          <span>{day.dateIso.slice(5)}</span>
                        </div>
                        <div className="font-bold text-metin truncate">
                          {themeLabelTr(day.theme)}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-mono text-[10px] text-metin-soluk">
                          <span>
                            {day.completedCount}/{day.targetCount}
                          </span>
                          <span>{percent(pct)}</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-yuzey-2 overflow-hidden">
                          <div
                            className="h-full bg-ana transition-all"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartThemedPuzzles(day.theme, day.dateIso)}
                          className="w-full py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-safran/60 text-[11px] font-semibold text-safran flex items-center justify-center gap-1"
                        >
                          <Sparkles className="w-3 h-3" /> {t('insights.studyBtn')}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
