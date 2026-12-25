import { MoveNote } from './MoveNote';
import { MaiaAnalysis } from './MaiaAnalysis';
import { analysisGuide } from '../utils/positionGuide';
import { uiText } from '../i18n/language.ts';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  ArrowUpDown,
  BookMarked,
  Copy,
  Download,
  FileText,
  Grid2x2,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { resolveUserColor } from '../utils/insightsEngine';
import { reviewNames } from '../utils/reviewNames';
import type { Color, PromotionPiece, UserProfile } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type GameAnalysis } from '../engine/analyzer';
import { StockfishClient, type EngineEval } from '../engine/stockfish';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { cloudAnalysisEnabled, formatEvalScore, setCloudAnalysisEnabled, fetchLichessCloudEval } from '../utils/cloudEval';
import { useOpening } from '../hooks/useOpening';
import { useI18n } from '../i18n';
import { updateGameAccuracy, type SavedGame } from '../storage/history';
import { autosaveChapter, getStoredGame, putRepertoireEntries, updateStoredGameAnalysis } from '../storage/idb';
import type { UserSettings } from '../storage/settings';
import { buildPersistedAnalysisSummary } from '../utils/analysisPersistence';
import { importPgnIntoRepertoire } from '../utils/repertoire';
import {
  buildAnalysisArrows,
  buildReplayPositions,
  copyToClipboard,
  isLegalPromotion,
} from '../utils/chessHelpers';
import {
  queryLichessExplorer,
  queryOfflineEcoMoves,
  type ExplorerMoveItem,
} from '../utils/openingExplorer';
import { Board } from './Board';
import { BoardMoveControls } from './BoardMoveControls';
import { BoardStage } from './BoardStage';
import { EvalBar } from './EvalBar';
import { KeyboardMoveInput } from './KeyboardMoveInput';
import { StudioMenuIcon } from './MenuIcons';
import { MistakeTrainer } from './MistakeTrainer';
import { PlayerBar } from './PlayerBar';
import { PostGameAnalysisSection } from './PostGameAnalysisSection';
import { PromotionModal } from './PromotionModal';
import { findNextCriticalPly, getCriticalPlies } from '../utils/criticalMoments';
import { buildNullMoveFen } from '../utils/positionSummary';
import { PositionSummaryCard } from './analysis/PositionSummaryCard';
import { SandboxEngineLinesCard } from './analysis/SandboxEngineLinesCard';
import { SandboxExplorerCard } from './analysis/SandboxExplorerCard';
import { SandboxToolsCard } from './analysis/SandboxToolsCard';
import { VariationMoveTree } from './analysis/VariationMoveTree';
import {
  addLineToTree,
  addMoveToTree,
  createVariationTree,
  deleteVariation,
  extractMainlineUcisFromPgn,
  getMainlineNodes,
  getMainlinePgn,
  getMainlineUcis,
  getNodeFen,
  getNodeIdAtMainlinePly,
  getPathToNode,
  isNodeOnMainline,
  parsePgnToTree,
  promoteVariationToMainline,
  serializeTreeToPgn,
  setNodeComment,
  STANDARD_START_FEN,
  toggleNodeNag,
  type NagSymbol,
  type VariationTree,
} from '../utils/variationTree';

const BoardEditorModal = lazy(() =>
  import('./analysis/BoardEditorModal').then((m) => ({ default: m.BoardEditorModal }))
);
const StudyNotebookDrawer = lazy(() =>
  import('./analysis/StudyNotebookDrawer').then((m) => ({ default: m.StudyNotebookDrawer }))
);

export interface ReviewContext {
  id?: string;
  isCloudGame?: boolean;
  userColor?: Color | null;
  pgn: string;
  initialFen?: string;
  result?: string;
  whiteName?: string;
  blackName?: string;
  openingLabel?: string;
  autoAnalyze?: boolean;
  initialPly?: number;
  initialAnalysis?: GameAnalysis;
}

interface AnalysisSandboxViewProps {
  initial?: ReviewContext;
  profile: UserProfile | null;
  authToken?: string;
  settings: UserSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onOpenImport?: () => void;
  onHistoryUpdated?: () => void;
  onCreateRoomFromFen: (fen: string) => void;
  onPlayBotFromFen: (fen: string) => void;
}

