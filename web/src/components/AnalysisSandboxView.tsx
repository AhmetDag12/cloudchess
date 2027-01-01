import { PageHeader } from './ui/PageHeader';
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
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crosshair,
  Download,
  Eraser,
  FileText,
  GraduationCap,
  Grid2x2,
  Lightbulb,
  RotateCcw,
  RotateCw,
  Settings,
  Sparkles,
  Trophy,
  Wand2,
  X,
} from 'lucide-react';
import { resolveUserColor } from '../utils/insightsEngine';
import { reviewNames } from '../utils/reviewNames';
import type { Color, PromotionPiece, UserProfile } from '../../../shared/protocol';
import { soundEngine } from '../audio/sounds';
import { analyzePgn, type AnalyzedMove, type GameAnalysis } from '../engine/analyzer';
import { StockfishClient, type EngineEval } from '../engine/stockfish';
import { getWorkerApiUrl } from '../hooks/useChessRoom';
import { cloudAnalysisEnabled, formatEvalScore, setCloudAnalysisEnabled, fetchLichessCloudEval } from '../utils/cloudEval';
import { useOpening } from '../hooks/useOpening';
import { localizeOpeningName } from '../utils/openingStudy.ts';
import { queryPracticalSample } from '../utils/practicalBookClient';
import { useI18n } from '../i18n';
import { updateGameAccuracy, type SavedGame } from '../storage/history';
import {
  autosaveChapter,
  getAllStoredGames,
  getStoredGame,
  putRepertoireEntries,
  updateStoredGameAnalysis,
  type StoredGameRecord,
} from '../storage/idb';
import type { UserSettings } from '../storage/settings';
import type { StudyChapter } from '../storage/studies';
import { buildPersistedAnalysisSummary } from '../utils/analysisPersistence';
import { buildUnifiedPgn } from '../utils/annotatedPgn';
import {
  classifyPawnStructure,
  getConceptArrows,
  gradeReplayGuess,
  injectTacticalAnalysisIntoTree,
  lineScoreForTurnCp,
  type ReplayGuessResult,
} from '../utils/chessbaseAnalysis';
import { importPgnIntoRepertoire } from '../utils/repertoire';
import {
  buildAnalysisArrows,
  buildReplayPositions,
  copyToClipboard,
  isLegalPromotion,
} from '../utils/chessHelpers';
import {
  fetchMasterGamePgn,
  queryLichessExplorer,
  queryMyGamesExplorer,
  queryOfflineEcoMoves,
  type ExplorerMoveItem,
  type ExplorerTopGameItem,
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
import { ReplayTrainingBar, type ReplayTrainingSide } from './analysis/ReplayTrainingBar';
import { SandboxEngineLinesCard } from './analysis/SandboxEngineLinesCard';
import {
  SandboxExplorerCard,
  type SandboxExplorerTab,
  type TablebaseMoveRow,
} from './analysis/SandboxExplorerCard';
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
  promoteVariation,
  promoteVariationToMainline,
  reorderSiblingVariation,
  setNodeComment,
  setNodeShapes,
  STANDARD_START_FEN,
  toggleNodeNag,
  truncateFromNode,
  type AnnotationBrush,
  type BoardAnnotationShape,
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

import { CourseDeparture } from './CourseDeparture';
import { courseDeviation } from '../utils/courseDeviation';
interface AnalysisSandboxViewProps {
  onAtlas?: (id:string) => void;
  onOpenOpeningCourse?: import('../utils/courseDeviation').CourseLink;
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
  onAtlas,
  onOpenOpeningCourse,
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

  const [tracked, setTracked] = useState<{
    studyId: string;
    chapterId: string;
    title: string;
    mode?: 'normal' | 'interactive';
    orientation?: 'white' | 'black';
    chapters?: StudyChapter[];
  } | null>(null);
  const [lessonStatus, setLessonStatus] = useState<{
    kind: 'prompt' | 'wrong' | 'done';
    hint?: string;
    expectedSan?: string;
  } | null>(null);
  const [analysis, setAnalysis] = useState<GameAnalysis | null>(() => initial?.initialAnalysis ?? null);
  const [analyzing, setAnalyzing] = useState<{ cur: number; total: number } | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [mistakeTrainerOpen, setMistakeTrainerOpen] = useState(false);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [resetSig, setResetSig] = useState(0);

  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'failed'>('saved');
  const lastTree = useRef(tree);
  const lastTarget = useRef(tracked);
  const chapterPgn = useMemo(
    () =>
      tracked || studyOpen
        ? buildUnifiedPgn({
            tree,
            analysis,
            headers: {
              ...pgnHeaders,
              White: review.whiteName ?? pgnHeaders.White ?? whiteName,
              Black: review.blackName ?? pgnHeaders.Black ?? blackName,
              ...(review.result ? { Result: review.result } : {}),
            },
            lang,
          })
        : '',
    [tracked, studyOpen, tree, analysis, pgnHeaders, review.whiteName, review.blackName, review.result, whiteName, blackName, lang]
  );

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

  // Canlı tek-konum değerlendirmesi (serbest varyant gezerken veya analiz üstünde isteğe bağlı MultiPV)
  const baseLiveDepth = Math.max(12, Math.min(16, settings.analysisDepth));
  const [liveEval, setLiveEval] = useState<EngineEval | undefined>(undefined);
  const [showLiveDuringAnalysis, setShowLiveDuringAnalysis] = useState(false);
  const [multiPvCount, setMultiPvCount] = useState<1 | 3 | 5>(3);
  const [enginePaused, setEnginePaused] = useState(false);
  const [targetDepth, setTargetDepth] = useState<number>(baseLiveDepth);
  const [cloudEnabled, setCloudEnabled] = useState(cloudAnalysisEnabled);
  const [forceLocal, setForceLocal] = useState(false);
  const [explorerTab, setExplorerTab] = useState<SandboxExplorerTab>('sample');
  const [lichessRating, setLichessRating] = useState<number | undefined>(undefined);
  const [lichessSpeed, setLichessSpeed] = useState<string | undefined>(undefined);
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMoveItem[]>([]);
  const [explorerAuthRequired, setExplorerAuthRequired] = useState(false);
  const [explorerTopGames, setExplorerTopGames] = useState<ExplorerTopGameItem[]>([]);
  const [tablebaseText, setTablebaseText] = useState<string | null>(null);
  const [tablebaseMoves, setTablebaseMoves] = useState<TablebaseMoveRow[]>([]);
  const [repertoireNotice, setRepertoireNotice] = useState<{ added: number; side: 'w' | 'b' } | 'error' | null>(null);
  const [showThreat, setShowThreat] = useState(false);
  const [threatMove, setThreatMove] = useState<{
    uci: string;
    san: string;
    evalText?: string;
    pvSan?: string[];
    pvUci?: string[];
  } | null>(null);
  const [threatLoading, setThreatLoading] = useState(false);
  const [threatPreviewFen, setThreatPreviewFen] = useState<string | null>(null);

  // ChessBase 5.8.0: Hover önizleme, Destekli Analiz, Görünmez Hesaplama, Tekrar Antrenmanı, Satır İçi Tekrar
  const [hoverPreview, setHoverPreview] = useState<{
    fen: string;
    lastMove?: [Key, Key];
    arrow?: DrawShape;
  } | null>(null);
  const [assistedAnalysis, setAssistedAnalysis] = useState(false);
  const [assistedShapes, setAssistedShapes] = useState<DrawShape[]>([]);
  const [calcMode, setCalcMode] = useState(false);
  const [calcMoves, setCalcMoves] = useState<Array<{ uci: string; san: string; fenAfter: string }>>([]);
  const [calcEvalText, setCalcEvalText] = useState<string | null>(null);
  const [calcChecking, setCalcChecking] = useState(false);
  const [tacticalNotice, setTacticalNotice] = useState<string | null>(null);
  const [commentFocusSignal, setCommentFocusSignal] = useState(0);
  const [inlineRetry, setInlineRetry] = useState<{
    move: AnalyzedMove;
    status: 'prompt' | 'wrong' | 'solved';
    triedSan?: string;
  } | null>(null);
  const [replayTraining, setReplayTraining] = useState<{
    active: boolean;
    side: ReplayTrainingSide;
    manualDetour: boolean;
    savedNodeId: string | null;
    attempts: number;
    totalScore: number;
    exactMatches: number;
    hintPiece: string | null;
    lastFeedback: {
      playedSan: string;
      gameSan: string;
      result: ReplayGuessResult;
    } | null;
  }>({
    active: false,
    side: 'w',
    manualDetour: false,
    savedNodeId: null,
    attempts: 0,
    totalScore: 0,
    exactMatches: 0,
    hintPiece: null,
    lastFeedback: null,
  });

  const storedGamesRef = useRef<StoredGameRecord[] | null>(null);
  const lessonReplyTimerRef = useRef<number | null>(null);

  const abortAnalysisRef = useRef<AbortController | null>(null);
  const liveSfRef = useRef<StockfishClient | null>(null);
  const liveAbortRef = useRef<AbortController | null>(null);
  const threatSfRef = useRef<StockfishClient | null>(null);
  const threatAbortRef = useRef<AbortController | null>(null);
  const assistedAbortRef = useRef<AbortController | null>(null);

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

  const deviation = useMemo(() => courseDeviation(effectivePgn, userColor, tree.initialFen), [effectivePgn, userColor, tree.initialFen]);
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
  const atlas = classifyPawnStructure(currentFen);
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

  const runFullAnalysis = async (overrideDepth?: number) => {
    if (!effectivePgn) return;
    abortAnalysisRef.current?.abort();
    const controller = new AbortController();
    abortAnalysisRef.current = controller;

    const depth = overrideDepth ?? settings.analysisDepth;
    setAnalysis(null);
    setAnalysisError(null);
    analysisDepthRef.current = depth;
    setAnalyzing({ cur: 0, total: 1 });

    try {
      const res = await analyzePgn(
        pgnWithClocks,
        (cur, total) => setAnalyzing({ cur, total }),
        depth,
        controller.signal,
        effectiveInitialFen,
        overrideDepth ? false : cloudEnabled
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
      if (lessonReplyTimerRef.current) window.clearTimeout(lessonReplyTimerRef.current);
      abortAnalysisRef.current?.abort();
      liveAbortRef.current?.abort();
      liveSfRef.current?.terminate();
      threatAbortRef.current?.abort();
      threatSfRef.current?.terminate();
      assistedAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    setForceLocal(false);
    setLiveEval(undefined);
    setTargetDepth(baseLiveDepth);
    setRepertoireNotice(null);
    setThreatPreviewFen(null);
    setHoverPreview(null);
    setAssistedShapes([]);
    setCalcMoves([]);
    setCalcEvalText(null);
    assistedAbortRef.current?.abort();
  }, [currentFen, baseLiveDepth]);

  // Analiz yoksa, yan varyanttaysak veya kullanıcı analiz üstünde canlı MultiPV açtıysa çalıştır
  useEffect(() => {
    if (
      enginePaused ||
      (showMainlineAnalysis && !showLiveDuringAnalysis) ||
      analyzing ||
      mistakeTrainerOpen
    ) {
      liveAbortRef.current?.abort();
      return;
    }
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
          depth: targetDepth,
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
    enginePaused,
    showMainlineAnalysis,
    showLiveDuringAnalysis,
    analyzing,
    mistakeTrainerOpen,
    multiPvCount,
    cloudEnabled,
    forceLocal,
    targetDepth,
  ]);

  const pieceCount = useMemo(
    () => currentFen.split(' ')[0].replace(/[^pnbrqkPNBRQK]/g, '').length,
    [currentFen]
  );
  const isEndgame7 = pieceCount <= 7;

  // Lichess Açılış Kaşifi (Masters / Lichess / Kendi Oyunlarım) & Syzygy Oyunsonu
  useEffect(() => {
    if (mistakeTrainerOpen) return;
    const controller = new AbortController();

    setExplorerMoves([]);
    setExplorerAuthRequired(false);
    setExplorerTopGames([]);
    setTablebaseText(null);
    setTablebaseMoves([]);

    if (isEndgame7) {
      if (!cloudEnabled || !cloudAnalysisEnabled()) return () => controller.abort();
      fetch(`https://tablebase.lichess.ovh/standard?fen=${encodeURIComponent(currentFen)}`, {
        signal: controller.signal,
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            data: {
              category?: string;
              dtm?: number;
              moves?: Array<{
                uci?: string;
                san: string;
                category?: string;
                dtz?: number | null;
                dtm?: number | null;
              }>;
            } | null
          ) => {
            if (controller.signal.aborted || !data?.category) return;
            const map: Record<string, string> = {
              win: uiText('Kazanıyor', 'Winning'),
              loss: uiText('Kaybediyor', 'Losing'),
              draw: uiText('Berabere', 'Draw'),
              'cursed-win': uiText('Teorik Galibiyet (50 hamle)', 'Win blocked by the 50-move rule'),
              'blessed-loss': uiText('Kurtarılabilir (50 hamle)', 'Draw saved by the 50-move rule'),
            };
            const best = data.moves?.[0]?.san ? ` • ${t('analysis.bestMove')}: ${data.moves[0].san}` : '';
            setTablebaseText(
              en
                ? `Syzygy endgame · ${map[data.category] || data.category}${best}`
                : `Syzygy Oyunsonu: ${map[data.category] || data.category}${best}`
            );
            const rows: TablebaseMoveRow[] = (data.moves ?? [])
              .filter((m): m is typeof m & { uci: string } => typeof m.uci === 'string' && m.uci.length >= 4)
              .slice(0, 12)
              .map((m) => ({
                uci: m.uci,
                san: m.san,
                category: m.category ?? 'draw',
                dtz: m.dtz ?? null,
                dtm: m.dtm ?? null,
              }));
            setTablebaseMoves(rows);
          }
        )
        .catch(() => {});
      return () => controller.abort();
    }

    if (clampedPly > 40) return () => controller.abort();

    if (explorerTab === 'my_games') {
      const runMyGames = async () => {
        try {
          const games = storedGamesRef.current ?? (storedGamesRef.current = await getAllStoredGames());
          if (controller.signal.aborted) return;
          const res = queryMyGamesExplorer(currentFen, games);
          setExplorerMoves(res.moves.slice(0, 8));
        } catch {
          // ignore
        }
      };
      void runMyGames();
      return () => controller.abort();
    }

    const loadLocalExplorer = async () => {
      try {
        const sample = await queryPracticalSample(
          currentFen,
          { rating: 0, speed: '' },
          controller.signal
        );
        if (controller.signal.aborted) return;
        if (sample.moves.length > 0) {
          setExplorerMoves(sample.moves.slice(0, 8));
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
      }
      const ecoRes = await queryOfflineEcoMoves(currentFen);
      if (!controller.signal.aborted) setExplorerMoves(ecoRes.moves.slice(0, 8));
    };

    if (explorerTab === 'sample' || !cloudEnabled || !cloudAnalysisEnabled()) {
      void loadLocalExplorer();
      return () => controller.abort();
    }

    const filters =
      explorerTab === 'lichess' && (lichessRating || lichessSpeed)
        ? {
            rating: lichessRating ?? 0,
            speed: lichessSpeed ?? '',
          }
        : undefined;

    queryLichessExplorer(
      currentFen,
      explorerTab,
      controller.signal,
      filters,
      explorerTab === 'masters'
    )
      .then(async (res) => {
        if (controller.signal.aborted) return;
        setExplorerAuthRequired(Boolean(res.authRequired));
        setExplorerTopGames(res.topGames ?? []);
        if (res.moves.length > 0) {
          setExplorerMoves(res.moves.slice(0, 8));
          return;
        }
        await loadLocalExplorer();
      })
      .catch(() => {});

    return () => controller.abort();
  }, [
    currentFen,
    clampedPly,
    isEndgame7,
    explorerTab,
    lichessRating,
    lichessSpeed,
    mistakeTrainerOpen,
    cloudEnabled,
    en,
  ]);

  // Rakip tehdidi (null-move) değerlendirmesi — derinlik 12 + 4 hamlelik PV
  useEffect(() => {
    threatAbortRef.current?.abort();
    if (!showThreat || analyzing || mistakeTrainerOpen) {
      setThreatMove(null);
      setThreatLoading(false);
      setThreatPreviewFen(null);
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
          depth: 12,
          multiPv: 1,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        const rawPv = ev.lines?.[0]?.pvUci ?? ev.pvUci ?? (ev.bestMove ? [ev.bestMove] : []);
        const bestUci = rawPv[0] || ev.bestMove;
        if (!bestUci || bestUci.length < 4) {
          setThreatMove(null);
          return;
        }
        const c = new Chess(nullFen);
        const pvSan: string[] = [];
        const pvUci: string[] = [];
        for (const u of rawPv.slice(0, 4)) {
          if (u.length < 4) break;
          try {
            const m = c.move({
              from: u.slice(0, 2),
              to: u.slice(2, 4),
              ...(u[4] ? { promotion: u[4] as PromotionPiece } : {}),
            });
            if (!m) break;
            pvSan.push(m.san);
            pvUci.push(u);
          } catch {
            break;
          }
        }
        if (pvSan.length > 0) {
          setThreatMove({
            uci: pvUci[0],
            san: pvSan[0],
            evalText: formatEvalScore(ev),
            pvSan,
            pvUci,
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
      if (e.key === ' ') {
        e.preventDefault();
        setEnginePaused((p) => !p);
      }
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setCommentFocusSignal((n) => n + 1);
      }
      const nagKeys: Record<string, NagSymbol> = {
        '1': '!',
        '2': '?',
        '3': '!!',
        '4': '??',
        '5': '!?',
        '6': '?!',
      };
      if (nagKeys[e.key] && activeNodeId !== 'root') {
        e.preventDefault();
        setTreeState((prev) => ({ ...prev, tree: toggleNodeNag(prev.tree, prev.activeNodeId, nagKeys[e.key]) }));
      }
      if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        moveInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [totalPlies, mistakeTrainerOpen, analysis, clampedPly, editorOpen, studyOpen, activeNodeId]);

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

  const handlePromoteOneLevel = (nodeId: string) => {
    setTreeState((prev) => ({
      ...prev,
      tree: promoteVariation(prev.tree, nodeId),
    }));
  };

  const handleDeleteVariation = (nodeId: string) => {
    setTreeState((prev) => {
      const res = deleteVariation(prev.tree, nodeId);
      return { ...prev, tree: res.tree, activeNodeId: res.fallbackNodeId };
    });
  };

  const handleTruncateFromNode = (nodeId: string) => {
    setTreeState((prev) => ({
      ...prev,
      tree: truncateFromNode(prev.tree, nodeId),
      activeNodeId: nodeId,
    }));
    setAnalysis(null);
  };

  const handleReorderVariation = (nodeId: string, dir: -1 | 1) => {
    setTreeState((prev) => ({
      ...prev,
      tree: reorderSiblingVariation(prev.tree, nodeId, dir),
    }));
  };

  const handlePlayLineFromPly = (plyBefore: number, ucis: string[]) => {
    if (!ucis.length) return;
    setTreeState((prev) => {
      const baseNodeId = getNodeIdAtMainlinePly(prev.tree, Math.max(0, plyBefore));
      const res = addLineToTree(prev.tree, baseNodeId, ucis);
      return { ...prev, tree: res.tree, activeNodeId: res.nodeId };
    });
    document.querySelector('.board-stage')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  const handlePlayThreatLine = (ucis: string[]) => {
    const nullFen = buildNullMoveFen(currentFen);
    if (!nullFen || !ucis.length) return;
    try {
      const c = new Chess(nullFen);
      let last: ReturnType<Chess['move']> | null = null;
      for (const u of ucis) {
        if (u.length < 4) break;
        last = c.move({
          from: u.slice(0, 2),
          to: u.slice(2, 4),
          ...(u[4] ? { promotion: u[4] as PromotionPiece } : {}),
        });
      }
      if (last) {
        soundEngine.playForMove(last, c.isCheck());
        setThreatPreviewFen(c.fen());
      }
    } catch {
      // ignore invalid preview
    }
  };

  const handlePreviewUcis = (ucis: string[] | null) => {
    if (!ucis || ucis.length === 0) {
      setHoverPreview(null);
      return;
    }
    try {
      const c = new Chess(currentFen);
      let last: ReturnType<Chess['move']> | null = null;
      for (const u of ucis) {
        if (u.length < 4) break;
        last = c.move({
          from: u.slice(0, 2),
          to: u.slice(2, 4),
          ...(u[4] ? { promotion: u[4] as PromotionPiece } : {}),
        });
      }
      if (!last) return;
      const firstUci = ucis[0];
      setHoverPreview({
        fen: c.fen(),
        lastMove: [last.from as Key, last.to as Key],
        arrow:
          ucis.length === 1 && firstUci.length >= 4
            ? { orig: firstUci.slice(0, 2) as Key, dest: firstUci.slice(2, 4) as Key, brush: 'blue' }
            : undefined,
      });
    } catch {
      setHoverPreview(null);
    }
  };

  const handlePreviewThreatLine = (ucis: string[] | null) => {
    if (!ucis || ucis.length === 0) {
      setHoverPreview(null);
      return;
    }
    const nullFen = buildNullMoveFen(currentFen);
    if (!nullFen) return;
    try {
      const c = new Chess(nullFen);
      let last: ReturnType<Chess['move']> | null = null;
      for (const u of ucis) {
        if (u.length < 4) break;
        last = c.move({
          from: u.slice(0, 2),
          to: u.slice(2, 4),
          ...(u[4] ? { promotion: u[4] as PromotionPiece } : {}),
        });
      }
      if (!last) return;
      setHoverPreview({
        fen: c.fen(),
        lastMove: [last.from as Key, last.to as Key],
      });
    } catch {
      setHoverPreview(null);
    }
  };

  // ChessBase Assisted Analysis: color-code legal destination squares when selecting a piece
  const handleSelectBoardSquare = (sq: Key | undefined) => {
    assistedAbortRef.current?.abort();
    if (!assistedAnalysis || !sq || calcMode || (replayTraining.active && !replayTraining.manualDetour) || inlineRetry) {
      setAssistedShapes([]);
      return;
    }
    try {
      const c = new Chess(currentFen);
      const legal = c.moves({ verbose: true }).filter((m) => m.from === sq);
      if (legal.length === 0) {
        setAssistedShapes([]);
        return;
      }
      // Deduplicate promotion targets by preferring queen for square coloring
      const byDest = new Map<string, string>();
      for (const m of legal) {
        const uci = `${m.from}${m.to}${m.promotion ?? ''}`;
        if (!byDest.has(m.to) || m.promotion === 'q') {
          byDest.set(m.to, uci);
        }
      }
      const ucis = Array.from(byDest.values());
      const controller = new AbortController();
      assistedAbortRef.current = controller;
      const turn: 'w' | 'b' = c.turn();

      void (async () => {
        try {
          if (!liveSfRef.current) liveSfRef.current = new StockfishClient();
          const lines = await liveSfRef.current.evaluatePieceMoves(currentFen, ucis, 8, controller.signal);
          if (controller.signal.aborted || lines.length === 0) return;
          const bestOverall =
            liveEval?.lines?.[0]
              ? lineScoreForTurnCp(liveEval.lines[0], turn)
              : Math.max(...lines.map((l) => lineScoreForTurnCp(l, turn)));
          const shapes: DrawShape[] = [];
          for (const line of lines) {
            const u = line.pvUci[0];
            if (!u || u.length < 4) continue;
            const dest = u.slice(2, 4) as Key;
            const drop = bestOverall - lineScoreForTurnCp(line, turn);
            const brush = drop <= 45 ? 'green' : drop <= 145 ? 'yellow' : 'red';
            shapes.push({ orig: dest, brush });
          }
          setAssistedShapes(shapes);
        } catch {
          // aborted
        }
      })();
    } catch {
      setAssistedShapes([]);
    }
  };

  // ChessBase Assisted Calculation (invisible mental moves)
  const calcTipFen = calcMoves.length > 0 ? calcMoves[calcMoves.length - 1].fenAfter : currentFen;

  const tryRecordCalcMove = (from: string, to: string, promotion?: PromotionPiece): boolean => {
    if (!calcMode) return false;
    try {
      const c = new Chess(calcTipFen);
      const m = c.move({ from, to, ...(promotion ? { promotion } : {}) });
      if (!m) {
        setResetSig((n) => n + 1);
        return true;
      }
      soundEngine.playForMove(m, c.isCheck());
      setCalcMoves((prev) => [
        ...prev,
        { uci: `${from}${to}${promotion ?? ''}`, san: m.san, fenAfter: c.fen() },
      ]);
      setCalcEvalText(null);
      setResetSig((n) => n + 1);
      return true;
    } catch {
      setResetSig((n) => n + 1);
      return true;
    }
  };

  const handleVerifyCalc = async () => {
    if (calcMoves.length === 0 || calcChecking) return;
    setCalcChecking(true);
    try {
      if (!liveSfRef.current) liveSfRef.current = new StockfishClient();
      const ev = await liveSfRef.current.evaluateFen(calcTipFen, 11);
      setCalcEvalText(formatEvalScore(ev));
    } catch {
      setCalcEvalText(null);
    } finally {
      setCalcChecking(false);
    }
  };

  const handleApplyCalcToBoard = () => {
    if (calcMoves.length === 0) return;
    const ucis = calcMoves.map((m) => m.uci);
    setCalcMode(false);
    setCalcMoves([]);
    setCalcEvalText(null);
    applySandboxLine(ucis);
  };

  // ChessBase Tactical Analysis: auto-annotate tree with NAGs, refutation lines, arrows & notes
  const handleTacticalAnalysis = async () => {
    if (analyzing) return;
    let targetAnalysis = analysis;
    if (!targetAnalysis) {
      if (!effectivePgn) return;
      await runFullAnalysis();
      return;
    }
    const res = injectTacticalAnalysisIntoTree(tree, targetAnalysis, lang);
    setTreeState((prev) => ({ ...prev, tree: res.tree }));
    setTacticalNotice(
      en
        ? `Tactical Analysis added ${res.annotatedCount} annotated moments & variation lines.`
        : `Taktik Analiz ${res.annotatedCount} kritik ana varyant, ok ve not ekledi.`
    );
    window.setTimeout(() => setTacticalNotice(null), 4000);
  };

  // ChessBase Replay Training (Guess the Move)
  const startReplayTraining = (sideOverride?: ReplayTrainingSide, customTree?: VariationTree) => {
    const tUse = customTree ?? tree;
    const ml = getMainlineNodes(tUse);
    if (ml.length === 0) return;
    const side: ReplayTrainingSide =
      sideOverride ??
      (review.result === '0-1' ? 'b' : review.result === '1-0' ? 'w' : userColor ?? 'w');
    if (lessonReplyTimerRef.current) {
      window.clearTimeout(lessonReplyTimerRef.current);
      lessonReplyTimerRef.current = null;
    }
    setFlipped(side === 'b');
    setCalcMode(false);
    setInlineRetry(null);
    setAssistedAnalysis(false);
    setShowThreat(false);

    let startNodeId = 'root';
    const initTurn: Color = tUse.initialFen.split(' ')[1] === 'b' ? 'b' : 'w';
    if (side !== 'both' && initTurn !== side && tUse.rootChildren[0]) {
      startNodeId = tUse.rootChildren[0];
    }
    setTreeState((prev) => ({ ...prev, tree: tUse, activeNodeId: startNodeId }));
    setReplayTraining({
      active: true,
      side,
      manualDetour: false,
      savedNodeId: null,
      attempts: 0,
      totalScore: 0,
      exactMatches: 0,
      hintPiece: null,
      lastFeedback: null,
    });
  };

  const advanceReplayAfterNode = (playedNodeId: string, side: ReplayTrainingSide) => {
    const nextOpponentId = tree.nodes[playedNodeId]?.children[0];
    if (!nextOpponentId) return;
    const nextNode = tree.nodes[nextOpponentId];
    if (!nextNode) return;
    const nextTurn: Color = tree.nodes[playedNodeId].fenAfter.split(' ')[1] === 'b' ? 'b' : 'w';
    if (side !== 'both' && nextTurn !== side) {
      if (lessonReplyTimerRef.current) window.clearTimeout(lessonReplyTimerRef.current);
      lessonReplyTimerRef.current = window.setTimeout(() => {
        setTreeState((prev) => ({ ...prev, activeNodeId: nextOpponentId }));
      }, 360);
    }
  };

  const checkReplayTrainingMove = (from: string, to: string, promotion?: PromotionPiece): boolean => {
    if (!replayTraining.active || replayTraining.manualDetour) return false;
    const expectedId =
      activeNodeId === 'root' ? tree.rootChildren[0] : tree.nodes[activeNodeId]?.children[0];
    const expectedNode = expectedId ? tree.nodes[expectedId] : undefined;
    if (!expectedNode) return true;

    const uci = `${from}${to}${promotion ?? ''}`;
    let playedSan = uci;
    try {
      const probe = new Chess(currentFen);
      const played = probe.move({ from, to, ...(promotion ? { promotion } : {}) });
      playedSan = played.san;
      soundEngine.playForMove(played, probe.isCheck());
    } catch {
      setResetSig((n) => n + 1);
      return true;
    }

    const analyzedAtPly = onMainline ? analysis?.moves[clampedPly] : undefined;
    let cpLoss = uci === expectedNode.uci ? 0 : 90;
    if (uci !== expectedNode.uci && analyzedAtPly?.bestMoveUci === uci) {
      cpLoss = 0;
    } else if (uci !== expectedNode.uci && liveEval?.lines && liveEval.lines.length > 0) {
      const turn: Color = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';
      const topScore = lineScoreForTurnCp(liveEval.lines[0], turn);
      const matchLine = liveEval.lines.find((l) => l.pvUci[0] === uci);
      if (matchLine) {
        cpLoss = Math.max(0, topScore - lineScoreForTurnCp(matchLine, turn));
      }
    }

    const result = gradeReplayGuess({
      playedUci: uci,
      gameMoveUci: expectedNode.uci,
      bestMoveUci: analyzedAtPly?.bestMoveUci ?? liveEval?.bestMove,
      cpLoss,
    });

    setReplayTraining((prev) => ({
      ...prev,
      attempts: prev.attempts + 1,
      totalScore: prev.totalScore + result.score,
      exactMatches: prev.exactMatches + (result.grade === 'exact' ? 1 : 0),
      hintPiece: null,
      lastFeedback: { playedSan, gameSan: expectedNode.san, result },
    }));

    setTreeState((prev) => ({ ...prev, activeNodeId: expectedNode.id }));
    advanceReplayAfterNode(expectedNode.id, replayTraining.side);
    return true;
  };

  const handleReplaySkip = () => {
    const expectedId =
      activeNodeId === 'root' ? tree.rootChildren[0] : tree.nodes[activeNodeId]?.children[0];
    const expectedNode = expectedId ? tree.nodes[expectedId] : undefined;
    if (!expectedNode) return;
    setTreeState((prev) => ({ ...prev, activeNodeId: expectedNode.id }));
    setReplayTraining((prev) => ({ ...prev, hintPiece: null }));
    advanceReplayAfterNode(expectedNode.id, replayTraining.side);
  };

  const handleReplayHint = () => {
    const expectedId =
      activeNodeId === 'root' ? tree.rootChildren[0] : tree.nodes[activeNodeId]?.children[0];
    const expectedNode = expectedId ? tree.nodes[expectedId] : undefined;
    if (!expectedNode) return;
    const sq = expectedNode.uci.slice(0, 2);
    setReplayTraining((prev) => ({
      ...prev,
      hintPiece: en ? `Look at the piece on ${sq}` : `${sq} karesindeki taşa dikkat et`,
    }));
  };

  // Inline "Find the best move" directly on Analysis Studio board (without replacing view)
  const startInlineRetry = (mv: AnalyzedMove) => {
    const targetBeforePly = Math.max(0, mv.ply - 1);
    const nodeBefore = getNodeIdAtMainlinePly(tree, targetBeforePly);
    setTreeState((prev) => ({ ...prev, activeNodeId: nodeBefore }));
    setInlineRetry({ move: mv, status: 'prompt' });
    setReplayTraining((prev) => ({ ...prev, active: false }));
    setCalcMode(false);
  };

  const checkInlineRetryMove = (from: string, to: string, promotion?: PromotionPiece): boolean => {
    if (!inlineRetry || inlineRetry.status === 'solved') return false;
    const uci = `${from}${to}${promotion ?? ''}`;
    const best = inlineRetry.move.bestMoveUci;
    const best2 = inlineRetry.move.best2Uci;
    const closeAlt = Boolean(
      best2 &&
        best2 === uci &&
        inlineRetry.move.best2Eval?.cp !== undefined &&
        inlineRetry.move.evalBefore.cp !== undefined &&
        Math.abs(inlineRetry.move.evalBefore.cp - inlineRetry.move.best2Eval.cp) <= 50
    );

    let playedSan = uci;
    try {
      const probe = new Chess(currentFen);
      const played = probe.move({ from, to, ...(promotion ? { promotion } : {}) });
      playedSan = played.san;
      soundEngine.playForMove(played, probe.isCheck());
    } catch {
      setResetSig((n) => n + 1);
      return true;
    }

    if (uci === best || (!promotion && best?.slice(0, 4) === uci) || closeAlt) {
      setInlineRetry({ move: inlineRetry.move, status: 'solved', triedSan: playedSan });
      applySandboxMove(from, to, promotion);
      return true;
    }
    setResetSig((n) => n + 1);
    setInlineRetry({ move: inlineRetry.move, status: 'wrong', triedSan: playedSan });
    return true;
  };

  const handleOpenTopGame = async (gameId: string, startReplay = false) => {
    const fetchedPgn = await fetchMasterGamePgn(gameId);
    if (!fetchedPgn) return;
    try {
      const parsed = parsePgnToTree(fetchedPgn);
      replacePosition(
        {
          pgn: getMainlinePgn(parsed.tree),
          initialFen: parsed.tree.initialFen === STANDARD_START_FEN ? undefined : parsed.tree.initialFen,
          whiteName: parsed.headers.White !== '?' ? parsed.headers.White : undefined,
          blackName: parsed.headers.Black !== '?' ? parsed.headers.Black : undefined,
          result: parsed.headers.Result,
        },
        startReplay ? 0 : clampedPly,
        parsed.headers
      );
      if (startReplay) {
        const res = parsed.headers.Result;
        const side: ReplayTrainingSide = res === '0-1' ? 'b' : 'w';
        startReplayTraining(side, parsed.tree);
      }
    } catch {
      // ignore malformed PGN
    }
  };

  const loadStudyChapter = (
    ch: StudyChapter,
    trackMeta?: { studyId: string; chapters?: StudyChapter[] }
  ) => {
    if (lessonReplyTimerRef.current) {
      window.clearTimeout(lessonReplyTimerRef.current);
      lessonReplyTimerRef.current = null;
    }
    const parsed = parsePgnToTree(ch.pgn, ch.initialFen);
    abortAnalysisRef.current?.abort();
    sandboxId.current = null;
    const isInteractive = ch.mode === 'interactive';
    const orient = ch.orientation ?? 'white';
    setFlipped(orient === 'black');
    setThreatPreviewFen(null);
    setHoverPreview(null);
    setInlineRetry(null);
    setReplayTraining((prev) => ({ ...prev, active: false }));

    let startNodeId = isInteractive ? 'root' : parsed.lastMainlineNodeId;
    if (isInteractive) {
      const initTurn = parsed.tree.initialFen.split(' ')[1] === 'b' ? 'black' : 'white';
      if (initTurn !== orient && parsed.tree.rootChildren[0]) {
        startNodeId = parsed.tree.rootChildren[0];
      }
      const nextExpected =
        startNodeId === 'root'
          ? parsed.tree.rootChildren[0]
          : parsed.tree.nodes[startNodeId]?.children[0];
      setLessonStatus(nextExpected ? { kind: 'prompt' } : { kind: 'done' });
    } else {
      setLessonStatus(null);
    }

    setTreeState({
      tree: parsed.tree,
      headers: parsed.headers,
      activeNodeId: startNodeId,
    });
    setReview({
      pgn: getMainlinePgn(parsed.tree),
      initialFen: parsed.tree.initialFen === STANDARD_START_FEN ? undefined : parsed.tree.initialFen,
      whiteName: parsed.headers.White,
      blackName: parsed.headers.Black,
      result: parsed.headers.Result,
      openingLabel: ch.title,
      userColor: null,
    });
    if (trackMeta) {
      setTracked({
        studyId: trackMeta.studyId,
        chapterId: ch.id,
        title: ch.title,
        mode: ch.mode ?? 'normal',
        orientation: orient,
        chapters: trackMeta.chapters,
      });
      setSaveState('saved');
    }
    setAnalysis(null);
    setAnalyzing(null);
    setAnalysisError(null);
    setLiveEval(undefined);
  };

  // Multi-branch Interactive Lesson check: accepts main line OR valid sibling branches
  const checkInteractiveMove = (from: string, to: string, promotion?: PromotionPiece): boolean => {
    if (tracked?.mode !== 'interactive' || lessonStatus?.kind === 'done') return false;
    const candidateIds =
      activeNodeId === 'root' ? tree.rootChildren : tree.nodes[activeNodeId]?.children ?? [];
    if (candidateIds.length === 0) {
      setLessonStatus({ kind: 'done' });
      return true;
    }
    const uci = `${from}${to}${promotion ?? ''}`;
    const matchedId = candidateIds.find((id) => {
      const n = tree.nodes[id];
      return n && (n.uci === uci || (!promotion && n.uci.slice(0, 4) === uci));
    });
    const matchedNode = matchedId ? tree.nodes[matchedId] : undefined;
    const primaryNode = tree.nodes[candidateIds[0]];

    if (matchedNode) {
      // If author explicitly tagged a sibling branch with '?' or '??', show its comment as wrong-move explanation!
      const isTrapWrongBranch =
        matchedNode.id !== primaryNode?.id &&
        Boolean(matchedNode.nags?.some((nag) => nag === '?' || nag === '??'));
      if (isTrapWrongBranch) {
        setResetSig((n) => n + 1);
        setLessonStatus({
          kind: 'wrong',
          hint: matchedNode.comment || primaryNode?.comment || undefined,
          expectedSan: primaryNode?.san,
        });
        return true;
      }

      try {
        const probe = new Chess(currentFen);
        const played = probe.move({ from, to, ...(promotion ? { promotion } : {}) });
        soundEngine.playForMove(played, probe.isCheck());
      } catch {
        // ignore
      }
      setTreeState((prev) => ({ ...prev, activeNodeId: matchedNode.id }));
      const replyId = matchedNode.children[0];
      if (!replyId) {
        setLessonStatus({ kind: 'done' });
        return true;
      }
      const replyNode = tree.nodes[replyId];
      const userTurnAfterMove = (tracked.orientation ?? 'white') === 'black' ? 'b' : 'w';
      const replyTurn = matchedNode.fenAfter.split(' ')[1] === 'b' ? 'b' : 'w';
      if (replyNode && replyTurn !== userTurnAfterMove) {
        setLessonStatus({ kind: 'prompt' });
        if (lessonReplyTimerRef.current) window.clearTimeout(lessonReplyTimerRef.current);
        lessonReplyTimerRef.current = window.setTimeout(() => {
          setTreeState((prev) => ({ ...prev, activeNodeId: replyId }));
          const nextUserMove = replyNode.children[0];
          setLessonStatus(nextUserMove ? { kind: 'prompt' } : { kind: 'done' });
        }, 360);
      } else {
        setLessonStatus({ kind: 'prompt' });
      }
      return true;
    }

    const activeNode = activeNodeId === 'root' ? undefined : tree.nodes[activeNodeId];
    setResetSig((n) => n + 1);
    setLessonStatus({
      kind: 'wrong',
      hint: primaryNode?.comment || activeNode?.comment || undefined,
      expectedSan: primaryNode?.san,
    });
    return true;
  };

  const handleBoardMove = (from: string, to: string) => {
    setThreatPreviewFen(null);
    setHoverPreview(null);
    setAssistedShapes([]);
    const activeFenForMove = calcMode ? calcTipFen : currentFen;
    if (isLegalPromotion(activeFenForMove, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    if (tryRecordCalcMove(from, to)) return;
    if (checkInlineRetryMove(from, to)) return;
    if (checkReplayTrainingMove(from, to)) return;
    if (checkInteractiveMove(from, to)) return;
    applySandboxMove(from, to);
  };

  const handleImport = () => {
    const raw = importText.trim();
    if (!raw) return;
    setImportErr(null);
    setThreatPreviewFen(null);
    setShowThreat(false);
    setHoverPreview(null);
    setInlineRetry(null);
    setReplayTraining((prev) => ({ ...prev, active: false }));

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
      setLessonStatus(null);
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

  const activeUserShapes = useMemo<DrawShape[]>(() => {
    const raw =
      activeNodeId === 'root' ? tree.rootShapes : tree.nodes[activeNodeId]?.shapes;
    if (!raw || raw.length === 0) return [];
    return raw.map((s) => ({
      orig: s.orig as Key,
      ...(s.dest ? { dest: s.dest as Key } : {}),
      brush: s.brush,
    }));
  }, [tree, activeNodeId]);

  const handleShapesChange = (shapes: DrawShape[]) => {
    const validBrushes = new Set<AnnotationBrush>(['green', 'red', 'blue', 'yellow']);
    const mapped: BoardAnnotationShape[] = [];
    for (const s of shapes) {
      if (!s.orig || typeof s.orig !== 'string') continue;
      const brush: AnnotationBrush =
        s.brush && validBrushes.has(s.brush as AnnotationBrush)
          ? (s.brush as AnnotationBrush)
          : 'green';
      mapped.push({
        orig: s.orig,
        ...(s.dest && s.dest !== s.orig ? { dest: s.dest } : {}),
        brush,
      });
    }
    setTreeState((prev) => ({
      ...prev,
      tree: setNodeShapes(prev.tree, prev.activeNodeId, mapped),
    }));
  };

  const unifiedPgn = useMemo(
    () =>
      buildUnifiedPgn({
        tree,
        analysis,
        headers: {
          ...pgnHeaders,
          White: review.whiteName ?? pgnHeaders.White ?? whiteName,
          Black: review.blackName ?? pgnHeaders.Black ?? blackName,
          ...(review.result ? { Result: review.result } : {}),
        },
        lang,
      }),
    [tree, analysis, pgnHeaders, review.whiteName, review.blackName, review.result, whiteName, blackName, lang]
  );

  const [maiaPreview, setMaiaPreview] = useState('');
  const [showConceptArrows, setShowConceptArrows] = useState(false);
  const arrows = useMemo(() => {
    if (tracked?.mode === 'interactive' && lessonStatus?.kind !== 'done') return [];
    if (inlineRetry && inlineRetry.status !== 'solved') return [];
    if (replayTraining.active && !replayTraining.manualDetour) {
      if (replayTraining.hintPiece) {
        const expectedId =
          activeNodeId === 'root' ? tree.rootChildren[0] : tree.nodes[activeNodeId]?.children[0];
        const expectedNode = expectedId ? tree.nodes[expectedId] : undefined;
        if (expectedNode && expectedNode.uci.length >= 2) {
          return [{ orig: expectedNode.uci.slice(0, 2) as Key, brush: 'yellow' as const }];
        }
      }
      return [];
    }
    if (calcMode) {
      return calcMoves.map((m, i) => ({
        orig: m.uci.slice(0, 2) as Key,
        dest: m.uci.slice(2, 4) as Key,
        brush: (i % 2 === 0 ? 'blue' : 'yellow') as 'blue' | 'yellow',
      }));
    }
    if (hoverPreview?.arrow) return [hoverPreview.arrow];
    if (maiaPreview) {
      return [{ orig: maiaPreview.slice(0, 2) as Key, dest: maiaPreview.slice(2, 4) as Key, brush: 'blue' as const }];
    }

    let base: DrawShape[] = [];
    const preferLiveLines = (!showMainlineAnalysis || showLiveDuringAnalysis) && Boolean(liveEval);
    if (preferLiveLines && liveEval) {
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
    } else if (selectedAnalyzedMove) {
      base = [...buildAnalysisArrows(selectedAnalyzedMove)];
    }

    if (showThreat && threatMove && threatMove.uci.length >= 4) {
      const orig = threatMove.uci.slice(0, 2) as Key;
      const dest = threatMove.uci.slice(2, 4) as Key;
      if (!base.some((a) => a.orig === orig && a.dest === dest)) {
        base.push({ orig, dest, brush: 'red' });
      }
    }
    if (showConceptArrows) {
      const cShapes = getConceptArrows(currentFen);
      for (const cs of cShapes) {
        base.push({
          orig: cs.orig as Key,
          ...(cs.dest ? { dest: cs.dest as Key } : {}),
          brush: cs.brush,
        });
      }
    }
    if (assistedShapes.length > 0) {
      base = [...base, ...assistedShapes];
    }
    return base;
  }, [
    tracked?.mode,
    lessonStatus?.kind,
    inlineRetry,
    replayTraining.active,
    replayTraining.manualDetour,
    replayTraining.hintPiece,
    activeNodeId,
    tree.rootChildren,
    tree.nodes,
    calcMode,
    calcMoves,
    hoverPreview,
    maiaPreview,
    showMainlineAnalysis,
    showLiveDuringAnalysis,
    selectedAnalyzedMove,
    liveEval,
    multiPvCount,
    showThreat,
    threatMove,
    showConceptArrows,
    currentFen,
    assistedShapes,
  ]);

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
    <div className="analysis-page min-h-full bg-zemin text-metin flex flex-col">
      <header className="analysis-header flex items-center justify-between px-3 py-2.5 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors"
            aria-label={uiText("Geri", "Back")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <PageHeader
            title={<>
              <span className="sm:hidden">{t('nav.analysis')}</span>
              <span className="hidden sm:block truncate">{review.result ? `${en ? "Game analysis" : "Maç analizi"} (${review.result})` : (en ? 'Analysis board and FEN / PGN' : 'Analiz tahtası ve FEN / PGN')}</span>
            </>}
            description={<span className="break-words line-clamp-2">{opening ? `${opening.eco} — ${localizeOpeningName(opening.name, en)}` : review.openingLabel || (en ? 'Free analysis' : 'Serbest analiz')}</span>}
          />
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
      {tracked && (() => {
        const chList = tracked.chapters ?? [];
        const chIdx = chList.findIndex((c) => c.id === tracked.chapterId);
        const hasPrev = chIdx > 0;
        const hasNext = chIdx >= 0 && chIdx < chList.length - 1;
        return (
          <div className="px-3 py-1.5 flex flex-wrap items-center gap-2 text-xs border-b border-cizgi bg-yuzey-2/50">
            {chList.length > 1 && chIdx >= 0 && (
              <div className="inline-flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={!hasPrev}
                  onClick={() => hasPrev && loadStudyChapter(chList[chIdx - 1], { studyId: tracked.studyId, chapters: chList })}
                  className="p-1 rounded bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-35"
                  title={en ? 'Previous chapter' : 'Önceki bölüm'}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-mono text-[11px] text-metin-soluk px-1">
                  {en ? 'Ch' : 'Bölüm'} {chIdx + 1}/{chList.length}
                </span>
                <button
                  type="button"
                  disabled={!hasNext}
                  onClick={() => hasNext && loadStudyChapter(chList[chIdx + 1], { studyId: tracked.studyId, chapters: chList })}
                  className="p-1 rounded bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-35"
                  title={en ? 'Next chapter' : 'Sonraki bölüm'}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <span className="truncate font-medium">{tracked.title}</span>
            {tracked.mode === 'interactive' && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-safran/15 border border-safran/40 text-safran text-[10px] font-semibold">
                <GraduationCap className="w-3 h-3" /> {en ? 'Interactive lesson' : 'Etkileşimli ders'}
              </span>
            )}
            <span role="status" className={saveState === 'failed' ? 'text-tehlike' : 'text-ana'}>
              {saveState === 'failed'
                ? uiText('Kaydedilemedi', 'Save failed')
                : saveState === 'saving'
                  ? uiText('Kaydediliyor…', 'Saving…')
                  : uiText('Otomatik kayıt açık', 'Autosave on')}
            </span>
            <button
              type="button"
              className="ml-auto text-metin-soluk underline"
              onClick={() => {
                setTracked(null);
                setLessonStatus(null);
              }}
            >
              {uiText('Otomatik kaydı durdur', 'Stop autosaving')}
            </button>
          </div>
        );
      })()}
      {tracked?.mode === 'interactive' && lessonStatus && (
        <div
          className={`px-3 py-2 border-b text-xs flex flex-wrap items-center justify-between gap-2 ${
            lessonStatus.kind === 'done'
              ? 'bg-ana/10 border-ana/35 text-ana'
              : lessonStatus.kind === 'wrong'
                ? 'bg-tehlike/10 border-tehlike/35 text-tehlike'
                : 'bg-safran/10 border-safran/35 text-metin'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <GraduationCap className="w-4 h-4 shrink-0" />
            {lessonStatus.kind === 'prompt' && (
              <span className="font-medium">
                {en
                  ? 'Find the study mainline move on the board.'
                  : 'Çalışmanın ana hat hamlesini tahtada oyna.'}
              </span>
            )}
            {lessonStatus.kind === 'wrong' && (
              <span className="font-medium">
                {en ? 'Not the lesson move — try again.' : 'Ders hamlesi bu değil — tekrar dene.'}
                {lessonStatus.hint && (
                  <span className="ml-2 text-metin inline-flex items-center gap-1">
                    <Lightbulb className="w-3.5 h-3.5 text-safran" />
                    {lessonStatus.hint}
                  </span>
                )}
              </span>
            )}
            {lessonStatus.kind === 'done' && (
              <span className="font-semibold">
                {en ? 'Chapter lesson complete!' : 'Bölüm dersi tamamlandı!'}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {lessonStatus.kind === 'wrong' && lessonStatus.expectedSan && (
              <button
                type="button"
                onClick={() => {
                  const nextId =
                    activeNodeId === 'root' ? tree.rootChildren[0] : tree.nodes[activeNodeId]?.children[0];
                  if (nextId) {
                    setTreeState((prev) => ({ ...prev, activeNodeId: nextId }));
                    const afterId = tree.nodes[nextId]?.children[0];
                    setLessonStatus(afterId ? { kind: 'prompt' } : { kind: 'done' });
                  }
                }}
                className="px-2 py-1 rounded-lg bg-yuzey border border-cizgi text-metin text-[11px] font-medium hover:border-ana/50"
              >
                {en ? `Show (${lessonStatus.expectedSan})` : `Göster (${lessonStatus.expectedSan})`}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (lessonReplyTimerRef.current) {
                  window.clearTimeout(lessonReplyTimerRef.current);
                  lessonReplyTimerRef.current = null;
                }
                const orient = tracked.orientation ?? 'white';
                const initTurn = tree.initialFen.split(' ')[1] === 'b' ? 'black' : 'white';
                const startNodeId =
                  initTurn !== orient && tree.rootChildren[0] ? tree.rootChildren[0] : 'root';
                const nextExpected =
                  startNodeId === 'root'
                    ? tree.rootChildren[0]
                    : tree.nodes[startNodeId]?.children[0];
                setTreeState((prev) => ({ ...prev, activeNodeId: startNodeId }));
                setLessonStatus(nextExpected ? { kind: 'prompt' } : { kind: 'done' });
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey border border-cizgi text-metin text-[11px] font-medium hover:border-ana/50"
            >
              <RotateCw className="w-3 h-3" /> {en ? 'Restart' : 'Baştan'}
            </button>
            <button
              type="button"
              onClick={() => {
                setTracked((prev) => (prev ? { ...prev, mode: 'normal' } : null));
                setLessonStatus(null);
              }}
              className="px-2 py-1 rounded-lg bg-yuzey border border-cizgi text-metin-soluk text-[11px] hover:text-metin"
            >
              {en ? 'Free explore' : 'Serbest incele'}
            </button>
          </div>
        </div>
      )}

      {replayTraining.active && (
        <ReplayTrainingBar
          en={en}
          side={replayTraining.side}
          manualDetour={replayTraining.manualDetour}
          attempts={replayTraining.attempts}
          totalScore={replayTraining.totalScore}
          exactMatches={replayTraining.exactMatches}
          hintPieceText={replayTraining.hintPiece}
          lastFeedback={replayTraining.lastFeedback}
          isComplete={
            !(activeNodeId === 'root' ? tree.rootChildren[0] : tree.nodes[activeNodeId]?.children[0])
          }
          onChangeSide={(nextSide) => startReplayTraining(nextSide)}
          onRequestHint={handleReplayHint}
          onSkipMove={handleReplaySkip}
          onToggleDetour={() => {
            setReplayTraining((prev) => {
              if (!prev.manualDetour) {
                return { ...prev, manualDetour: true, savedNodeId: activeNodeId };
              }
              if (prev.savedNodeId) {
                setTreeState((tPrev) => ({ ...tPrev, activeNodeId: prev.savedNodeId! }));
              }
              return { ...prev, manualDetour: false, savedNodeId: null };
            });
          }}
          onRestart={() => startReplayTraining(replayTraining.side)}
          onExit={() => setReplayTraining((prev) => ({ ...prev, active: false, manualDetour: false }))}
        />
      )}

      {inlineRetry && (
        <div
          className={`px-3 py-2 border-b text-xs flex flex-wrap items-center justify-between gap-2 ${
            inlineRetry.status === 'solved'
              ? 'bg-ana/10 border-ana/35 text-ana'
              : inlineRetry.status === 'wrong'
                ? 'bg-tehlike/10 border-tehlike/35 text-tehlike'
                : 'bg-safran/10 border-safran/35 text-metin'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 shrink-0" />
            {inlineRetry.status === 'prompt' && (
              <span className="font-medium">
                {en
                  ? `Find a better move than ${inlineRetry.move.san} directly on the board.`
                  : `Tahtada ${inlineRetry.move.san} yerine daha iyi hamleyi bul.`}
              </span>
            )}
            {inlineRetry.status === 'wrong' && (
              <span className="font-medium">
                {en
                  ? `${inlineRetry.triedSan} is not the strongest continuation — try again.`
                  : `${inlineRetry.triedSan} en güçlü devam değil — tekrar dene.`}
              </span>
            )}
            {inlineRetry.status === 'solved' && (
              <span className="font-semibold">
                {en
                  ? `Found it! ${inlineRetry.triedSan} beats ${inlineRetry.move.san}.`
                  : `Harika! ${inlineRetry.triedSan}, ${inlineRetry.move.san} hamlesinden çok daha güçlü.`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {inlineRetry.status !== 'solved' && inlineRetry.move.bestMoveSan && (
              <button
                type="button"
                onClick={() => {
                  const u = inlineRetry.move.bestMoveUci;
                  setInlineRetry({
                    move: inlineRetry.move,
                    status: 'solved',
                    triedSan: inlineRetry.move.bestMoveSan,
                  });
                  if (u && u.length >= 4) {
                    applySandboxMove(
                      u.slice(0, 2),
                      u.slice(2, 4),
                      u.length > 4 ? (u[4] as PromotionPiece) : undefined
                    );
                  }
                }}
                className="px-2 py-1 rounded-lg bg-yuzey border border-cizgi text-metin text-[11px] font-medium hover:border-ana/50"
              >
                {en ? `Show (${inlineRetry.move.bestMoveSan})` : `Göster (${inlineRetry.move.bestMoveSan})`}
              </button>
            )}
            <button
              type="button"
              onClick={() => setInlineRetry(null)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-yuzey border border-cizgi text-metin-soluk hover:text-metin text-[11px]"
            >
              <X className="w-3 h-3" /> {en ? 'Close' : 'Kapat'}
            </button>
          </div>
        </div>
      )}

      <main className="analysis-main flex-1 w-full max-w-5xl mx-auto p-2 sm:p-4 space-y-3 sm:space-y-4">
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
                className="min-h-11 px-3.5 py-1.5 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-semibold"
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
            onPlayFromFen={onPlayBotFromFen}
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
              evalBar={
                <EvalBar
                  evaluation={
                    (replayTraining.active && !replayTraining.manualDetour) ||
                    (inlineRetry && inlineRetry.status !== 'solved')
                      ? undefined
                      : activeEval
                  }
                  flipped={flipped}
                />
              }
              board={
                <div className="relative w-full h-full">
                  <Board
                    fill
                    fen={threatPreviewFen ?? hoverPreview?.fen ?? currentFen}
                    orientation={flipped ? 'black' : 'white'}
                    theme={settings.boardTheme}
                    movableColor="both"
                    lastMove={threatPreviewFen ? undefined : (hoverPreview?.lastMove ?? currentLastMove)}
                    arrows={threatPreviewFen ? [] : arrows}
                    userShapes={threatPreviewFen || hoverPreview ? [] : activeUserShapes}
                    eraseOnMovablePieceClick={false}
                    onShapesChange={threatPreviewFen || hoverPreview ? undefined : handleShapesChange}
                    onSelectSquare={handleSelectBoardSquare}
                    resetSignal={resetSig}
                    onMove={handleBoardMove}
                  />
                  {threatPreviewFen && (
                    <button
                      type="button"
                      onClick={() => setThreatPreviewFen(null)}
                      className="absolute top-2 left-2 z-20 px-2.5 py-1 rounded-lg bg-tehlike text-tehlike-ustu text-[11px] font-semibold shadow-md"
                    >
                      {en ? 'Threat preview · Back' : 'Tehdit önizlemesi · Geri dön'}
                    </button>
                  )}
                </div>
              }
              overlay={
                pendingPromo ? (
                  <PromotionModal
                    color={turnColor}
                    onSelect={(piece) => {
                      const promo = pendingPromo;
                      setPendingPromo(null);
                      if (tryRecordCalcMove(promo.from, promo.to, piece)) return;
                      if (checkInlineRetryMove(promo.from, promo.to, piece)) return;
                      if (checkReplayTrainingMove(promo.from, promo.to, piece)) return;
                      if (!checkInteractiveMove(promo.from, promo.to, piece)) {
                        applySandboxMove(promo.from, promo.to, piece);
                      }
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

            {/* Sağ kolon — Sadeleştirilmiş 3 Bölgeli Analiz Masası */}
            <div className="analysis-panel space-y-3 min-w-0">
              <div className="choice-bar" role="group" aria-label={uiText('Analiz bölümleri', 'Analysis sections')}>
                {([
                  ['coach', uiText('İncele', 'Review'), ''],
                  ['moves', uiText('Hamleler', 'Moves'), 'lg:hidden'],
                  ['tools', uiText('Araçlar', 'Tools'), ''],
                ] as const).map(([id, label, extraClass]) => (
                  <button
                    key={id}
                    type="button"
                    className={extraClass || undefined}
                    aria-pressed={panel === id}
                    onClick={() => setPanel(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <section
                className={
                  panel === 'coach'
                    ? 'space-y-3'
                    : panel === 'moves'
                      ? 'hidden lg:block space-y-3'
                      : 'hidden'
                }
              >
              {/* ChessBase Stüdyo Araç Şeridi (Destekli Analiz, Hesaplama, Tekrar Antrenmanı, Taktik Analiz) */}
              <div className="analysis-mode-toggles flex flex-wrap items-center gap-1.5 bg-yuzey border border-cizgi rounded-xl p-2 text-[11px]">
                <button
                  type="button"
                  aria-pressed={assistedAnalysis}
                  onClick={() => {
                    setAssistedAnalysis((v) => !v);
                    setAssistedShapes([]);
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-semibold transition-colors ${
                    assistedAnalysis
                      ? 'bg-ana/15 border-ana text-ana'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                  title={
                    en
                      ? 'Assisted Analysis: click any piece to color-code its legal targets (green/yellow/red)'
                      : 'Destekli Analiz: bir taşa tıkla, yasal hedef karelerini yeşil/sarı/kırmızı gör'
                  }
                >
                  <Crosshair className="w-3 h-3" />
                  <span>{en ? 'Assisted' : 'Destekli'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={calcMode}
                  onClick={() => {
                    setCalcMode((v) => {
                      const next = !v;
                      if (!next) {
                        setCalcMoves([]);
                        setCalcEvalText(null);
                      }
                      return next;
                    });
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-semibold transition-colors ${
                    calcMode
                      ? 'bg-safran/20 border-safran text-safran'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                  }`}
                  title={
                    en
                      ? 'Invisible Calculation: enter candidate moves mentally without moving pieces, then verify with Stockfish'
                      : 'Görünmez Hesaplama: taşları oynatmadan zihninden varyant gir, sonra Stockfish ile doğrula'
                  }
                >
                  <Brain className="w-3 h-3" />
                  <span>{en ? 'Calculate' : 'Hesapla'}</span>
                </button>
                {totalPlies > 0 && (
                  <button
                    type="button"
                    aria-pressed={replayTraining.active}
                    onClick={() => {
                      if (replayTraining.active) {
                        setReplayTraining((prev) => ({ ...prev, active: false, manualDetour: false }));
                      } else {
                        startReplayTraining();
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-semibold transition-colors ${
                      replayTraining.active
                        ? 'bg-ana text-ana-ustu border-ana'
                        : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                    }`}
                    title={
                      en
                        ? 'Replay Training: guess each move of this game with instant grading'
                        : 'Tekrar Antrenmanı: bu maçın hamlelerini sırayla tahmin et'
                    }
                  >
                    <Trophy className="w-3 h-3" />
                    <span>{en ? 'Replay' : 'Tahmin'}</span>
                  </button>
                )}
                {analysis && (
                  <button
                    type="button"
                    onClick={() => void handleTacticalAnalysis()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-cizgi bg-zemin hover:border-ana/60 text-metin font-semibold transition-colors"
                    title={
                      en
                        ? 'Tactical Analysis: auto-insert NAGs, arrows, notes and best-line branches into the PGN tree'
                        : 'Taktik Analiz: tüm hatalara otomatik varyant dalı, NAG, ok ve açıklama ekle'
                    }
                  >
                    <Wand2 className="w-3 h-3 text-safran" />
                    <span>{en ? 'Tactical PGN' : 'Taktik PGN'}</span>
                  </button>
                )}
                {activeUserShapes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleShapesChange([])}
                    className="ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-cizgi bg-zemin hover:border-tehlike/50 text-metin-soluk hover:text-tehlike text-[10px] font-semibold transition-colors"
                    title={en ? 'Clear drawn arrows on this move' : 'Bu hamledeki çizili okları temizle'}
                  >
                    <Eraser className="w-3 h-3" />
                    <span>{en ? 'Clear arrows' : 'Okları sil'}</span>
                  </button>
                )}
              </div>

              {tacticalNotice && (
                <div className="px-3 py-2 rounded-xl bg-ana/10 border border-ana/35 text-xs text-ana font-medium">
                  {tacticalNotice}
                </div>
              )}

              {calcMode && (
                <div className="bg-yuzey border border-safran/50 rounded-xl p-2.5 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-safran inline-flex items-center gap-1">
                      <Brain className="w-3.5 h-3.5" />
                      {en ? 'Mental calculation line' : 'Zihinsel hesaplama hattı'}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={calcMoves.length === 0 || calcChecking}
                        onClick={() => void handleVerifyCalc()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-ana text-ana-ustu text-[11px] font-semibold disabled:opacity-40"
                      >
                        <Check className="w-3 h-3" />
                        {calcChecking ? (en ? 'Checking…' : 'Kontrol…') : en ? 'Verify' : 'Doğrula'}
                      </button>
                      <button
                        type="button"
                        disabled={calcMoves.length === 0}
                        onClick={handleApplyCalcToBoard}
                        className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-metin text-[11px] font-medium disabled:opacity-40"
                      >
                        {en ? 'Play line' : 'Tahtaya aktar'}
                      </button>
                      <button
                        type="button"
                        disabled={calcMoves.length === 0}
                        onClick={() => {
                          setCalcMoves((prev) => prev.slice(0, -1));
                          setCalcEvalText(null);
                        }}
                        className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-metin-soluk text-[11px] disabled:opacity-40"
                      >
                        {en ? 'Undo' : 'Geri'}
                      </button>
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-metin flex flex-wrap items-center gap-1.5">
                    {calcMoves.length === 0 ? (
                      <span className="text-metin-soluk">
                        {en
                          ? 'Drag moves on the board — pieces stay still while your line is tracked.'
                          : 'Tahtada hamleleri sürükle — taşlar sabit kalırken hattın kaydedilir.'}
                      </span>
                    ) : (
                      <>
                        {calcMoves.map((m, idx) => (
                          <span key={`${idx}-${m.uci}`} className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi">
                            {idx + 1}. {m.san}
                          </span>
                        ))}
                        {calcEvalText && (
                          <span className="px-2 py-0.5 rounded bg-ana/15 border border-ana/40 text-ana font-bold">
                            Stockfish: {calcEvalText}
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}

              {!mistakeTrainerOpen && !(replayTraining.active && !replayTraining.manualDetour) && (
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
              {!(replayTraining.active && !replayTraining.manualDetour) && (
                <PositionSummaryCard
                  fen={currentFen}
                  en={en}
                  showThreat={showThreat}
                  threatLoading={threatLoading}
                  threatMove={threatMove}
                  onToggleThreat={() => setShowThreat((s) => !s)}
                  showConceptArrows={showConceptArrows}
                  onToggleConceptArrows={() => setShowConceptArrows((s) => !s)}
                  onPlayThreatLine={handlePlayThreatLine}
                  onPreviewThreatLine={handlePreviewThreatLine}
                />
              )}
              {atlas && onAtlas && activeNodeId !== 'root' && <button className="btn btn-ikincil" onClick={() => onAtlas(atlas.id)}>
                {en ? 'Pawn atlas' : 'Piyon atlası'} · {en ? atlas.labelEn : atlas.labelTr}
              </button>}
              {deviation && <CourseDeparture item={deviation} open={onOpenOpeningCourse} />}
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
                      if (totalPlies) return void runFullAnalysis();
                      setShowImport(true);
                      requestAnimationFrame(() => importInput.current?.focus());
                    }}
                    className="inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-40 text-xs font-semibold text-ana-ustu shrink-0"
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

              {!mistakeTrainerOpen && !analyzing && !(replayTraining.active && !replayTraining.manualDetour) && (
                <MaiaAnalysis flipped={flipped} review={onMainline ? analysis?.moves[clampedPly] : undefined} fen={currentFen} fens={pathFens} ply={clampedPly}
                  engine={showMainlineAnalysis && analysis ? analysis.moves[clampedPly]?.bestMoveUci : liveEval?.bestMove}
                  jump={setSelectedPly}
                  played={onMainline ? replay.moves[clampedPly] : undefined} preview={maiaPreview} onPreview={setMaiaPreview}
                  onExploreLine={applySandboxLine} />
              )}

              {/* Aday Hamleler (Lichess Bulut + Yerel Stockfish MultiPV 1/3/5 + Buddy + Hover Preview) */}
              {showMainlineAnalysis && !analyzing && !(replayTraining.active && !replayTraining.manualDetour) && (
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
              {(!showMainlineAnalysis || showLiveDuringAnalysis) && !analyzing && !(replayTraining.active && !replayTraining.manualDetour) && (
                <SandboxEngineLinesCard
                  en={en}
                  currentFen={currentFen}
                  liveEval={liveEval}
                  multiPvCount={multiPvCount}
                  cloudEnabled={cloudEnabled}
                  enginePaused={enginePaused}
                  targetDepth={targetDepth}
                  onToggleMultiPv={() => setMultiPvCount((c) => (c === 1 ? 3 : c === 3 ? 5 : 1))}
                  onForceLocal={() => setForceLocal(true)}
                  onTogglePause={() => setEnginePaused((p) => !p)}
                  onGoDeeper={() => {
                    setEnginePaused(false);
                    setForceLocal(true);
                    setTargetDepth((d) => Math.min(22, Math.max(d, liveEval?.depth ?? d) + 4));
                  }}
                  onToggleCloud={() => {
                    setForceLocal(false);
                    setLiveEval(undefined);
                    setCloudAnalysisEnabled(!cloudEnabled);
                    setCloudEnabled(!cloudEnabled);
                  }}
                  onPlayMove={applySandboxMove}
                  onPlayLine={applySandboxLine}
                  onPreviewUcis={handlePreviewUcis}
                />
              )}

              {/* Lichess Syzygy Tam Tablo veya Açılış Kaşifi (Masters / Lichess / Kendi Oyunlarım) */}
              {!(replayTraining.active && !replayTraining.manualDetour) && (
                <SandboxExplorerCard
                  en={en}
                  isEndgame7={isEndgame7}
                  tablebaseText={tablebaseText}
                  tablebaseMoves={tablebaseMoves}
                  explorerTab={explorerTab}
                  onChangeExplorerTab={setExplorerTab}
                  lichessRating={lichessRating}
                  lichessSpeed={lichessSpeed}
                  onChangeLichessFilter={(rating, speed) => {
                    setLichessRating(rating);
                    setLichessSpeed(speed);
                  }}
                  explorerMoves={explorerMoves}
                  explorerAuthRequired={explorerAuthRequired}
                  explorerTopGames={explorerTopGames}
                  onOpenTopGame={(id, startReplay) => void handleOpenTopGame(id, startReplay)}
                  onPlayMove={applySandboxMove}
                  onPreviewUci={(uci) => handlePreviewUcis(uci ? [uci] : null)}
                />
              )}

              {showMainlineAnalysis && analysis && !(replayTraining.active && !replayTraining.manualDetour) ? (
                <PostGameAnalysisSection
                  userColor={userColor}
                  analysis={analysis}
                  selectedPly={clampedPly}
                  pgn={pgnWithClocks}
                  unifiedPgn={unifiedPgn}
                  opening={opening}
                  result={review.result}
                  whiteName={whiteName}
                  blackName={blackName}
                  finalFen={replay.fens[replay.fens.length - 1]}
                  hideMoveList={true}
                  onSelectPly={setSelectedPly}
                  onPlayLineFromPly={handlePlayLineFromPly}
                  onStartMistakeTrainer={() => setMistakeTrainerOpen(true)}
                  onRetryMoveInline={startInlineRetry}
                  onPlayFromFen={onPlayBotFromFen}
                  onReanalyzeDeeper={() => void runFullAnalysis(Math.min(22, analysisDepthRef.current + 4))}
                />
              ) : null}

              </section>
              <section
                className={
                  panel === 'moves'
                    ? 'space-y-2'
                    : 'hidden lg:block space-y-2'
                }
              >
                <h2 className="baslik-bolum section-label">{uiText('Hamleler ve varyantlar', 'Moves and variations')}</h2>
              <VariationMoveTree
                tree={tree}
                activeNodeId={activeNodeId}
                headers={pgnHeaders}
                unifiedPgn={unifiedPgn}
                analysis={analysis}
                commentFocusSignal={commentFocusSignal}
                hideNavControls={true}
                maxHeightClass="h-64"
                onSelectNode={(nodeId) => {
                  setThreatPreviewFen(null);
                  setHoverPreview(null);
                  setTreeState((prev) => ({ ...prev, activeNodeId: nodeId }));
                }}
                onToggleNag={handleToggleNag}
                onSetComment={handleSetComment}
                onPromoteVariation={handlePromoteVariation}
                onPromoteOneLevel={handlePromoteOneLevel}
                onDeleteVariation={handleDeleteVariation}
                onTruncateFromNode={handleTruncateFromNode}
                onReorderVariation={handleReorderVariation}
              />
              </section>

              <div className="bg-yuzey border border-cizgi rounded-xl p-2.5">
                <KeyboardMoveInput
                  fen={calcMode ? calcTipFen : currentFen}
                  inputRef={moveInputRef}
                  onPlayMove={(from, to, promotion) => {
                    setThreatPreviewFen(null);
                    setHoverPreview(null);
                    setAssistedShapes([]);
                    if (tryRecordCalcMove(from, to, promotion)) return;
                    if (checkInlineRetryMove(from, to, promotion)) return;
                    if (checkReplayTrainingMove(from, to, promotion)) return;
                    if (checkInteractiveMove(from, to, promotion)) return;
                    applySandboxMove(from, to, promotion);
                  }}
                />
              </div>

              <section hidden={panel !== 'tools'} className="analysis-actions">
              <SandboxToolsCard
                en={en}
                title={t('analysis.boardTools')}
                initialFen={tree.initialFen === STANDARD_START_FEN ? undefined : tree.initialFen}
                clampedPly={clampedPly}
                pgn={effectivePgn}
                unifiedPgn={unifiedPgn}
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
            currentOrientation={flipped ? 'black' : 'white'}
            onTrack={(studyId, chapter, allChapters) => {
              setTracked({
                studyId,
                chapterId: chapter.id,
                title: chapter.title,
                mode: chapter.mode ?? 'normal',
                orientation: chapter.orientation ?? (flipped ? 'black' : 'white'),
                chapters: allChapters,
              });
              setSaveState('saved');
            }}
            onChapterMetaChange={(studyId, chapter, allChapters) => {
              if (tracked?.studyId === studyId && tracked.chapterId === chapter.id) {
                const nextMode = chapter.mode ?? 'normal';
                const nextOrient = chapter.orientation ?? 'white';
                setTracked({
                  studyId,
                  chapterId: chapter.id,
                  title: chapter.title,
                  mode: nextMode,
                  orientation: nextOrient,
                  chapters: allChapters,
                });
                setFlipped(nextOrient === 'black');
                if (nextMode === 'interactive') {
                  const nextId =
                    activeNodeId === 'root' ? tree.rootChildren[0] : tree.nodes[activeNodeId]?.children[0];
                  setLessonStatus(nextId ? { kind: 'prompt' } : { kind: 'done' });
                } else {
                  setLessonStatus(null);
                }
              }
            }}
            onRemove={(studyId, chapterId) => {
              if (tracked?.studyId === studyId && (!chapterId || tracked.chapterId === chapterId)) {
                setTracked(null);
                setLessonStatus(null);
              }
            }}
            onClose={() => setStudyOpen(false)}
            onLoadChapter={(ch) => loadStudyChapter(ch)}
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
