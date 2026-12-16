import { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  FlipHorizontal2,
  KeyRound,
  Plus,
  RotateCcw,
  Settings,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type { PromotionPiece } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { loadOpeningsDict, normFen, type OpeningInfo } from '../hooks/useOpening';
import { cloudAnalysisEnabled } from '../utils/cloudEval';
import { useI18n } from '../i18n';
import {
  deleteRepertoireEntry,
  getAllRepertoire,
  getAllStoredGames,
  putRepertoireEntries,
  putRepertoireEntry,
  type RepertoireEntry,
  type StoredGameRecord,
} from '../storage/idb';
import type { UserSettings } from '../storage/settings';
import {
  getSavedExplorerToken,
  hasExplorerAuth,
  queryLichessExplorer,
  queryMyGamesExplorer,
  queryOfflineEcoMoves,
  saveExplorerToken,
  type ExplorerMoveItem,
  type ExplorerSourceKind,
} from '../utils/openingExplorer';
import {
  createRepertoireEntry,
  importPgnIntoRepertoire,
  reviewSm2Card,
  type Sm2Quality,
} from '../utils/repertoire';
import { isLegalPromotion } from '../utils/chessHelpers';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { PromotionModal } from './PromotionModal';

interface OpeningsRepertoireViewProps {
  settings: UserSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenLichess?: () => void;
}

interface HistoryStep {
  fenBefore: string;
  fenAfter: string;
  san: string;
  uci: string;
  from: Key;
  to: Key;
}

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function OpeningsRepertoireView({
  settings,
  onBack,
  onOpenSettings,
  onOpenLichess,
}: OpeningsRepertoireViewProps) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'explorer' | 'repertoire' | 'review'>('explorer');
  const [flipped, setFlipped] = useState(false);

  // Tahta pozisyon gecmisi (Kasif / Repertuvarim modlari icin)
  const [steps, setSteps] = useState<HistoryStep[]>([]);
  const currentFen = steps.length > 0 ? steps[steps.length - 1].fenAfter : START_FEN;
  const lastMove: [Key, Key] | undefined =
    steps.length > 0 ? [steps[steps.length - 1].from, steps[steps.length - 1].to] : undefined;

  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [ecoDict, setEcoDict] = useState<Record<string, OpeningInfo>>({});
  const [explorerSource, setExplorerSource] = useState<ExplorerSourceKind>(() =>
    cloudAnalysisEnabled() && hasExplorerAuth() ? 'masters' : 'offline_eco'
  );
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMoveItem[]>([]);
  const [explorerOpening, setExplorerOpening] = useState<OpeningInfo | null>(null);
  const [explorerAuthRequired, setExplorerAuthRequired] = useState(false);
  const [explorerLoading, setExplorerLoading] = useState(false);
  const [tokenVersion, setTokenVersion] = useState(0);
  const [patInput, setPatInput] = useState(() => getSavedExplorerToken());
  const [storedGames, setStoredGames] = useState<StoredGameRecord[]>([]);

  // Repertuvar & SM-2
  const [repertoire, setRepertoire] = useState<RepertoireEntry[]>([]);
  const [repColorFilter, setRepColorFilter] = useState<'w' | 'b'>('w');
  const [previewCard, setPreviewCard] = useState<RepertoireEntry | null>(null);
  const [pgnImportText, setPgnImportText] = useState('');
  const [repNotice, setRepNotice] = useState<string | null>(null);

  // SM-2 Drill State
  const [drillIdx, setDrillIdx] = useState(0);
  const [drillStatus, setDrillStatus] = useState<'waiting' | 'correct' | 'wrong'>('waiting');
  const [drillResetSig, setDrillResetSig] = useState(0);

  const reloadRepertoire = useCallback(async () => {
    const rows = await getAllRepertoire();
    setRepertoire(rows);
  }, []);

  useEffect(() => {
    loadOpeningsDict().then(setEcoDict);
    getAllStoredGames(200).then(setStoredGames);
    reloadRepertoire();
  }, [reloadRepertoire]);

  // Kasif sorgusu
  useEffect(() => {
    if (tab !== 'explorer') return;
    const controller = new AbortController();
    setExplorerLoading(true);
    setExplorerAuthRequired(false);

    if (explorerSource === 'offline_eco') {
      queryOfflineEcoMoves(currentFen)
        .then((res) => {
          if (controller.signal.aborted) return;
          setExplorerMoves(res.moves);
          setExplorerOpening(res.opening ?? null);
        })
        .finally(() => {
          if (!controller.signal.aborted) setExplorerLoading(false);
        });
      return () => controller.abort();
    }

    if (explorerSource === 'my_games') {
      const res = queryMyGamesExplorer(currentFen, storedGames, 'both');
      setExplorerMoves(res.moves);
      setExplorerOpening(ecoDict[normFen(currentFen)] ?? null);
      setExplorerLoading(false);
      return () => controller.abort();
    }

    queryLichessExplorer(currentFen, explorerSource, controller.signal)
      .then((res) => {
        if (controller.signal.aborted) return;
        setExplorerMoves(res.moves);
        setExplorerOpening(res.opening ?? ecoDict[normFen(currentFen)] ?? null);
        setExplorerAuthRequired(Boolean(res.authRequired));
      })
      .finally(() => {
        if (!controller.signal.aborted) setExplorerLoading(false);
      });

    return () => controller.abort();
  }, [tab, explorerSource, currentFen, storedGames, ecoDict, tokenVersion]);

  const currentOpeningInfo = useMemo(() => {
    if (explorerOpening) return explorerOpening;
    for (let i = steps.length - 1; i >= 0; i--) {
      const hit = ecoDict[normFen(steps[i].fenAfter)];
      if (hit) return hit;
    }
    return ecoDict[normFen(currentFen)] ?? null;
  }, [explorerOpening, steps, ecoDict, currentFen]);

  const playExplorerMove = useCallback((from: string, to: string, promo?: PromotionPiece) => {
    setSteps((prev) => {
      const baseFen = prev.length > 0 ? prev[prev.length - 1].fenAfter : START_FEN;
      const c = new Chess(baseFen);
      try {
        const m = c.move({ from, to, ...(promo ? { promotion: promo } : {}) });
        soundEngine.playForMove(m, c.isCheck());
        return [
          ...prev,
          {
            fenBefore: baseFen,
            fenAfter: c.fen(),
            san: m.san,
            uci: `${m.from}${m.to}${m.promotion ?? ''}`,
            from: m.from as Key,
            to: m.to as Key,
          },
        ];
      } catch {
        return prev;
      }
    });
  }, []);

  const handleSaveCurrentLine = async (targetColor: 'w' | 'b') => {
    const entries: RepertoireEntry[] = steps
      .filter((_, idx) => (targetColor === 'w' ? idx % 2 === 0 : idx % 2 === 1))
      .map((s) =>
        createRepertoireEntry({
          color: targetColor,
          fenBefore: s.fenBefore,
          uci: s.uci,
          san: s.san,
          fenAfter: s.fenAfter,
          openingName: currentOpeningInfo
            ? `${currentOpeningInfo.eco} ${currentOpeningInfo.name}`
            : undefined,
        })
      );
    if (entries.length === 0) {
      setRepNotice(
        lang === 'en'
          ? 'Play at least one move for this side before saving.'
          : 'Kaydetmek için önce bu renk adına en az bir hamle oyna.'
      );
      return;
    }
    const added = await putRepertoireEntries(entries);
    await reloadRepertoire();
    setRepNotice(
      lang === 'en'
        ? `Saved ${entries.length} position(s) (${added} new).`
        : `${entries.length} konum kaydedildi (${added} yeni).`
    );
  };

  const handleSaveExplorerMove = async (em: ExplorerMoveItem) => {
    const turnColor: 'w' | 'b' = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';
    const c = new Chess(currentFen);
    try {
      const m = c.move({
        from: em.uci.slice(0, 2),
        to: em.uci.slice(2, 4),
        ...(em.uci[4] ? { promotion: em.uci[4] as PromotionPiece } : {}),
      });
      const entry = createRepertoireEntry({
        color: turnColor,
        fenBefore: currentFen,
        uci: em.uci,
        san: em.san,
        fenAfter: c.fen(),
        openingName:
          em.openingName ||
          (currentOpeningInfo ? `${currentOpeningInfo.eco} ${currentOpeningInfo.name}` : undefined),
      });
      await putRepertoireEntry(entry);
      await reloadRepertoire();
      setRepNotice(
        lang === 'en' ? `Added ${m.san} to repertoire.` : `${m.san} repertuvara eklendi.`
      );
    } catch {
      // ignore
    }
  };

  const handleImportPgn = async () => {
    const parsed = importPgnIntoRepertoire(pgnImportText, repColorFilter, 20);
    if (parsed.length === 0) {
      setRepNotice(lang === 'en' ? 'Valid PGN moves not found.' : 'Geçerli PGN hamlesi bulunamadı.');
      return;
    }
    const added = await putRepertoireEntries(parsed);
    await reloadRepertoire();
    setPgnImportText('');
    setRepNotice(
      lang === 'en'
        ? `Imported ${parsed.length} cards (${added} new).`
        : `${parsed.length} kart içe aktarıldı (${added} yeni).`
    );
  };

  const nowMs = useMemo(() => {
    void repertoire;
    void tab;
    return Date.now();
  }, [repertoire, tab]);
  const dueCards = useMemo(
    () => repertoire.filter((r) => r.dueAt <= nowMs),
    [repertoire, nowMs]
  );

  const activeCard = dueCards[drillIdx % Math.max(1, dueCards.length)];
  const savedSet = useMemo(() => new Set(repertoire.map((r) => r.id)), [repertoire]);
  const filteredRepertoire = useMemo(
    () => repertoire.filter((r) => r.color === repColorFilter),
    [repertoire, repColorFilter]
  );

  const turnColor: 'w' | 'b' = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';

  const boardFen =
    tab === 'review' && activeCard
      ? activeCard.fenBefore
      : tab === 'repertoire' && previewCard
        ? previewCard.fenBefore
        : currentFen;
  const boardOrientation: 'white' | 'black' =
    tab === 'review' && activeCard
      ? activeCard.color === 'w'
        ? 'white'
        : 'black'
      : flipped
        ? 'black'
        : 'white';

  const reviewArrows: DrawShape[] =
    tab === 'review' && activeCard && drillStatus === 'wrong'
      ? [
          {
            orig: activeCard.uci.slice(0, 2) as Key,
            dest: activeCard.uci.slice(2, 4) as Key,
            brush: 'green',
          },
        ]
      : tab === 'repertoire' && previewCard
        ? [
            {
              orig: previewCard.uci.slice(0, 2) as Key,
              dest: previewCard.uci.slice(2, 4) as Key,
              brush: 'green',
            },
          ]
        : [];

  const handleBoardMove = (from: string, to: string) => {
    if (tab === 'review') {
      if (!activeCard || drillStatus === 'correct') return;
      const expected = activeCard.uci;
      const probe = new Chess(activeCard.fenBefore);
      try {
        const m = probe.move({ from, to });
        const playedUci = `${m.from}${m.to}${m.promotion ?? ''}`;
        if (playedUci === expected || playedUci.slice(0, 4) === expected.slice(0, 4)) {
          soundEngine.play('solved');
          setDrillStatus('correct');
        } else {
          soundEngine.play('wrong');
          setDrillStatus('wrong');
          setDrillResetSig((n) => n + 1);
        }
      } catch {
        setDrillResetSig((n) => n + 1);
      }
      return;
    }

    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    playExplorerMove(from, to);
  };

  const handleGradeCard = async (quality: Sm2Quality) => {
    if (!activeCard) return;
    const reviewed = reviewSm2Card(activeCard, quality);
    const updated =
      quality === 0
        ? { ...reviewed, dueAt: Date.now() - 1000 }
        : reviewed;
    await putRepertoireEntry(updated);
    await reloadRepertoire();
    setDrillStatus('waiting');
    setDrillResetSig((n) => n + 1);
    if (quality === 0) {
      setDrillIdx((i) => i + 1);
    } else if (dueCards.length > 1) {
      setDrillIdx((i) => i % (dueCards.length - 1));
    } else {
      setDrillIdx(0);
    }
  };

  return (
    <div className="min-h-screen bg-zemin text-metin flex flex-col">
      <header className="sticky top-0 z-10 bg-yuzey/95 backdrop-blur border-b border-cizgi px-3 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={t('bot.backToLobby')}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold text-metin truncate flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-safran shrink-0" />
              <span>{t('openings.title')}</span>
            </h1>
            <p className="text-[11px] text-metin-soluk truncate">
              {currentOpeningInfo
                ? `${currentOpeningInfo.eco} • ${currentOpeningInfo.name}`
                : t('openings.subtitle')}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="p-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors shrink-0"
          aria-label={t('nav.settings')}
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto p-3 sm:p-4 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        <div className="space-y-2.5">
          <BoardStage
            compact
            board={
              <Board
                fill
                fen={
                  tab === 'review' && drillStatus === 'correct' && activeCard
                    ? activeCard.fenAfter
                    : boardFen
                }
                orientation={boardOrientation}
                theme={settings.boardTheme}
                lastMove={
                  tab === 'review' || (tab === 'repertoire' && previewCard)
                    ? undefined
                    : lastMove
                }
                movableColor={
                  tab === 'review'
                    ? drillStatus === 'correct'
                      ? undefined
                      : activeCard?.color === 'w'
                        ? 'white'
                        : 'black'
                    : tab === 'repertoire' && previewCard
                      ? undefined
                      : turnColor === 'w'
                        ? 'white'
                        : 'black'
                }
                arrows={reviewArrows}
                resetSignal={tab === 'review' ? drillResetSig : undefined}
                onMove={handleBoardMove}
              />
            }
            overlay={
              pendingPromo ? (
                <PromotionModal
                  color={turnColor}
                  onSelect={(piece) => {
                    const p = pendingPromo;
                    setPendingPromo(null);
                    playExplorerMove(p.from, p.to, piece);
                  }}
                  onCancel={() => setPendingPromo(null)}
                />
              ) : undefined
            }
          />

          {tab !== 'review' && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                disabled={steps.length === 0 && !previewCard}
                onClick={() => {
                  if (previewCard) {
                    setPreviewCard(null);
                    return;
                  }
                  setSteps((s) => s.slice(0, -1));
                }}
                className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> {t('bot.undo')}
              </button>
              <button
                type="button"
                disabled={steps.length === 0 && !previewCard}
                onClick={() => {
                  setSteps([]);
                  setPreviewCard(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t('openings.resetBoard')}
              </button>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 inline-flex items-center gap-1 ml-auto"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5 text-ana" /> {t('bot.flipBoard')}
              </button>
            </div>
          )}

          {steps.length > 0 && tab !== 'review' && (
            <div className="kart px-3 py-2 text-[11px] font-mono text-metin-soluk flex flex-wrap gap-x-2 gap-y-1">
              {steps.map((s, idx) => (
                <button
                  key={`${s.uci}-${idx}`}
                  type="button"
                  onClick={() => {
                    setPreviewCard(null);
                    setSteps((prev) => prev.slice(0, idx + 1));
                  }}
                  className="hover:text-ana"
                >
                  {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : ''}
                  {s.san}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sag Panel: 3 Sekme */}
        <div className="space-y-3 min-w-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-yuzey border border-cizgi text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setPreviewCard(null);
                setTab('explorer');
              }}
              className={`py-2 rounded-lg transition-colors ${
                tab === 'explorer' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              {t('openings.tabExplorer')}
            </button>
            <button
              type="button"
              onClick={() => setTab('repertoire')}
              className={`py-2 rounded-lg transition-colors ${
                tab === 'repertoire' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              {t('openings.tabRepertoire')} ({repertoire.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewCard(null);
                setDrillIdx(0);
                setDrillStatus('waiting');
                setTab('review');
              }}
              className={`py-2 rounded-lg transition-colors ${
                tab === 'review' ? 'bg-safran text-safran-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              {t('openings.tabReview')} ({dueCards.length})
            </button>
          </div>

          {repNotice && (
            <div className="px-3 py-2 rounded-xl bg-ana/15 border border-ana/40 text-xs text-ana flex items-center justify-between gap-2">
              <span>{repNotice}</span>
              <button type="button" onClick={() => setRepNotice(null)} className="text-[11px] font-bold">
                ×
              </button>
            </div>
          )}

          {tab === 'explorer' && (
            <div className="kart p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1 text-[11px] font-semibold">
                  {(
                    [
                      { id: 'masters', label: t('openings.srcMasters') },
                      { id: 'lichess', label: t('openings.srcLichess') },
                      { id: 'offline_eco', label: t('openings.srcOffline') },
                      { id: 'my_games', label: t('openings.srcMyGames') },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!cloudAnalysisEnabled() && (s.id === 'masters' || s.id === 'lichess')}
                      title={!cloudAnalysisEnabled() && (s.id === 'masters' || s.id === 'lichess')
                        ? (lang === 'en' ? 'Local analysis only' : 'Sadece yerel analiz açık') : undefined}
                      onClick={() => setExplorerSource(s.id)}
                      className={`px-2.5 py-1 rounded-lg border transition-colors ${
                        explorerSource === s.id
                          ? 'bg-ana/15 border-ana text-ana'
                          : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => handleSaveCurrentLine('w')}
                    className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-semibold text-metin inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-ana" /> {t('lobby.white')}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveCurrentLine('b')}
                    className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 font-semibold text-metin inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-safran" /> {t('lobby.black')}
                  </button>
                </div>
              </div>

              {explorerAuthRequired && (
                <div className="p-3 rounded-xl bg-safran/10 border border-safran/45 space-y-2 text-xs">
                  <div className="font-semibold text-safran">{t('openings.authRequiredTitle')}</div>
                  <p className="text-[11px] text-metin-soluk">{t('openings.authRequiredDesc')}</p>
                  <div className="flex flex-wrap gap-2 items-center">
                    {onOpenLichess && (
                      <button
                        type="button"
                        onClick={onOpenLichess}
                        className="px-2.5 py-1.5 rounded-lg bg-ana text-ana-ustu text-[11px] font-semibold"
                      >
                        {t('openings.connectLichess')}
                      </button>
                    )}
                    <div className="flex items-center gap-1 flex-1 min-w-[200px]">
                      <KeyRound className="w-3.5 h-3.5 text-metin-soluk shrink-0" />
                      <input
                        type="password"
                        autoComplete="off" value={patInput}
                        onChange={(e) => setPatInput(e.target.value)}
                        placeholder={t('openings.patPlaceholder')}
                        className="flex-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          saveExplorerToken(patInput);
                          setTokenVersion(v => v + 1);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-semibold"
                      >
                        {t('openings.saveToken')}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExplorerSource('offline_eco')}
                      className="px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] text-metin"
                    >
                      {t('openings.useOfflineEco')}
                    </button>
                  </div>
                </div>
              )}

              {explorerLoading ? (
                <div className="py-6 text-center text-xs text-metin-soluk">
                  {t('insights.loading')}
                </div>
              ) : explorerMoves.length > 0 ? (
                <div className="space-y-1">
                  {explorerMoves.map((em) => {
                    const wPct = em.total ? Math.round((em.white / em.total) * 100) : 33;
                    const dPct = em.total ? Math.round((em.draws / em.total) * 100) : 34;
                    const bPct = Math.max(0, 100 - wPct - dPct);
                    const repId = `${turnColor}|${normFen(currentFen)}|${em.uci}`;
                    const inRep = savedSet.has(repId);
                    return (
                      <div
                        key={em.uci}
                        className="grid grid-cols-[64px_56px_1fr_auto] items-center gap-2 px-2 py-1.5 rounded-lg bg-zemin/70 border border-cizgi/60 text-[11px]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            playExplorerMove(
                              em.uci.slice(0, 2),
                              em.uci.slice(2, 4),
                              em.uci[4] as PromotionPiece | undefined
                            )
                          }
                          className="font-mono font-bold text-metin hover:text-ana text-left truncate"
                        >
                          {em.san}
                        </button>
                        <span className="font-mono text-[10px] text-metin-soluk tabular">
                          {em.source === 'offline_eco'
                            ? 'ECO'
                            : em.total.toLocaleString(lang === 'en' ? 'en-US' : 'tr-TR')}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            playExplorerMove(
                              em.uci.slice(0, 2),
                              em.uci.slice(2, 4),
                              em.uci[4] as PromotionPiece | undefined
                            )
                          }
                          className="h-3.5 rounded overflow-hidden flex border border-cizgi text-[9px] font-mono font-bold"
                          title={em.openingName}
                        >
                          <div
                            style={{ width: `${wPct}%` }}
                            className="bg-[#eef3ec] text-[#16201a] flex items-center justify-center"
                          >
                            {em.source !== 'offline_eco' && wPct >= 18 ? `${wPct}%` : ''}
                          </div>
                          <div
                            style={{ width: `${dPct}%` }}
                            className="bg-[#68776e] text-white flex items-center justify-center"
                          >
                            {em.source !== 'offline_eco' && dPct >= 18 ? `${dPct}%` : ''}
                          </div>
                          <div
                            style={{ width: `${bPct}%` }}
                            className="bg-[#1e2822] text-[#eef3ec] flex items-center justify-center"
                          >
                            {em.source !== 'offline_eco' && bPct >= 18 ? `${bPct}%` : ''}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveExplorerMove(em)}
                          disabled={inRep}
                          className={`p-1 rounded-md border transition-colors ${
                            inRep
                              ? 'bg-ana/15 border-ana/40 text-ana'
                              : 'bg-yuzey border-cizgi hover:border-safran text-metin-soluk hover:text-safran'
                          }`}
                          title={t('openings.addMoveBtn')}
                        >
                          {inRep ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Plus className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-5 text-center text-xs text-metin-soluk">
                  {t('openings.noMoves')}
                </div>
              )}
            </div>
          )}

          {tab === 'repertoire' && (
            <div className="kart p-3.5 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex p-0.5 rounded-lg bg-zemin border border-cizgi font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setRepColorFilter('w');
                      setPreviewCard(null);
                    }}
                    className={`px-3 py-1 rounded-md ${
                      repColorFilter === 'w' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk'
                    }`}
                  >
                    {t('lobby.white')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRepColorFilter('b');
                      setPreviewCard(null);
                    }}
                    className={`px-3 py-1 rounded-md ${
                      repColorFilter === 'b' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk'
                    }`}
                  >
                    {t('lobby.black')}
                  </button>
                </div>
                <span className="font-mono text-[11px] text-metin-soluk">
                  {filteredRepertoire.length} {t('openings.cardsCount')}
                </span>
              </div>

              {filteredRepertoire.length > 0 ? (
                <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                  {filteredRepertoire.map((item) => {
                    const isDue = item.dueAt <= nowMs;
                    const isPreview = previewCard?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition-colors ${
                          isPreview
                            ? 'bg-ana/10 border-ana'
                            : 'bg-zemin border-cizgi hover:border-ana/40'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setPreviewCard((cur) => (cur?.id === item.id ? null : item));
                            setFlipped(item.color === 'b');
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="font-mono font-bold text-metin flex items-center gap-2">
                            <span>{item.san}</span>
                            {isDue ? (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran/20 text-safran">
                                {t('openings.dueNow')}
                              </span>
                            ) : (
                              <span className="text-[10px] text-metin-soluk">
                                {item.intervalDays}d • EF {item.easeFactor}
                              </span>
                            )}
                          </div>
                          {item.openingName && (
                            <div className="text-[11px] text-metin-soluk truncate">
                              {item.openingName}
                            </div>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteRepertoireEntry(item.id);
                            setPreviewCard((cur) => (cur?.id === item.id ? null : cur));
                            await reloadRepertoire();
                          }}
                          className="p-1.5 rounded-lg text-metin-soluk hover:text-tehlike"
                          aria-label={t('openings.deleteCard')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-metin-soluk py-3 text-center">{t('openings.emptyRepertoire')}</p>
              )}

              <div className="pt-2 border-t border-cizgi space-y-2">
                <label className="font-semibold text-metin flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-ana" /> {t('openings.importPgnTitle')}
                </label>
                <textarea
                  value={pgnImportText}
                  onChange={(e) => setPgnImportText(e.target.value)}
                  rows={3}
                  placeholder="1. e4 c5 2. Nf3 d6 3. d4 cxd4..."
                  className="w-full p-2 rounded-xl bg-zemin border border-cizgi font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={handleImportPgn}
                  disabled={!pgnImportText.trim()}
                  className="w-full py-2 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold disabled:opacity-40"
                >
                  {t('openings.importPgnBtn')}
                </button>
              </div>
            </div>
          )}

          {tab === 'review' && (
            <div className="kart p-4 space-y-3 text-xs">
              {activeCard ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-safran flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      {activeCard.color === 'w' ? t('lobby.white') : t('lobby.black')} —{' '}
                      {dueCards.length} {t('openings.dueRemaining')}
                    </span>
                    <span className="font-mono text-[11px] text-metin-soluk">
                      {activeCard.openingName || ''}
                    </span>
                  </div>

                  <p className="text-metin-soluk">{t('openings.reviewPrompt')}</p>

                  {drillStatus === 'wrong' && (
                    <div className="p-2.5 rounded-xl bg-tehlike/15 border border-tehlike/40 text-tehlike flex items-center justify-between gap-2">
                      <span>
                        {lang === 'en'
                          ? `Expected move: ${activeCard.san}`
                          : `Hazırlıktaki hamle: ${activeCard.san}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleGradeCard(0)}
                        className="px-2.5 py-1 rounded-lg bg-tehlike text-tehlike-ustu font-semibold"
                      >
                        {t('openings.gradeAgain')}
                      </button>
                    </div>
                  )}

                  {drillStatus === 'correct' && (
                    <div className="space-y-2.5">
                      <div className="p-2.5 rounded-xl bg-ana/15 border border-ana/40 text-ana font-semibold">
                        ✓ {activeCard.san}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleGradeCard(3)}
                          className="py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-safran text-metin font-semibold"
                        >
                          {t('openings.gradeHard')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGradeCard(4)}
                          className="py-2 rounded-xl bg-ana/20 border border-ana/50 text-ana font-bold"
                        >
                          {t('openings.gradeGood')}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGradeCard(5)}
                          className="py-2 rounded-xl bg-safran text-safran-ustu font-bold"
                        >
                          {t('openings.gradeEasy')}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="py-6 text-center space-y-2">
                  <CheckCircle2 className="w-7 h-7 text-ana mx-auto" />
                  <div className="font-bold text-metin">{t('openings.allCaughtUp')}</div>
                  <p className="text-metin-soluk">{t('openings.allCaughtUpDesc')}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