export function AnalysisSandboxView({
  initial,
  profile,
  authToken,
  settings,
  onBack,
  onOpenSettings,
  onOpenImport,
  onHistoryUpdated,
  onCreateRoomFromFen,
  onPlayBotFromFen,
}: AnalysisSandboxViewProps) {
  const { t, lang } = useI18n();
  const en = lang === 'en';
  const [review, setReview] = useState<ReviewContext>(() => ({
    pgn: '',
    ...initial,
    userColor: initial?.id
      ? resolveUserColor(initial, new Set(reviewNames(profile).map((name) => name.trim().toLowerCase()).filter(Boolean)))
      : initial?.userColor ?? null,
  }));
  const { pgn, initialFen, userColor } = review;
  const analysisDepthRef = useRef(settings.analysisDepth);
  const sandboxId = useRef<string | null>(null);
  const moveInputRef = useRef<HTMLInputElement>(null);
  const whiteName = review.whiteName || (en ? 'White' : 'Beyaz');
  const blackName = review.blackName || (en ? 'Black' : 'Siyah');
  const [importText, setImportText] = useState('');
  const [importErr, setImportErr] = useState<string | null>(null);
  const [panel, setPanel] = useState<'coach' | 'moves' | 'tools'>('coach');
  const importInput = useRef<HTMLTextAreaElement>(null);
  const [showImport, setShowImport] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [studyOpen, setStudyOpen] = useState(false);

  const [treeState, setTreeState] = useState<{
    tree: VariationTree;
    headers: Record<string, string>;
    activeNodeId: string;
  }>(() => {
    if (initial?.pgn) {
      const parsed = parsePgnToTree(initial.pgn, initial.initialFen);
      const startNode =
        typeof initial.initialPly === 'number' && initial.initialPly >= 0
          ? getNodeIdAtMainlinePly(parsed.tree, initial.initialPly)
          : 'root';
      return { tree: parsed.tree, headers: parsed.headers, activeNodeId: startNode };
    }
    return {
      tree: createVariationTree(initial?.initialFen),
      headers: {},
      activeNodeId: 'root',
    };
  });
  const { tree, headers: pgnHeaders, activeNodeId } = treeState;

  const [tracked, setTracked] = useState<{ studyId: string; chapterId: string; title: string } | null>(null);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'failed'>('saved');
  const lastTree = useRef(tree);
  const lastTarget = useRef(tracked);
  const chapterPgn = useMemo(() => tracked || studyOpen ? serializeTreeToPgn(tree, {
    ...pgnHeaders,
    White: review.whiteName ?? pgnHeaders.White ?? whiteName,
    Black: review.blackName ?? pgnHeaders.Black ?? blackName,
    ...(review.result ? { Result: review.result } : {}),
  }) : '', [tracked, studyOpen, tree, pgnHeaders, review, whiteName, blackName]);

  useEffect(() => {
    const changed = lastTree.current !== tree && lastTarget.current === tracked;
    lastTarget.current = tracked;
    lastTree.current = tree;
    if (!tracked || !changed) return;
    let active = true;
    setSaveState('saving');
    const timer = window.setTimeout(() => {
      void autosaveChapter(tracked.studyId, tracked.chapterId, chapterPgn, tree.initialFen)
        .then(() => { if (active) setSaveState('saved'); })
        .catch(() => { if (active) setSaveState('failed'); });
    }, 400);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [tracked, tree, chapterPgn]);

  const [analysis, setAnalysis] = useState<GameAnalysis | null>(() => initial?.initialAnalysis ?? null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);

  // Canlı tek-konum değerlendirmesi (serbest varyant gezerken veya analiz üstünde isteğe bağlı MultiPV)
  const [liveEval, setLiveEval] = useState<EngineEval | undefined>(undefined);
  const [showLiveDuringAnalysis, setShowLiveDuringAnalysis] = useState(false);
  const [multiPvCount, setMultiPvCount] = useState<1 | 3>(3);
  const [cloudEnabled, setCloudEnabled] = useState(cloudAnalysisEnabled);
  const [forceLocal, setForceLocal] = useState(false);
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMoveItem[]>([]);
  const [tablebaseText, setTablebaseText] = useState<string | null>(null);
  const [repertoireNotice, setRepertoireNotice] = useState<{ added: number; side: 'w' | 'b' } | 'error' | null>(null);
  const [showThreat, setShowThreat] = useState(false);
  const [threatMove, setThreatMove] = useState<{ uci: string; san: string; evalText?: string } | null>(null);
  const [threatLoading, setThreatLoading] = useState(false);

  const abortAnalysisRef = useRef<AbortController | null>(null);
  const liveSfRef = useRef<StockfishClient | null>(null);
  const liveAbortRef = useRef<AbortController | null>(null);
  const threatSfRef = useRef<StockfishClient | null>(null);
  const threatAbortRef = useRef<AbortController | null>(null);

  const mainlineNodes = useMemo(() => getMainlineNodes(tree), [tree]);
  const mainlinePgn = useMemo(() => getMainlinePgn(tree), [tree]);
  const mainlineUcis = useMemo(() => getMainlineUcis(tree), [tree]);
  const originalMainlineUcis = useMemo(
    () => extractMainlineUcisFromPgn(review.pgn, review.initialFen),
    [review.pgn, review.initialFen]
  );
  const isMainlineUnmodified = useMemo(() => {
    if (!review.pgn || !originalMainlineUcis) return false;
    if (mainlineUcis.length !== originalMainlineUcis.length) return false;
    return mainlineUcis.every((u, idx) => u === originalMainlineUcis[idx]);
  }, [review.pgn, originalMainlineUcis, mainlineUcis]);
  const effectivePgn = mainlinePgn || pgn;
  const pgnWithClocks = isMainlineUnmodified && review.pgn ? review.pgn : effectivePgn;
  const pathNodes = useMemo(() => getPathToNode(tree, activeNodeId), [tree, activeNodeId]);
  const onMainline = useMemo(() => isNodeOnMainline(tree, activeNodeId), [tree, activeNodeId]);
  const pathFens = useMemo(
    () => [tree.initialFen, ...pathNodes.map((n) => n.fenAfter)],
    [tree.initialFen, pathNodes]
  );

  const branchNav = useMemo(() => {
    const activeNode = activeNodeId === 'root' ? undefined : tree.nodes[activeNodeId];
    const prevId: string | 'root' = activeNode ? activeNode.parentId : 'root';
    const nextId: string | null =
      activeNodeId === 'root'
        ? (tree.rootChildren[0] ?? null)
        : (activeNode?.children[0] ?? null);
    let tailId: string | 'root' = activeNodeId;
    let tailDepth = pathNodes.length;
    let guard = 0;
    while (guard++ < 600) {
      const children =
        tailId === 'root' ? tree.rootChildren : (tree.nodes[tailId]?.children ?? []);
      if (children.length === 0) break;
      tailId = children[0];
      tailDepth += 1;
    }
    return {
      prevId,
      nextId,
      tailId,
      branchTotalPlies: tailDepth,
      canPrev: activeNodeId !== 'root',
      canNext: nextId !== null,
    };
  }, [tree, activeNodeId, pathNodes.length]);

  const opening = useOpening(effectivePgn);
  const replay = useMemo(
    () => buildReplayPositions(effectivePgn, tree.initialFen === STANDARD_START_FEN ? undefined : tree.initialFen),
    [effectivePgn, tree.initialFen]
  );
  const totalPlies = mainlineNodes.length;
  const clampedPly = pathNodes.length;

  const setSelectedPly = (ply: number) => {
    setTreeState((prev) => ({
      ...prev,
      activeNodeId: getNodeIdAtMainlinePly(prev.tree, Math.max(0, ply)),
    }));
  };

  const selectedAnalyzedMove =
    onMainline && analysis && clampedPly > 0 ? analysis.moves[clampedPly - 1] : undefined;
  const criticalPlies = useMemo(
    () => (analysis ? getCriticalPlies(analysis.moves) : []),
    [analysis]
  );

  const currentFen = getNodeFen(tree, activeNodeId);
  const prevFen = pathNodes.length > 0 ? pathFens[pathNodes.length - 1] : '';
  const activeSan = pathNodes.length > 0 ? pathNodes[pathNodes.length - 1].san : '';
  const currentLastMove: [Key, Key] | undefined = useMemo(() => {
    const last = pathNodes[pathNodes.length - 1];
    if (!last || last.uci.length < 4) return undefined;
    return [last.uci.slice(0, 2) as Key, last.uci.slice(2, 4) as Key];
  }, [pathNodes]);
  const showMainlineAnalysis = Boolean(analysis && onMainline);

  // Fresh import or Board Editor apply resets the whole variation tree & game record binding.
  const replacePosition = (next: ReviewContext, ply: number, parsedHeaders?: Record<string, string>) => {
    abortAnalysisRef.current?.abort();
    sandboxId.current = null;
    setTracked(null);
    const parsed = next.pgn
      ? parsePgnToTree(next.pgn, next.initialFen)
      : { tree: createVariationTree(next.initialFen), headers: parsedHeaders ?? {}, lastMainlineNodeId: 'root' };
    const startNode =
      ply > 0 ? getNodeIdAtMainlinePly(parsed.tree, ply) : 'root';
    setTreeState({
      tree: parsed.tree,
      headers: { ...parsed.headers, ...(parsedHeaders ?? {}) },
      activeNodeId: startNode,
    });
    setPanel('coach');
    setReview({ ...next, userColor: null });
    setAnalyzing(null);
    setAnalysis(null);
    setAnalysisError(null);
    setLiveEval(undefined);
    setMistakeTrainerOpen(false);
    setPendingPromo(null);
  };

  const effectiveInitialFen =
    tree.initialFen === STANDARD_START_FEN ? undefined : tree.initialFen;

  const persistAnalysis = async (res: GameAnalysis, side: ReviewContext['userColor']) => {
    const isOriginalUnmodified = Boolean(review.id && isMainlineUnmodified);
    const persistedPgn = pgnWithClocks;
    const summary = buildPersistedAnalysisSummary(
      res,
      persistedPgn,
      analysisDepthRef.current,
      opening
    );
    if (isOriginalUnmodified && review.id) {
      try {
        updateGameAccuracy(review.id, res.whiteAccuracy, res.blackAccuracy, undefined, side);
      } catch {
        // Keep the IndexedDB record even if the legacy history exceeds its quota.
      }
    }
    const id = isOriginalUnmodified && review.id
      ? review.id
      : (sandboxId.current ??= `SANDBOX_${Date.now()}`);
    await updateStoredGameAnalysis(id, summary, {
      ...(!isOriginalUnmodified ? { source: 'pgn' } : {}),
      pgn: persistedPgn,
      initialFen: effectiveInitialFen,
      whiteName,
      blackName,
      userColor: side,
      result: review.result || '*',
      opening: opening ? `${opening.eco} ${opening.name}` : review.openingLabel,
      cachedAnalysis: res,
    });
    onHistoryUpdated?.();
  };

  const runFullAnalysis = async () => {
    if (!effectivePgn) return;
    abortAnalysisRef.current?.abort();
    const controller = new AbortController();
    abortAnalysisRef.current = controller;

    setAnalysis(null);
    setAnalysisError(null);
    analysisDepthRef.current = settings.analysisDepth;
    setAnalyzing({ cur: 0, total: 1 });

    try {
      const res = await analyzePgn(
        pgnWithClocks,
        (cur, total) => setAnalyzing({ cur, total }),
        settings.analysisDepth,
        controller.signal,
        effectiveInitialFen,
        cloudEnabled
      );
      if (controller.signal.aborted) return;
      setAnalysis(res);
      setSelectedPly(
        typeof review.initialPly === 'number' && review.initialPly >= 0
          ? Math.min(review.initialPly, res.moves.length)
          : res.moves.length
      );
      void persistAnalysis(res, userColor);
      const isOriginalUnmodified = Boolean(review.id && isMainlineUnmodified);
      if (
        cloudEnabled &&
        cloudAnalysisEnabled() &&
        isOriginalUnmodified &&
        review.id &&
        review.isCloudGame &&
        authToken
      ) {
        fetch(`${getWorkerApiUrl()}/api/games/${encodeURIComponent(review.id)}/accuracy`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            whiteAccuracy: res.whiteAccuracy,
            blackAccuracy: res.blackAccuracy,
            opening: opening ? `${opening.eco} ${opening.name}` : review.openingLabel,
          }),
        }).catch(() => {});
      }
    } catch (err) {
      if (!controller.signal.aborted && !(err instanceof DOMException && err.name === 'AbortError')) {
        setAnalysisError((en ? 'Stockfish analysis failed.' : 'Stockfish analizi başarısız oldu.'));
      }
    } finally {
      if (abortAnalysisRef.current === controller) setAnalyzing(null);
    }
  };

  // İlk açılışta elde analiz varsa anında göster, yoksa IDB önbelleğinden yükle, yoksa autoAnalyze çalıştır
  useEffect(() => {
    let cancelled = false;
    const targetPly =
      typeof review.initialPly === 'number' && review.initialPly >= 0
        ? Math.min(review.initialPly, replay.moves.length)
        : replay.moves.length;

    if (initial?.initialAnalysis) {
      setSelectedPly(targetPly);
    } else if (review.id && pgn) {
      void getStoredGame(review.id).then((stored) => {
        if (cancelled) return;
        if (stored?.cachedAnalysis && stored.cachedAnalysis.moves.length === replay.moves.length) {
          setAnalysis(stored.cachedAnalysis);
          setSelectedPly(targetPly);
        } else if (review.autoAnalyze) {
          void runFullAnalysis();
        } else {
          setSelectedPly(targetPly);
        }
      });
    } else if (review.autoAnalyze && pgn) {
      void runFullAnalysis();
    } else {
      setSelectedPly(targetPly);
    }
    return () => {
      cancelled = true;
      abortAnalysisRef.current?.abort();
      liveAbortRef.current?.abort();
      liveSfRef.current?.terminate();
      threatAbortRef.current?.abort();
      threatSfRef.current?.terminate();
    };
  }, []);

  useEffect(() => {
    setForceLocal(false);
    setLiveEval(undefined);
    setRepertoireNotice(null);
  }, [currentFen]);

  // Analiz yoksa, yan varyanttaysak veya kullanıcı analiz üstünde canlı MultiPV açtıysa çalıştır
  useEffect(() => {
    if ((showMainlineAnalysis && !showLiveDuringAnalysis) || analyzing || mistakeTrainerOpen) return;
    liveAbortRef.current?.abort();
    const controller = new AbortController();
    liveAbortRef.current = controller;

    const timer = window.setTimeout(async () => {
      try {
        if (cloudEnabled && !forceLocal) {
          const cloudEv = await fetchLichessCloudEval(currentFen, multiPvCount, controller.signal);
          if (!controller.signal.aborted && cloudEv) {
            setLiveEval(cloudEv);
            return;
          }
        }
        if (controller.signal.aborted) return;
        if (!liveSfRef.current) liveSfRef.current = new StockfishClient();
        const ev = await liveSfRef.current.evaluateFenMultiPv(currentFen, {
          depth: Math.max(12, Math.min(16, settings.analysisDepth)),
          multiPv: multiPvCount,
          signal: controller.signal,
          onUpdate: (partial) => {
            if (!controller.signal.aborted) setLiveEval(partial);
          },
        });
        if (!controller.signal.aborted) setLiveEval(ev);
      } catch {
        // ignore
      }
    }, 160);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    currentFen,
    showMainlineAnalysis,
    showLiveDuringAnalysis,
    analyzing,
    mistakeTrainerOpen,
    multiPvCount,
    cloudEnabled,
    forceLocal,
    settings.analysisDepth,
  ]);

  // Lichess Açılış Kaşifi & Syzygy Oyunsonu (çevrimiçiyse, sessiz hata korumalı)
  useEffect(() => {
    if (mistakeTrainerOpen) return;
    const controller = new AbortController();

    const pieces = currentFen.split(' ')[0].replace(/[^pnbrqkPNBRQK]/g, '').length;
    setExplorerMoves([]);
    setTablebaseText(null);

    if (!cloudEnabled || !cloudAnalysisEnabled()) {
      if (pieces > 7 && clampedPly <= 24) {
        queryOfflineEcoMoves(currentFen).then((res) => {
          if (!controller.signal.aborted) setExplorerMoves(res.moves.slice(0, 5));
        }).catch(() => {});
      }
      return () => controller.abort();
    }
    if (pieces <= 7) {
      fetch(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(currentFen)}`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { category?: string; dtm?: number; moves?: Array<{ san: string }> } | null) => {
          if (controller.signal.aborted || !data?.category) return;
          const map: Record<string, string> = {
            win: uiText("Kazanıyor", "Winning"),
            loss: uiText("Kaybediyor", "Losing"),
            draw: uiText("Berabere", "Draw"),
            'cursed-win': uiText("Teorik Galibiyet (50 hamle)", "Win blocked by the 50-move rule"),
            'blessed-loss': uiText("Kurtarılabilir (50 hamle)", "Draw saved by the 50-move rule"),
          };
          const best = data.moves?.[0]?.san ? ` • ${t('analysis.bestMove')}: ${data.moves[0].san}` : '';
          setTablebaseText(en
            ? `Syzygy endgame · ${map[data.category] || data.category}${best}`
            : `Syzygy Oyunsonu: ${map[data.category] || data.category}${best}`);
        })
        .catch(() => {});
    } else if (clampedPly <= 24) {
      queryLichessExplorer(currentFen, 'masters', controller.signal)
        .then(async (res) => {
          if (controller.signal.aborted) return;
          if (res.moves.length > 0) {
            setExplorerMoves(res.moves.slice(0, 5));
            return;
          }
          const ecoRes = await queryOfflineEcoMoves(currentFen);
          if (!controller.signal.aborted) {
            setExplorerMoves(ecoRes.moves.slice(0, 5));
          }
        })
        .catch(() => {});
    }

    return () => controller.abort();
  }, [currentFen, clampedPly, mistakeTrainerOpen, cloudEnabled, en]);

  // Rakip tehdidi (null-move) değerlendirmesi
  useEffect(() => {
    threatAbortRef.current?.abort();
    if (!showThreat || analyzing || mistakeTrainerOpen) {
      setThreatMove(null);
      setThreatLoading(false);
      return;
    }
    const nullFen = buildNullMoveFen(currentFen);
    if (!nullFen) {
      setThreatMove(null);
      setThreatLoading(false);
      return;
    }
    const controller = new AbortController();
    threatAbortRef.current = controller;
    setThreatMove(null);
    setThreatLoading(true);

    const timer = window.setTimeout(async () => {
      try {
        if (!threatSfRef.current) threatSfRef.current = new StockfishClient();
        const ev = await threatSfRef.current.evaluateFenMultiPv(nullFen, {
          depth: 10,
          multiPv: 1,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        const bestUci = ev.bestMove || ev.lines?.[0]?.pvUci[0];
        if (!bestUci || bestUci.length < 4) {
          setThreatMove(null);
          return;
        }
        const c = new Chess(nullFen);
        const m = c.move({
          from: bestUci.slice(0, 2),
          to: bestUci.slice(2, 4),
          ...(bestUci[4] ? { promotion: bestUci[4] as PromotionPiece } : {}),
        });
        if (m) {
          setThreatMove({
            uci: bestUci,
            san: m.san,
            evalText: formatEvalScore(ev),
          });
        } else {
          setThreatMove(null);
        }
      } catch {
        if (!controller.signal.aborted) setThreatMove(null);
      } finally {
        if (!controller.signal.aborted) setThreatLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [showThreat, currentFen, analyzing, mistakeTrainerOpen]);

  // Klavye ok tuşları
  useEffect(() => {
    if (mistakeTrainerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (editorOpen || studyOpen) return;
      if (e.key === 'ArrowLeft') {
        setTreeState((prev) => {
          if (prev.activeNodeId === 'root') return prev;
          const node = prev.tree.nodes[prev.activeNodeId];
          return { ...prev, activeNodeId: node?.parentId ?? 'root' };
        });
      }
      if (e.key === 'ArrowRight') {
        setTreeState((prev) => {
          const next =
            prev.activeNodeId === 'root'
              ? prev.tree.rootChildren[0]
              : prev.tree.nodes[prev.activeNodeId]?.children[0];
          return next ? { ...prev, activeNodeId: next } : prev;
        });
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setTreeState((prev) => ({ ...prev, activeNodeId: 'root' }));
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setTreeState((prev) => {
          let cur = prev.activeNodeId;
          let guard = 0;
          while (guard++ < 1000) {
            const next = cur === 'root' ? prev.tree.rootChildren[0] : prev.tree.nodes[cur]?.children[0];
            if (!next) break;
            cur = next;
          }
          return { ...prev, activeNodeId: cur };
        });
      }
      if (e.key === '[' && analysis) {
        const prev = findNextCriticalPly(analysis.moves, clampedPly, 'prev');
        if (prev !== null) setSelectedPly(prev);
      }
      if (e.key === ']' && analysis) {
        const next = findNextCriticalPly(analysis.moves, clampedPly, 'next');
        if (next !== null) setSelectedPly(next);
      }
      if (e.key === 'f' || e.key === 'F') setFlipped((f) => !f);
      if (e.key === 't' || e.key === 'T') setShowThreat((s) => !s);
      if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        moveInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [totalPlies, mistakeTrainerOpen, analysis, clampedPly, editorOpen, studyOpen]);

  const applySandboxMove = (from: string, to: string, promotion?: PromotionPiece) => {
    try {
      const probe = new Chess(currentFen);
      const played = probe.move({ from, to, ...(promotion ? { promotion } : {}) });
      soundEngine.playForMove(played, probe.isCheck());
      setTreeState((prev) => {
        const res = addMoveToTree(prev.tree, prev.activeNodeId, {
          from,
          to,
          ...(promotion ? { promotion } : {}),
        });
        if (!res) return prev;
        return { ...prev, tree: res.tree, activeNodeId: res.nodeId };
      });
    } catch {
      setResetSig((n) => n + 1);
    }
  };

  const applySandboxLine = (ucis: string[]) => {
    if (!ucis.length) return;
    try {
      const c = new Chess(currentFen);
      let lastPlayed: ReturnType<Chess['move']> | null = null;
      for (const u of ucis) {
        if (u.length < 4) break;
        lastPlayed = c.move({
          from: u.slice(0, 2),
          to: u.slice(2, 4),
          ...(u[4] ? { promotion: u[4] as PromotionPiece } : {}),
        });
      }
      if (!lastPlayed) return;
      soundEngine.playForMove(lastPlayed, c.isCheck());
      setTreeState((prev) => {
        const res = addLineToTree(prev.tree, prev.activeNodeId, ucis);
        return { ...prev, tree: res.tree, activeNodeId: res.nodeId };
      });
      document.querySelector('.board-stage')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    } catch {
      setResetSig((n) => n + 1);
    }
  };

  const handleToggleNag = (nodeId: string, nag: NagSymbol) => {
    setTreeState((prev) => ({ ...prev, tree: toggleNodeNag(prev.tree, nodeId, nag) }));
  };

  const handleSetComment = (nodeId: string, comment: string) => {
    setTreeState((prev) => ({ ...prev, tree: setNodeComment(prev.tree, nodeId, comment) }));
  };

  const handlePromoteVariation = (nodeId: string) => {
    setTreeState((prev) => ({
      ...prev,
      tree: promoteVariationToMainline(prev.tree, nodeId),
    }));
    setAnalysis(null);
  };

  const handleDeleteVariation = (nodeId: string) => {
    setTreeState((prev) => {
      const res = deleteVariation(prev.tree, nodeId);
      return { ...prev, tree: res.tree, activeNodeId: res.fallbackNodeId };
    });
  };

  const handleBoardMove = (from: string, to: string) => {
    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    applySandboxMove(from, to);
  };

  const handleImport = () => {
    const raw = importText.trim();
    if (!raw) return;
    setImportErr(null);

    // Önce FEN dene
    if (raw.split(' ').length >= 4 && raw.includes('/') && !raw.includes('1.')) {
      try {
        const c = new Chess(raw);
        replacePosition({ pgn: '', initialFen: c.fen() }, 0);
        setShowImport(false);
        return;
      } catch {
        // PGN olarak dene
      }
    }

    try {
      const parsed = parsePgnToTree(raw);
      const hasHeaders = Object.keys(parsed.headers).length > 0;
      if (parsed.tree.rootChildren.length === 0 && !hasHeaders) {
        throw new Error('empty pgn');
      }
      abortAnalysisRef.current?.abort();
      sandboxId.current = null;
      setTracked(null);
      setTreeState({
        tree: parsed.tree,
        headers: parsed.headers,
        activeNodeId: parsed.lastMainlineNodeId,
      });
      setPanel('coach');
      setReview({
        pgn: getMainlinePgn(parsed.tree),
        initialFen: parsed.tree.initialFen === STANDARD_START_FEN ? undefined : parsed.tree.initialFen,
        whiteName: parsed.headers.White !== '?' ? parsed.headers.White : undefined,
        blackName: parsed.headers.Black !== '?' ? parsed.headers.Black : undefined,
        result: parsed.headers.Result,
        userColor: null,
      });
      setAnalyzing(null);
      setAnalysis(null);
      setAnalysisError(null);
      setLiveEval(undefined);
      setMistakeTrainerOpen(false);
      setPendingPromo(null);
      setShowImport(false);
    } catch {
      setImportErr((en ? 'Paste a valid FEN or PGN.' : 'Geçerli bir FEN pozisyonu veya PGN metni yapıştırın.'));
    }
  };

  const [maiaPreview, setMaiaPreview] = useState('');
  const arrows = useMemo(() => {
    if (maiaPreview) return [{
      orig: maiaPreview.slice(0, 2) as Key, dest: maiaPreview.slice(2, 4) as Key, brush: 'blue' as const,
    }];
    let base: DrawShape[] = [];
    if (selectedAnalyzedMove) {
      base = [...buildAnalysisArrows(selectedAnalyzedMove)];
    } else if (!showMainlineAnalysis && liveEval) {
      if (liveEval.lines && liveEval.lines.length > 0) {
        const brushes = ['green', 'blue', 'yellow'] as const;
        const seen = new Set<string>();
        const out: Array<{ orig: Key; dest: Key; brush: 'green' | 'blue' | 'yellow' }> = [];
        for (const line of liveEval.lines.slice(0, multiPvCount)) {
          const uci = line.pvUci[0];
          if (!uci || uci.length < 4) continue;
          const orig = uci.slice(0, 2) as Key;
          const dest = uci.slice(2, 4) as Key;
          const pairKey = `${orig}${dest}`;
          if (seen.has(pairKey)) continue;
          seen.add(pairKey);
          out.push({ orig, dest, brush: brushes[out.length] ?? 'yellow' });
          if (out.length >= 3) break;
        }
        if (out.length > 0) base = out;
      } else if (liveEval.bestMove && liveEval.bestMove.length >= 4) {
        base = [
          {
            orig: liveEval.bestMove.slice(0, 2) as Key,
            dest: liveEval.bestMove.slice(2, 4) as Key,
            brush: 'green' as const,
          },
        ];
      }
    }
    if (showThreat && threatMove && threatMove.uci.length >= 4) {
      const orig = threatMove.uci.slice(0, 2) as Key;
      const dest = threatMove.uci.slice(2, 4) as Key;
      if (!base.some((a) => a.orig === orig && a.dest === dest)) {
        base.push({ orig, dest, brush: 'red' });
      }
    }
    return base;
  }, [maiaPreview, selectedAnalyzedMove, showMainlineAnalysis, liveEval, multiPvCount, showThreat, threatMove]);

  const activeEval = showMainlineAnalysis && analysis
    ? selectedAnalyzedMove
      ? selectedAnalyzedMove.evalAfter
      : (analysis.initialEval ?? analysis.moves[0]?.evalBefore)
    : liveEval;
  const guide = useMemo(() => analysisGuide(currentFen, lang, { mate: activeEval?.mate, cp: activeEval?.cp }),
    [currentFen, lang, activeEval?.mate, activeEval?.cp]);
  const turnColor: Color = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';
  const topColor: Color = flipped ? 'w' : 'b';
  const bottomColor: Color = flipped ? 'b' : 'w';


  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="analysis-header flex items-center justify-between px-3 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={uiText("Geri", "Back")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm font-bold sm:hidden">{t('nav.analysis')}</h1>
            <h1 className="text-sm font-bold truncate hidden sm:block">
              {review.result ? `${en ? "Game analysis" : "Maç Analizi"} (${review.result})` : (en ? 'Analysis board & FEN / PGN' : 'Analiz Tahtası & FEN / PGN')}
            </h1>
            <p className="text-[11px] text-ana break-words line-clamp-2">
              {opening ? `${opening.eco} — ${opening.name}` : review.openingLabel || (en ? 'Free analysis' : 'Serbest analiz')}
            </p>
          </div>
        </div>

        <div className="analysis-tools flex items-center gap-1.5 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="inline-flex items-center whitespace-nowrap gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
            title={en ? 'Visual Board Editor' : 'Görsel Tahta Düzenleyici'}
          >
            <Grid2x2 className="w-3.5 h-3.5 text-safran" />
            <span className="hidden sm:inline">{en ? 'Editor' : 'Düzenle'}</span>
          </button>
          <button
            type="button"
            onClick={() => setStudyOpen(true)}
            className="inline-flex items-center whitespace-nowrap gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
            title={en ? 'Local Study Notebook' : 'Yerel Çalışma Defteri'}
          >
            <BookMarked className="w-3.5 h-3.5 text-ana" />
            <span className="hidden sm:inline">{en ? 'Studies' : 'Defter'}</span>
          </button>
          <button
            aria-expanded={showImport}
            onClick={() => setShowImport((v) => !v)}
            className="inline-flex items-center whitespace-nowrap gap-1 text-xs px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-ana" /> FEN / PGN
          </button>
          <button
            onClick={() => setFlipped((f) => !f)}
            className="inline-flex items-center justify-center p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
            title={en ? 'Flip board' : 'Tahtayı Çevir'}
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenSettings}
            className="inline-flex items-center justify-center p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
            title={en ? 'Settings' : 'Ayarlar'}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>
      {tracked && <div className="px-3 py-1.5 flex items-center gap-2 text-xs border-b border-cizgi">
        <span className="truncate">{tracked.title}</span>
        <span role="status" className={saveState === 'failed' ? 'text-tehlike' : 'text-ana'}>
          {saveState === 'failed' ? uiText('Kaydedilemedi', 'Save failed') :
            saveState === 'saving' ? uiText('Kaydediliyor…', 'Saving…') : uiText('Otomatik kayıt açık', 'Autosave on')}
        </span>
        <button type="button" className="ml-auto text-metin-soluk underline" onClick={() => setTracked(null)}>
          {uiText('Otomatik kaydı durdur', 'Stop autosaving')}
        </button>
      </div>}

      <main className="flex-1 w-full max-w-5xl mx-auto p-3 sm:p-4 space-y-4">
        {showImport && (
          <div className="bg-yuzey border border-cizgi rounded-2xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-metin">{en ? 'Import FEN or PGN' : 'FEN veya PGN İçe Aktar'}</span>
              <button
                onClick={() => {
                  replacePosition({ pgn: '' }, 0);
                  setShowImport(false);
                }}
                className="inline-flex items-center gap-1 text-metin-soluk hover:text-metin"
              >
                <RotateCcw className="w-3 h-3" /> {en ? 'Starting position' : 'Başlangıç Konumu'}
              </button>
            </div>
            <textarea
              ref={importInput}
              aria-label={uiText('FEN veya PGN', 'FEN or PGN')}
              rows={3}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder={en ? 'Paste a FEN position or PGN moves here...' : 'FEN satırı veya PGN hamlelerini buraya yapıştırın...'}
              className="w-full p-2.5 rounded-xl bg-zemin border border-cizgi font-mono text-xs text-metin focus:outline-none focus:border-safran"
            />
            {importErr && <p className="text-xs text-tehlike">{importErr}</p>}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleImport}
                className="px-3.5 py-1.5 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold"
              >
                {en ? 'Load on board' : 'Tahtaya Yükle'}
              </button>
              <button
                onClick={() => copyToClipboard(currentFen)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs transition-colors"
              >
                <Copy className="w-3.5 h-3.5" /> {en ? 'Copy current FEN' : 'Mevcut FEN Kopyala'}
              </button>
              {onOpenImport && (
                <button
                  type="button"
                  onClick={() => {
                    setShowImport(false);
                    onOpenImport();
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-ana/15 border border-ana/45 hover:bg-ana/25 text-ana text-xs font-semibold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> {en ? 'Import from Lichess / Chess.com' : 'Lichess / Chess.com İçe Aktar'}
                </button>
              )}
            </div>
          </div>
        )}

        {mistakeTrainerOpen && analysis ? (
          <MistakeTrainer
            userColor={userColor}
            analysis={analysis}
            theme={settings.boardTheme}
            onClose={() => setMistakeTrainerOpen(false)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
            {/* Sol kolon: Oyuncu barları + EvalBar + Tahta + İleri/Geri kontroller */}
            <BoardStage
              controls
              className="lg:sticky lg:top-3"
              topBar={
                <PlayerBar
                  side={topColor}
                  name={topColor === 'w' ? whiteName : blackName}
                  connected={true}
                  baseMs={0}
                  hideClock={true}
                  active={turnColor === topColor}
                  clockRunning={false}
                  syncKey={clampedPly}
                  fen={currentFen}
                />
              }
              evalBar={<EvalBar evaluation={activeEval} flipped={flipped} />}
              board={
                <Board
                  fill
                  fen={currentFen}
                  orientation={flipped ? 'black' : 'white'}
                  theme={settings.boardTheme}
                  movableColor="both"
                  lastMove={currentLastMove}
                  arrows={arrows}
                  resetSignal={resetSig}
                  onMove={handleBoardMove}
                />
              }
              overlay={
                pendingPromo ? (
                  <PromotionModal
                    color={turnColor}
                    onSelect={(piece) => {
                      applySandboxMove(pendingPromo.from, pendingPromo.to, piece);
                      setPendingPromo(null);
                    }}
                    onCancel={() => {
                      setPendingPromo(null);
                      setResetSig((n) => n + 1);
                    }}
                  />
                ) : undefined
              }
              bottomBar={
                <PlayerBar
                  side={bottomColor}
                  name={bottomColor === 'w' ? whiteName : blackName}
                  connected={true}
                  baseMs={0}
                  hideClock={true}
                  active={turnColor === bottomColor}
                  clockRunning={false}
                  syncKey={clampedPly}
                  fen={currentFen}
                />
              }
              footer={
                <BoardMoveControls
                  moves={replay.moves}
                  activePly={clampedPly}
                  startTurn={replay.startTurn}
                  analyzedMove={selectedAnalyzedMove}
                  criticalPlies={criticalPlies}
                  onSelectPly={setSelectedPly}
                  activeMoveSan={activeSan}
                  totalPliesOverride={onMainline ? totalPlies : branchNav.branchTotalPlies}
                  isVariation={!onMainline}
                  canPrev={branchNav.canPrev}
                  canNext={branchNav.canNext}
                  onFirst={() => setTreeState((prev) => ({ ...prev, activeNodeId: 'root' }))}
                  onPrev={() => setTreeState((prev) => ({ ...prev, activeNodeId: branchNav.prevId }))}
                  onNext={() => {
                    if (branchNav.nextId) {
                      setTreeState((prev) => ({ ...prev, activeNodeId: branchNav.nextId! }));
                    }
                  }}
                  onLast={() => setTreeState((prev) => ({ ...prev, activeNodeId: branchNav.tailId }))}
                />
              }
            />

            {/* Sağ kolon */}
            <div className="analysis-panel space-y-3 min-w-0">
              <div className="choice-bar" role="group" aria-label={uiText('Analiz bölümleri', 'Analysis sections')}>
                {([
                  ['coach', uiText('İncele', 'Review')],
                  ['moves', uiText('Hamleler', 'Moves')],
                  ['tools', uiText('Araçlar', 'Tools')],
                ] as const).map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={panel === id} onClick={() => setPanel(id)}>
                    {label}
                  </button>
                ))}
              </div>
              <div className="bg-yuzey border border-cizgi rounded-xl p-2.5">
                <KeyboardMoveInput
                  fen={currentFen}
                  disabled={Boolean(analyzing)}
                  inputRef={moveInputRef}
                  onPlayMove={(from, to, promotion) => applySandboxMove(from, to, promotion)}
                />
              </div>
              <section hidden={panel !== 'coach'} className="space-y-3">
              {!mistakeTrainerOpen && (
                <MoveNote
                  orientation={flipped ? 'black' : 'white'}
                  before={prevFen}
                  san={activeSan}
                  after={currentFen}
                  onApplyLine={applySandboxLine}
                  onSaveLine={async (sans) => {
                    try {
                      const c = new Chess(tree.initialFen);
                      for (const n of pathNodes) {
                        c.move({
                          from: n.uci.slice(0, 2),
                          to: n.uci.slice(2, 4),
                          ...(n.uci[4] ? { promotion: n.uci[4] as PromotionPiece } : {}),
                        });
                      }
                      for (const s of sans) c.move(s);
                      if (tree.initialFen !== STANDARD_START_FEN) {
                        c.setHeader('SetUp', '1');
                        c.setHeader('FEN', tree.initialFen);
                      }
                      const side: 'w' | 'b' = flipped ? 'b' : 'w';
                      const entries = importPgnIntoRepertoire(c.pgn(), side, 20);
                      if (entries.length === 0) return;
                      const added = await putRepertoireEntries(entries);
                      setRepertoireNotice({ added, side });
                    } catch {
                      setRepertoireNotice('error');
                    }
                  }}
                >
                  <aside className="rounded-xl bg-yuzey border border-cizgi px-3.5 py-3 text-sm leading-relaxed">
                    <strong className="block text-ana mb-1">{en ? 'Study the position' : 'Konumu incele'}</strong>
                    {guide}
                  </aside>
                </MoveNote>
              )}
              <PositionSummaryCard
                fen={currentFen}
                en={en}
                showThreat={showThreat}
                threatLoading={threatLoading}
                threatMove={threatMove}
                onToggleThreat={() => setShowThreat((s) => !s)}
              />
              {totalPlies > 0 && (
                <label className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  {en ? 'Your side' : 'Oynadığın taraf'}
                  <select
                    value={userColor ?? ''}
                    disabled={!!analyzing}
                    onChange={(e) => {
                      const side = (e.target.value || null) as Color | null;
                      setReview({ ...review, userColor: side });
                      if (analysis) void persistAnalysis(analysis, side);
                    }}
                    className="min-h-10 max-w-full rounded-lg border border-cizgi bg-yuzey px-2 text-metin"
                  >
                    <option value="">{en ? 'Both sides · no personal stats' : 'İki taraf · istatistiklere ekleme'}</option>
                    <option value="w">{en ? 'I played White' : 'Ben beyazım'}</option>
                    <option value="b">{en ? 'I played Black' : 'Ben siyahım'}</option>
                  </select>
                </label>
              )}
              {/* Tam Maç Analiz Tetikleyici */}
              {!analysis && (
                <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div className="text-xs text-metin-soluk">
                    {analyzing
                      ? `${en ? "Analyzing with Stockfish" : "Stockfish maçı inceliyor"} (${analyzing.cur}/${analyzing.total})...`
                      : totalPlies > 0
                        ? (en ? `Run a Stockfish report for ${totalPlies} half-moves.` : `${totalPlies} yarı-hamlelik tam Stockfish raporu oluştur.`)
                        : (en ? 'Play a move or load a PGN to start analysis.' : 'Tahtada hamle yap veya PGN yükleyerek maç analizi başlat.')}
                  </div>
                  <button
                    disabled={Boolean(analyzing)}
                    onClick={() => {
                      if (totalPlies) return runFullAnalysis();
                      setShowImport(true);
                      requestAnimationFrame(() => importInput.current?.focus());
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-40 text-xs font-semibold text-ana-ustu shrink-0"
                  >
                    <StudioMenuIcon name="analysis" active className="w-3.5 h-3.5 shrink-0" /> {totalPlies ? uiText('Tam analiz', 'Full analysis') : uiText('PGN yükle', 'Load PGN')}
                  </button>
                </div>
              )}

              {analysisError && (
                <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike">
                  {analysisError}
                </div>
              )}

              {!mistakeTrainerOpen && !analyzing && (
                <MaiaAnalysis flipped={flipped} review={onMainline ? analysis?.moves[clampedPly] : undefined} fen={currentFen} fens={pathFens} ply={clampedPly}
                  engine={showMainlineAnalysis && analysis ? analysis.moves[clampedPly]?.bestMoveUci : liveEval?.bestMove}
                  jump={setSelectedPly}
                  played={onMainline ? replay.moves[clampedPly] : undefined} preview={maiaPreview} onPreview={setMaiaPreview}
                  onExploreLine={applySandboxLine} />
              )}

              {/* Aday Hamleler (Lichess Bulut + Yerel Stockfish MultiPV) */}
              {showMainlineAnalysis && !analyzing && (
                <button
                  type="button"
                  onClick={() => setShowLiveDuringAnalysis((v) => !v)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 text-xs font-semibold text-metin transition-colors"
                  aria-expanded={showLiveDuringAnalysis}
                >
                  <span>
                    {en
                      ? 'Live Engine Lines (MultiPV / Deeper)'
                      : 'Canlı Motor Hatları (MultiPV / Daha Derin)'}
                  </span>
                  <span className="text-[11px] font-mono text-ana">
                    {showLiveDuringAnalysis ? (en ? 'Hide' : 'Gizle') : (en ? 'Show' : 'Aç')}
                  </span>
                </button>
              )}
              {(!showMainlineAnalysis || showLiveDuringAnalysis) && !analyzing && (
                <SandboxEngineLinesCard
                  en={en}
                  currentFen={currentFen}
                  liveEval={liveEval}
                  multiPvCount={multiPvCount}
                  cloudEnabled={cloudEnabled}
                  onToggleMultiPv={() => setMultiPvCount((c) => (c === 3 ? 1 : 3))}
                  onForceLocal={() => setForceLocal(true)}
                  onToggleCloud={() => {
                    setForceLocal(false);
                    setLiveEval(undefined);
                    setCloudAnalysisEnabled(!cloudEnabled);
                    setCloudEnabled(!cloudEnabled);
                  }}
                  onPlayMove={applySandboxMove}
                  onPlayLine={applySandboxLine}
                />
              )}

              {/* Lichess Syzygy veya Açılış Kaşifi */}
              <SandboxExplorerCard
                en={en}
                tablebaseText={tablebaseText}
                explorerMoves={explorerMoves}
                onPlayMove={applySandboxMove}
              />

              {showMainlineAnalysis && analysis ? (
                <PostGameAnalysisSection
                  userColor={userColor}
                  analysis={analysis}
                  selectedPly={clampedPly}
                  pgn={pgnWithClocks}
                  opening={opening}
                  result={review.result}
                  whiteName={whiteName}
                  blackName={blackName}
                  finalFen={replay.fens[replay.fens.length - 1]}
                  onSelectPly={setSelectedPly}
                  onStartMistakeTrainer={() => setMistakeTrainerOpen(true)}
                  onPlayFromFen={onPlayBotFromFen}
                />
              ) : null}

              </section>
              <section hidden={panel !== 'moves'} className="space-y-2">
                <h2 className="section-label">{uiText('Hamleler ve varyantlar', 'Moves and variations')}</h2>
              <VariationMoveTree
                tree={tree}
                activeNodeId={activeNodeId}
                headers={pgnHeaders}
                hideNavControls={true}
                onSelectNode={(nodeId) => setTreeState((prev) => ({ ...prev, activeNodeId: nodeId }))}
                onToggleNag={handleToggleNag}
                onSetComment={handleSetComment}
                onPromoteVariation={handlePromoteVariation}
                onDeleteVariation={handleDeleteVariation}
              />

              </section>
              <section hidden={panel !== 'tools'} className="analysis-actions">
              <SandboxToolsCard
                en={en}
                title={t('analysis.boardTools')}
                initialFen={tree.initialFen === STANDARD_START_FEN ? undefined : tree.initialFen}
                clampedPly={clampedPly}
                pgn={effectivePgn}
                opening={opening}
                openingLabel={review.openingLabel}
                currentFen={currentFen}
                flipped={flipped}
                currentLastMove={currentLastMove}
                whiteName={whiteName}
                blackName={blackName}
                result={review.result}
                analysis={analysis}
                repertoireNotice={repertoireNotice}
                onSetRepertoireNotice={setRepertoireNotice}
                onHistoryUpdated={onHistoryUpdated}
                onCreateRoomFromFen={onCreateRoomFromFen}
                onPlayBotFromFen={onPlayBotFromFen}
              />
              </section>
            </div>
          </div>
        )}
      </main>

      {editorOpen && (
        <Suspense fallback={null}>
          <BoardEditorModal
            open={editorOpen}
            initialFen={currentFen}
            pieceSet={settings.pieceSet}
            onClose={() => setEditorOpen(false)}
            onApply={(fen) => replacePosition({ pgn: '', initialFen: fen }, 0)}
            onPlayBot={onPlayBotFromFen}
            onCreateRoom={onCreateRoomFromFen}
          />
        </Suspense>
      )}

      {studyOpen && (
        <Suspense fallback={null}>
          <StudyNotebookDrawer
            open={studyOpen}
            currentInitialFen={tree.initialFen}
            currentAnnotatedPgn={chapterPgn}
            onTrack={(studyId, chapter) => {
              setTracked({ studyId, chapterId: chapter.id, title: chapter.title });
              setSaveState('saved');
            }}
            onRemove={(studyId, chapterId) => {
              if (tracked?.studyId === studyId && (!chapterId || tracked.chapterId === chapterId)) setTracked(null);
            }}
            onClose={() => setStudyOpen(false)}
            onLoadChapter={(ch) => {
              const parsed = parsePgnToTree(ch.pgn, ch.initialFen);
              abortAnalysisRef.current?.abort();
              sandboxId.current = null;
              setTreeState({
                tree: parsed.tree,
                headers: parsed.headers,
                activeNodeId: parsed.lastMainlineNodeId,
              });
              setReview({
                pgn: getMainlinePgn(parsed.tree),
                initialFen:
                  parsed.tree.initialFen === STANDARD_START_FEN ? undefined : parsed.tree.initialFen,
                whiteName: parsed.headers.White,
                blackName: parsed.headers.Black,
                result: parsed.headers.Result,
                openingLabel: ch.title,
                userColor: null,
              });
              setAnalysis(null);
              setAnalyzing(null);
              setAnalysisError(null);
              setLiveEval(undefined);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}

export function savedGameToReviewContext(g: SavedGame): ReviewContext {
  return {
    id: g.id,
    userColor: g.userColor,
    isCloudGame: false,
    pgn: g.pgn,
    initialFen: g.initialFen,
    result: g.result,
    whiteName: g.whiteName,
    blackName: g.blackName,
    openingLabel: g.opening,
    autoAnalyze: true,
  };
}
