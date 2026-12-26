import { prepareOpeningPaths } from '../utils/prepareOpeningPaths';
import { MoveNote } from './MoveNote';
import { OpeningDecisions } from './OpeningDecisions';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Chess, type Square } from 'chess.js';
import type { Key } from '@lichess-org/chessground/types';
import type { DrawShape } from '@lichess-org/chessground/draw';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Library,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ChartNoAxesCombined,
  FlipHorizontal2,
  GitBranch,
  KeyRound,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  X,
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
  importMultiPgnIntoRepertoire,
  importPgnIntoRepertoire,
} from '../utils/repertoire';
import { downloadTextFile } from '../utils/annotatedPgn';
import { exportRepertoireToPgn, State, summarizeRepertoireMaturity } from '../utils/repertoireStats';
import { RepertoireCoverage } from './openings/RepertoireCoverage';
import { OpeningReportCard } from './openings/OpeningReportCard';
import { RepertoireGapFinder } from './openings/RepertoireGapFinder';
import { RepertoireTreeBrowser } from './openings/RepertoireTreeBrowser';
import { useOpeningReview } from '../hooks/useOpeningReview';
import { branchReviewQueue, cramReviewQueue, Rating, reviewQueue } from '../utils/openingReview';
import { OpeningCatalog, OpeningPlan, ExplorerMoveList } from './OpeningCatalog';
import { familyOf, openingIndex, replayLine, notation, continuations } from '../utils/openingStudy';
import { copyToClipboard, isLegalPromotion } from '../utils/chessHelpers';
import { Coverage, PracticalTree, RatingFilters } from './PracticalTree';
import type { BookFilters, BranchStep } from '../utils/practicalBook';
import { queryPracticalSample } from '../utils/practicalBookClient';
import { GamePractice } from './GamePractice';
import type { PracticePosition } from '../utils/gamePractice';
import { LineWorkout } from './LineWorkout';
import { StudyShelf, WorkoutBar } from './StudyShelf';
import { readStudies, rememberLine, storeStudies, type WorkoutSide } from '../utils/openingWorkout';
import './openingStudio.css';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { PromotionModal } from './PromotionModal';

interface OpeningsRepertoireViewProps {
  libraryVersion: number;
  initialTab?: 'explorer' | 'repertoire' | 'review';
  onOpenImport: () => void;
  settings: UserSettings;
  onBack: () => void;
  onOpenSettings: () => void;
  onAnalyze: (pgn: string) => void;
  onOpenLichess?: () => void;
  onPlayFromFen?: (fen: string) => void;
  onStartOpeningPuzzles?: () => void;
}

type HistoryStep = ReturnType<typeof replayLine>[number];

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export function OpeningsRepertoireView({
  libraryVersion,
  initialTab,
  onOpenImport,
  settings,
  onBack,
  onOpenSettings,
  onOpenLichess,
  onAnalyze,
  onPlayFromFen,
  onStartOpeningPuzzles,
}: OpeningsRepertoireViewProps) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'explorer' | 'repertoire' | 'review'>(initialTab ?? 'explorer');
  const [flipped, setFlipped] = useState(false);

  // Tahta pozisyon gecmisi (Kasif / Repertuvarim modlari icin)
  const en = lang === 'en';
  const [studies,setStudies] = useState(readStudies);
  const [training,setTraining] = useState<WorkoutSide>();
  const [line, setLine] = useState<HistoryStep[]>([]);
  const [cursor, setCursor] = useState(0);
  const steps = useMemo(() => line.slice(0, cursor), [line, cursor]);
  const selectedMoves = steps.map(m => m.san).join(' ');
  const [previewUci, setPreviewUci] = useState('');
  const [playerSide, setPlayerSide] = useState<'w'|'b'|'both'>('both');
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const currentFen = steps.length > 0 ? steps[steps.length - 1].fenAfter : START_FEN;
  const lastMove: [Key, Key] | undefined =
    steps.length > 0 ? [steps[steps.length - 1].from, steps[steps.length - 1].to] : undefined;

  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [ecoDict, setEcoDict] = useState<Record<string, OpeningInfo>>({});
  const [explorerSource, setExplorerSource] = useState<ExplorerSourceKind>(() =>
    cloudAnalysisEnabled() && hasExplorerAuth() ? 'masters' : 'offline_eco'
  );
  const [treeSide, setTreeSide] = useState<'w'|'b'>();
  const [treeDepth, setTreeDepth] = useState(6);
  const [sampleData, setSampleData] = useState<{
    fen: string;
    rating: number;
    speed: string;
    dates: Record<string, number>;
    moves: ExplorerMoveItem[];
  } | null>(null);
  const [filters, setFilters] = useState<BookFilters>({rating:0,speed:''});
  const [explorerMoves, setExplorerMoves] = useState<ExplorerMoveItem[]>([]);
  const catalog = useMemo(() => openingIndex(ecoDict), [ecoDict]);
  const rankedMoves = useMemo(() => {
    // Derive moves synchronously so coverage never applies the previous position's moves.
    if (explorerSource === 'sample') {
      return sampleData &&
        sampleData.fen === currentFen &&
        sampleData.rating === filters.rating &&
        sampleData.speed === filters.speed
        ? sampleData.moves
        : [];
    }
    if (explorerSource !== 'offline_eco') return explorerMoves;
    const counts = continuations(catalog, steps.map(m => m.san));
    const moves = explorerMoves.map(move => ({...move, lineCount: counts.get(move.san) ?? 0}));
    // Some intermediate positions have no ECO name of their own.
    const missing = [...counts.keys()].filter(san => !moves.some(m => m.san === san));
    if (missing.length) {
      const board = new Chess(currentFen);
      for (const m of board.moves({verbose:true})) {
        if (missing.includes(m.san)) moves.push({ san:m.san, uci:m.lan, white:0, black:0, draws:0,
          total:0, source:'offline_eco', lineCount:counts.get(m.san)! });
      }
    }
    return moves.sort((a,b) => b.lineCount - a.lineCount);
  },[steps, currentFen, catalog, explorerMoves, explorerSource, sampleData, filters]);
  const [explorerOpening, setExplorerOpening] = useState<OpeningInfo | null>(null);
  const [explorerAuthRequired, setExplorerAuthRequired] = useState(false);
  const [explorerLoading, setExplorerLoading] = useState(false);
  const [tokenVersion, setTokenVersion] = useState(0);
  const [patInput, setPatInput] = useState(() => getSavedExplorerToken());
  const [storedGames, setStoredGames] = useState<StoredGameRecord[] | null>(null);

  // Repertuvar & FSRS
  const [repertoire, setRepertoire] = useState<RepertoireEntry[]>([]);
  const [repColorFilter, setRepColorFilter] = useState<'w' | 'b'>('w');
  const [previewCard, setPreviewCard] = useState<RepertoireEntry | null>(null);
  const [pgnImportText, setPgnImportText] = useState('');
  const [repNotice, setRepNotice] = useState<string | null>(null);

  const reloadRepertoire = useCallback(async () => {
    const rows = await getAllRepertoire();
    setRepertoire(rows);
  }, []);

  useEffect(() => {
    loadOpeningsDict().then(setEcoDict);
    reloadRepertoire();
  }, [reloadRepertoire]);

  useEffect(() => {
    setStoredGames(null);
    if (explorerSource !== 'my_games' || tab !== 'explorer') return;
    const controller = new AbortController();
    void getAllStoredGames(200).then(async games => {
      await prepareOpeningPaths(games, controller.signal);
      if (!controller.signal.aborted) setStoredGames(games);
    });
    return () => controller.abort();
  }, [explorerSource, libraryVersion, tab]);


  // Kasif sorgusu
  useEffect(() => {
    if (tab !== 'explorer') return;
    const controller = new AbortController();
    setPreviewUci('');
    setLoadError('');
    setExplorerMoves([]);
    setExplorerOpening(null);
    setExplorerLoading(true);
    setExplorerAuthRequired(false);

    if (explorerSource === 'sample') {
      queryPracticalSample(currentFen, filters, controller.signal).then(({ dates, moves }) => {
        if (controller.signal.aborted) return;
        setSampleData({ fen: currentFen, rating: filters.rating, speed: filters.speed, dates, moves });
      }).catch(() => {
        if (!controller.signal.aborted) setLoadError('sample');
      }).finally(() => {
        if (!controller.signal.aborted) setExplorerLoading(false);
      });
      return () => controller.abort();
    }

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
      if (!storedGames) return;
      const res = queryMyGamesExplorer(currentFen, storedGames, playerSide);
      setExplorerMoves(res.moves);
      setExplorerOpening(null);
      setExplorerLoading(false);
      return () => controller.abort();
    }

    const timer = window.setTimeout(() => {
      void queryLichessExplorer(currentFen, explorerSource, controller.signal, filters)
      .then((res) => {
        if (controller.signal.aborted) return;
        setExplorerMoves(res.moves);
        setExplorerOpening(res.opening ?? null);
        setLoadError(res.error ?? '');
        setExplorerAuthRequired(Boolean(res.authRequired));
      })
      .finally(() => {
        if (!controller.signal.aborted) setExplorerLoading(false);
      });

    }, 200);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [tab, explorerSource, currentFen, storedGames, playerSide, tokenVersion, retry, filters]);

  const currentOpeningInfo = useMemo(() => {
    if (explorerOpening) return explorerOpening;
    for (let i = steps.length - 1; i >= 0; i--) {
      const hit = ecoDict[normFen(steps[i].fenAfter)];
      if (hit) return hit;
    }
    return ecoDict[normFen(currentFen)] ?? null;
  }, [explorerOpening, steps, ecoDict, currentFen]);

  const family = familyOf(currentOpeningInfo?.name);
  const title = currentOpeningInfo && (en || !family ? currentOpeningInfo.name
    : currentOpeningInfo.name.replace(family[0], family[1]));
  const focusBoard = () => {
    if (window.innerWidth < 1024) window.scrollTo({top:0, behavior:'instant'});
  };
  const seek = (ply: number) => {
    setPreviewCard(null);
    setPendingPromo(null);
    setCursor(Math.max(0, Math.min(ply, line.length)));
  };

  function remember(moves:string,change:Parameters<typeof rememberLine>[2]) {
    const next = rememberLine(studies,moves,change);
    setStudies(next);
    if (!storeStudies(next)) setRepNotice(en?'Only available in this session.':'Yalnızca bu oturumda saklanabildi.');
  }
  useEffect(() => {
    if (tab !== 'explorer' || training || pendingPromo) return;
    const key = (e:KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        (e.target instanceof HTMLElement && (e.target.isContentEditable || e.target.closest('input,select,textarea,[role=dialog]')))) return;
      if (document.querySelector('[aria-modal=true]')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        setCursor(c => Math.min(line.length,Math.max(0,c+(e.key==='ArrowRight'?1:-1))));
      } else if (e.key.toLowerCase()==='f') setFlipped(f => !f);
    };
    window.addEventListener('keydown',key);
    return () => window.removeEventListener('keydown',key);
  },[tab,training,pendingPromo,line.length]);
  const selectLine = (moves: string, keepSource = false) => {
    try {
      const next = moves ? replayLine(moves) : [];
      setLine(next);
      setCursor(next.length);
      focusBoard();
      setRepNotice(null);
      if (!keepSource && explorerSource !== 'sample' && explorerSource !== 'lichess') setExplorerSource('offline_eco');
      setPendingPromo(null);
    } catch {
      setRepNotice(en ? 'Could not load this line.' : 'Bu varyant yüklenemedi.');
    }
  };

  const playExplorerMove = (from: string, to: string, promo?: PromotionPiece) => {
    const board = new Chess(currentFen);
    try {
      const m = board.move({ from, to, promotion: promo });
      soundEngine.playForMove(m, board.isCheck());
      if (line[cursor]?.uci !== m.lan) {
        setLine([...steps, {fenBefore: currentFen, fenAfter: m.after, san: m.san, uci: m.lan, from: m.from, to: m.to}]);
      }
      setCursor(cursor + 1);
    } catch {
      setRepNotice(en ? 'Invalid move for this position.' : 'Bu konumda geçersiz hamle.');
    }
  };

  const linePgn = notation(steps.map(s => s.san)) + ' *';

  const saveTree = async (paths: BranchStep[][], side: 'w'|'b') => {
    const entries = new Map<string, RepertoireEntry>();
    for (const path of paths) {
      const history = steps.slice(-2).map(s => s.fenBefore);
      for (const move of path) {
        if (move.side === side) {
          const entry = createRepertoireEntry({
            color: side, fenBefore: move.before, fenAfter: move.after, san: move.san, uci: move.uci,
            openingName: ecoDict[normFen(move.after)]?.name ?? currentOpeningInfo?.name,
            leadIn: history.slice(-2),
          });
          entries.set(entry.id,entry);
        }
        history.push(move.before);
      }
    }
    const added = await putRepertoireEntries([...entries.values()]);
    const rows = await getAllRepertoire();
    const ids = new Set(rows.map(row => row.id));
    if ([...entries.keys()].some(id => !ids.has(id))) throw new Error('Storage unavailable');
    setRepertoire(rows);
    return added;
  };

  const handleSaveCurrentLine = async (targetColor: 'w' | 'b') => {
    const entries: RepertoireEntry[] = steps
      .map((step, idx) => ({ ...step, idx }))
      .filter((_, idx) => (targetColor === 'w' ? idx % 2 === 0 : idx % 2 === 1))
      .map((s) =>
        createRepertoireEntry({
          color: targetColor,
          leadIn: steps.slice(Math.max(0, s.idx - 2), s.idx).map(m => m.fenBefore),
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
        leadIn: steps.slice(-2).map(m => m.fenBefore),
        fenBefore: currentFen,
        uci: em.uci,
        san: em.san,
        fenAfter: c.fen(),
        openingName:
          em.openingName ||
          (currentOpeningInfo ? `${currentOpeningInfo.eco} ${currentOpeningInfo.name}` : undefined),
      });
      await putRepertoireEntries([entry]);
      await reloadRepertoire();
      setRepNotice(
        lang === 'en' ? `Added ${m.san} to repertoire.` : `${m.san} repertuvara eklendi.`
      );
    } catch {
      // ignore
    }
  };

  const [importMaxPlies, setImportMaxPlies] = useState<number>(20);
  const handleImportPgn = async () => {
    const parsed = importMultiPgnIntoRepertoire(pgnImportText, repColorFilter, importMaxPlies, undefined, Date.now(), ecoDict);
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

  const [repSearch, setRepSearch] = useState('');
  const [repStatusFilter, setRepStatusFilter] = useState<'all' | 'due' | 'new' | 'learning' | 'mature' | 'noted'>('all');
  const [groupByOpening, setGroupByOpening] = useState(false);
  const [confirmDeleteGroup, setConfirmDeleteGroup] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [reviewColorFilter, setReviewColorFilter] = useState<'all' | 'w' | 'b'>('all');
  const [reviewOpeningFilter, setReviewOpeningFilter] = useState<string>('');

  const [clock, setClock] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 15000);
    return () => window.clearInterval(timer);
  }, []);
  const nowMs = useMemo(() => Math.max(clock, Date.now()), [clock, repertoire, tab]);
  const reviewCandidateEntries = useMemo(() => {
    return repertoire.filter((r) => {
      if (reviewColorFilter !== 'all' && r.color !== reviewColorFilter) return false;
      if (reviewOpeningFilter && (r.openingName || '') !== reviewOpeningFilter) return false;
      return true;
    });
  }, [repertoire, reviewColorFilter, reviewOpeningFilter]);
  const dueCards = useMemo(() => reviewQueue(repertoire, nowMs), [repertoire, nowMs]);
  const filteredDueCards = useMemo(
    () => reviewQueue(reviewCandidateEntries, nowMs),
    [reviewCandidateEntries, nowMs]
  );
  const reviewOpeningNames = useMemo(() => {
    const names = new Set<string>();
    for (const r of repertoire) {
      if (r.openingName) names.add(r.openingName);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [repertoire]);
  const nextUpcomingDueMs = useMemo(() => {
    let min = Infinity;
    for (const r of reviewCandidateEntries) {
      if (r.dueAt > nowMs && r.dueAt < min) min = r.dueAt;
    }
    return Number.isFinite(min) ? min : null;
  }, [reviewCandidateEntries, nowMs]);
  const review = useOpeningReview(tab === 'review', reloadRepertoire);
  const activeCard = review.card;
  const [practice, setPractice] = useState<PracticePosition[]>([]);
  const context = activeCard && practice.find(p => p.targets[0].normFenBefore === activeCard.normFenBefore);

  // Review keyboard shortcuts: Enter/Space -> Continue, H -> Hint
  useEffect(() => {
    if (tab !== 'review' || !activeCard || pendingPromo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || target.closest('input,select,textarea,[role=dialog]'))) return;
      if (document.querySelector('[aria-modal=true]')) return;
      if ((e.key === 'Enter' || e.key === ' ') && review.result && review.status === 'saved') {
        e.preventDefault();
        review.next();
      } else if (e.key.toLowerCase() === 'h' && review.ready) {
        e.preventDefault();
        review.showHint();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, activeCard, pendingPromo, review]);

  const startGamePractice = (positions: PracticePosition[]) => {
    if (!positions.length) return;
    setPreviewCard(null);
    setPendingPromo(null);
    setPractice(positions);
    review.start(positions.map(p => p.targets));
    focusBoard();
    setTab('review');
  };
  const [repViewMode, setRepViewMode] = useState<'tree' | 'list'>('tree');
  const startDue = (customEntries?: RepertoireEntry[]) => {
    setPractice([]);
    const pool = customEntries ?? reviewCandidateEntries;
    review.start(reviewQueue(pool, Date.now()), false, 'due');
  };
  const startBranch = (color: 'w' | 'b', rootNormFen?: string) => {
    setPractice([]);
    setPreviewCard(null);
    const q = branchReviewQueue(repertoire, color, rootNormFen);
    if (q.length === 0) return;
    review.start(q, false, 'branch');
    focusBoard();
    setTab('review');
  };
  const startCram = (color: 'w' | 'b', onlyHard = false) => {
    setPractice([]);
    setPreviewCard(null);
    const q = cramReviewQueue(repertoire, color, { onlyHard });
    if (q.length === 0) return;
    review.start(q, false, 'cram');
    focusBoard();
    setTab('review');
  };
  const dueDate = (ms: number) => new Date(ms).toLocaleString(en ? 'en-GB' : 'tr-TR', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
  const formatCardMove = (item: RepertoireEntry) => {
    const parts = item.fenBefore.trim().split(/\s+/);
    const num = Number(parts[5]) || 1;
    return item.color === 'w' ? `${num}. ${item.san}` : `${num}... ${item.san}`;
  };
  const prepared = useMemo(() => new Set(repertoire.map(r => r.normFenBefore)), [repertoire]);
  const savedSet = useMemo(() => new Set(repertoire.map((r) => r.id)), [repertoire]);
  const filteredRepertoire = useMemo(
    () => repertoire.filter((r) => r.color === repColorFilter),
    [repertoire, repColorFilter]
  );
  const visibleRepertoire = useMemo(() => {
    const q = repSearch.trim().toLowerCase();
    return filteredRepertoire.filter((item) => {
      if (repStatusFilter === 'due' && item.dueAt > nowMs) return false;
      if (repStatusFilter === 'new') {
        const isNew = item.memory ? item.memory.state === State.New : item.repetitions === 0 && item.intervalDays === 0;
        if (!isNew) return false;
      }
      if (repStatusFilter === 'mature') {
        const isMat = item.memory
          ? item.memory.state === State.Review && item.memory.scheduled_days >= 21
          : item.intervalDays >= 21;
        if (!isMat) return false;
      }
      if (repStatusFilter === 'learning') {
        const isNew = item.memory ? item.memory.state === State.New : item.repetitions === 0 && item.intervalDays === 0;
        const isMat = item.memory
          ? item.memory.state === State.Review && item.memory.scheduled_days >= 21
          : item.intervalDays >= 21;
        if (isNew || isMat) return false;
      }
      if (repStatusFilter === 'noted' && !item.note?.trim()) return false;
      if (!q) return true;
      return (
        item.san.toLowerCase().includes(q) ||
        (item.openingName?.toLowerCase().includes(q) ?? false) ||
        (item.note?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [filteredRepertoire, repSearch, repStatusFilter, nowMs]);
  const groupedRepertoire = useMemo(() => {
    if (!groupByOpening) return [];
    const groups = new Map<string, RepertoireEntry[]>();
    const unlabelled = en ? 'Other positions' : 'Diğer konumlar';
    for (const item of visibleRepertoire) {
      const label = item.openingName?.trim() || unlabelled;
      const list = groups.get(label) ?? [];
      list.push(item);
      groups.set(label, list);
    }
    return [...groups.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  }, [visibleRepertoire, groupByOpening, en]);
  const maturity = useMemo(
    () => summarizeRepertoireMaturity(repertoire, nowMs),
    [repertoire, nowMs]
  );
  const activeMaturity = maturity.byColor[repColorFilter];
  const activeStudiedCount = useMemo(
    () => new Set(filteredRepertoire.filter((r) => r.memory || r.repetitions).map((r) => r.normFenBefore)).size,
    [filteredRepertoire]
  );

  const turnColor: 'w' | 'b' = currentFen.split(' ')[1] === 'b' ? 'b' : 'w';

  const boardFen =
    tab === 'review' && activeCard
      ? review.intro ?? activeCard.fenBefore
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

  const toDrawShapes = (entry?: RepertoireEntry | null): DrawShape[] =>
    (entry?.shapes ?? []).map((s) => ({
      orig: s.orig as Key,
      ...(s.dest ? { dest: s.dest as Key } : {}),
      brush: s.brush,
    }));

  const reviewArrows: DrawShape[] =
    tab === 'review' && activeCard && (review.hint || !!review.result)
      ? [
          ...(!review.result?.played
            ? [
                {
                  orig: activeCard.uci.slice(0, 2) as Key,
                  dest: activeCard.uci.slice(2, 4) as Key,
                  brush: 'green' as const,
                },
              ]
            : []),
          ...toDrawShapes(review.result?.played ?? activeCard),
        ]
      : tab === 'repertoire' && previewCard
        ? [
            {
              orig: previewCard.uci.slice(0, 2) as Key,
              dest: previewCard.uci.slice(2, 4) as Key,
              brush: 'green' as const,
            },
            ...toDrawShapes(previewCard),
          ]
        : [];

  const playReview = async (from: string, to: string, promotion?: string) => {
    const correct = await review.play(from, to, promotion);
    if (correct !== undefined) soundEngine.play(correct ? 'solved' : 'wrong');
  };

  const handleBoardMove = (from: string, to: string) => {
    if (tab === 'review') {
      if (!review.ready) return;
      if (isLegalPromotion(boardFen, from, to)) setPendingPromo({ from, to });
      else playReview(from, to);
      return;
    }

    if (isLegalPromotion(currentFen, from, to)) {
      setPendingPromo({ from, to });
      return;
    }
    playExplorerMove(from, to);
  };

  if (training && steps.length) return <LineWorkout line={steps} side={training} theme={settings.boardTheme}
    tip={family?.[en?3:2]} title={title || notation(steps.map(s=>s.san))}
    close={() => setTraining(undefined)}
    finish={(side,score) => remember(selectedMoves,{side,score})}
    onSaveToRepertoire={async (saveSide) => {
      const entries = importPgnIntoRepertoire(
        notation(steps.map((s) => s.san)),
        saveSide,
        Math.min(steps.length, 24),
        currentOpeningInfo ? `${currentOpeningInfo.eco} ${currentOpeningInfo.name}` : title || undefined
      );
      if (entries.length === 0) return 0;
      const added = await putRepertoireEntries(entries);
      await reloadRepertoire();
      return added;
    }}/>;

  return (
    <div className="opening-studio min-h-screen bg-zemin text-metin flex flex-col">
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
            <h1 className="text-base sm:text-lg font-extrabold text-metin truncate flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-safran shrink-0" />
              <span>{t('openings.title')}</span>
            </h1>
            <p className="text-xs text-metin-soluk break-words line-clamp-2">
              {currentOpeningInfo
                ? `${currentOpeningInfo.eco} · ${title}`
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

      <main className="studio-layout">
        <div className="studio-board space-y-2.5">
          <BoardStage
            compact
            board={
              <Board
                fill
                fen={
                  tab === 'review' && review.result?.played
                    ? review.result.played.fenAfter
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
                    ? !review.ready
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
                arrows={tab === 'explorer' && previewUci ? [{
                  orig: previewUci.slice(0,2) as Key, dest: previewUci.slice(2,4) as Key, brush: 'green',
                }] : reviewArrows}
                resetSignal={tab === 'review' ? review.reset : undefined}
                onMove={handleBoardMove}
              />
            }
            overlay={
              pendingPromo ? (
                <PromotionModal
                  color={tab === 'review' && activeCard ? activeCard.color : turnColor}
                  onSelect={(piece) => {
                    const p = pendingPromo;
                    setPendingPromo(null);
                    if (tab === 'review') playReview(p.from, p.to, piece);
                    else playExplorerMove(p.from, p.to, piece);
                  }}
                  onCancel={() => setPendingPromo(null)}
                />
              ) : undefined
            }
          />

          {tab === 'explorer' && !line.length && <div className="board-guide">
            <span><i/>{en?'White to move':'Beyaz oynar'}</span>
            <span>{en?'Play a move or choose an opening':'Bir hamle oyna veya açılış seç'}</span>
          </div>}
          {tab !== 'review' && (
            <div className="studio-controls flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                disabled={steps.length === 0 && !previewCard}
                onClick={() => {
                  if (previewCard) {
                    setPreviewCard(null);
                    return;
                  }
                  seek(cursor - 1);
                }}
                className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> {t('bot.undo')}
              </button>
              <button
                type="button"
                disabled={cursor === line.length || !!previewCard}
                onClick={() => seek(cursor + 1)}
                aria-label={en ? 'Next move' : 'Sonraki hamle'}
                className="p-2 rounded-xl bg-yuzey border border-cizgi disabled:opacity-40"
              >
                <ChevronRight size={15}/>
              </button>
              <button type="button"
                disabled={steps.length === 0 && !previewCard}
                onClick={() => {
                  seek(0);
                  setPreviewCard(null);
                }}
                className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 disabled:opacity-40 inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t('openings.resetBoard')}
              </button>
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                aria-label={t('bot.flipBoard')}
                className="px-3 py-1.5 rounded-xl bg-yuzey border border-cizgi hover:border-ana/50 inline-flex items-center gap-1 ml-auto"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5 text-ana" />
                <span className="sm:hidden">{en ? 'Flip' : 'Çevir'}</span>
                <span className="hidden sm:inline">{t('bot.flipBoard')}</span>
              </button>
            </div>
          )}

          {tab === 'explorer' && !training && steps.length > 0 && (
            <MoveNote
              orientation={boardOrientation}
              theme={settings.boardTheme}
              before={steps[steps.length - 1].fenBefore}
              san={steps[steps.length - 1].san}
              after={currentFen}
              onApplyLine={(ucis) => {
                const board = new Chess(currentFen);
                const extra = [...steps];
                for (const u of ucis) {
                  if (u.length < 4) break;
                  try {
                    const m = board.move({
                      from: u.slice(0, 2),
                      to: u.slice(2, 4),
                      ...(u[4] ? { promotion: u[4] as PromotionPiece } : {}),
                    });
                    extra.push({
                      fenBefore: m.before,
                      fenAfter: m.after,
                      san: m.san,
                      uci: m.lan,
                      from: m.from,
                      to: m.to,
                    });
                  } catch {
                    break;
                  }
                }
                if (extra.length > steps.length) {
                  setLine(extra);
                  setCursor(extra.length);
                  focusBoard();
                  setRepNotice(null);
                  setPendingPromo(null);
                }
              }}
              onSaveLine={async (sans) => {
                const board = new Chess(currentFen);
                const allSteps = [...steps];
                for (const s of sans) {
                  try {
                    const m = board.move(s);
                    allSteps.push({
                      fenBefore: m.before,
                      fenAfter: m.after,
                      san: m.san,
                      uci: m.lan,
                      from: m.from,
                      to: m.to,
                    });
                  } catch {
                    break;
                  }
                }
                const targetColor: 'w' | 'b' = boardOrientation === 'black' ? 'b' : 'w';
                const entries = allSteps
                  .map((step, idx) => ({ ...step, idx }))
                  .filter((_, idx) => (targetColor === 'w' ? idx % 2 === 0 : idx % 2 === 1))
                  .map((s) =>
                    createRepertoireEntry({
                      color: targetColor,
                      leadIn: allSteps.slice(Math.max(0, s.idx - 2), s.idx).map((m) => m.fenBefore),
                      fenBefore: s.fenBefore,
                      uci: s.uci,
                      san: s.san,
                      fenAfter: s.fenAfter,
                      openingName: currentOpeningInfo
                        ? `${currentOpeningInfo.eco} ${currentOpeningInfo.name}`
                        : undefined,
                    })
                  );
                if (!entries.length) return;
                const added = await putRepertoireEntries(entries);
                await reloadRepertoire();
                setRepNotice(
                  lang === 'en'
                    ? `Saved ${entries.length} position(s) (${added} new).`
                    : `${entries.length} konum kaydedildi (${added} yeni).`
                );
              }}
            />
          )}
          {tab === 'explorer' && cursor>0 && <WorkoutBar study={studies.find(r=>r.moves===selectedMoves)}
            canBlack={cursor>1} star={() => remember(selectedMoves,'star')}
            start={side => {setPendingPromo(null);setTraining(side);window.scrollTo(0,0);}}/>}
          {cursor > 0 && tab === 'explorer' && (
            <div className="flex flex-wrap justify-between text-xs gap-2">
              <button type="button" className="flex items-center gap-1.5 py-2 text-metin-soluk"
                onClick={async () => setRepNotice(await copyToClipboard(linePgn)
                  ? (en ? 'PGN copied.' : 'PGN kopyalandı.') : (en ? 'Copy failed.' : 'Kopyalanamadı.'))}>
                <Copy size={14}/> {en ? 'Copy PGN' : 'PGN kopyala'}
              </button>
              {onPlayFromFen && (
                <button
                  type="button"
                  className="flex items-center gap-1.5 py-2 font-semibold text-safran"
                  onClick={() => onPlayFromFen(currentFen)}
                >
                  <Swords size={14} /> {en ? 'Play vs Maia' : 'Maia ile oyna'}
                </button>
              )}
              {onStartOpeningPuzzles && (
                <button
                  type="button"
                  className="flex items-center gap-1.5 py-2 font-semibold text-metin-soluk hover:text-metin"
                  onClick={onStartOpeningPuzzles}
                >
                  <Sparkles size={14} /> {en ? 'Opening tactics' : 'Açılış taktikleri'}
                </button>
              )}
              <button type="button" className="flex items-center gap-1.5 py-2 font-semibold text-ana"
                onClick={() => onAnalyze(linePgn)}><ChartNoAxesCombined size={15}/>{en ? 'Analyze line' : 'Varyantı analiz et'}</button>
            </div>
          )}
          {line.length > 0 && tab !== 'review' && (
            <div className="move-strip kart px-3 py-2 text-xs font-mono text-metin-soluk flex flex-wrap gap-x-1 gap-y-1">
              {line.map((s, idx) => (
                <button
                  key={`${s.uci}-${idx}`}
                  type="button"
                  onClick={() => {
                    setPreviewCard(null);
                    seek(idx + 1);
                  }}
                  aria-current={idx + 1 === cursor ? 'step' : undefined}
                  className={`px-1.5 py-1 rounded hover:text-ana ${idx+1 === cursor ? 'bg-ana/15 text-ana font-bold' : idx >= cursor ? 'opacity-60' : ''}`}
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
          <div className="studio-tabs grid grid-cols-3 gap-1 p-1 rounded-xl bg-yuzey border border-cizgi text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                if (review.status === 'saving') return;
                setPreviewCard(null);
                setTab('explorer');
              }}
              aria-pressed={tab === 'explorer'}
              className={`py-2 rounded-lg transition-colors ${
                tab === 'explorer' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <Compass size={15}/>{t('openings.tabExplorer')}
            </button>
            <button
              type="button"
              disabled={review.status === 'saving'} onClick={() => setTab('repertoire')}
              aria-pressed={tab === 'repertoire'}
              className={`py-2 rounded-lg transition-colors ${
                tab === 'repertoire' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <Library size={15}/>{t('openings.tabRepertoire')} ({repertoire.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setPreviewCard(null);
                if (tab !== 'review' || !activeCard) startDue();
                focusBoard();
                setTab('review');
              }}
              aria-pressed={tab === 'review'}
              className={`py-2 rounded-lg transition-colors ${
                tab === 'review' ? 'bg-safran text-safran-ustu' : 'text-metin-soluk hover:text-metin'
              }`}
            >
              <CalendarCheck size={15}/>{t('openings.tabReview')} ({tab === 'review' && activeCard ? review.count : dueCards.length})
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
              <div className="space-y-2">
                <div className="source-heading">
                  <strong>{en ? 'Move database' : 'Hamle kaynağı'}</strong>
                </div>
                <div className="studio-sources" role="group" aria-label={en ? 'Move database' : 'Hamle kaynağı'}>
                  {(
                    [
                      { id: 'my_games', label: t('openings.srcMyGames') },
                      { id: 'sample', label: en ? 'Rating tree' : 'Elo ağacı' },
                      { id: 'masters', label: t('openings.srcMasters') },
                      { id: 'lichess', label: t('openings.srcLichess') },
                      { id: 'offline_eco', label: t('openings.srcOffline') },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      disabled={!cloudAnalysisEnabled() && (s.id === 'masters' || s.id === 'lichess')}
                      title={!cloudAnalysisEnabled() && (s.id === 'masters' || s.id === 'lichess')
                        ? (lang === 'en' ? 'Local analysis only' : 'Sadece yerel analiz açık') : undefined}
                      aria-pressed={explorerSource === s.id}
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

                {!!cursor && <div className="flex items-center gap-1 text-xs">
                  <span className="mr-auto text-metin-soluk">{en?'Save to repertoire':'Repertuvara kaydet'}</span>
                  <button
                    type="button"
                    disabled={cursor < 1}
                    title={en ? 'Save White moves' : 'Beyaz hamlelerini kaydet'}
                    onClick={() => handleSaveCurrentLine('w')}
                    className="px-2 py-1 rounded-lg disabled:opacity-40 bg-yuzey-2 border border-cizgi hover:border-ana/50 font-semibold text-metin inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-ana" /> {t('lobby.white')}
                  </button>
                  <button
                    type="button"
                    disabled={cursor < 2}
                    title={en ? 'Save Black moves' : 'Siyah hamlelerini kaydet'}
                    onClick={() => handleSaveCurrentLine('b')}
                    className="px-2 py-1 rounded-lg disabled:opacity-40 bg-yuzey-2 border border-cizgi hover:border-ana/50 font-semibold text-metin inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-safran" /> {t('lobby.black')}
                  </button>
                </div>}
              </div>

              <OpeningCatalog
                index={catalog}
                onSelect={(moves) => selectLine(moves, true)}
                showQuick={explorerSource === 'offline_eco' && cursor > 0}
              />
              <OpeningDecisions
                select={(moves) => selectLine(moves, true)}
                theme={settings.boardTheme}
                onSaveDefense={async (sans, defender, trapTitle) => {
                  const entries = importPgnIntoRepertoire(
                    notation(sans),
                    defender,
                    sans.length + 2,
                    trapTitle
                  );
                  if (!entries.length) return 0;
                  const added = await putRepertoireEntries(entries);
                  await reloadRepertoire();
                  setRepNotice(
                    en
                      ? `Saved defense (${entries.length} position(s), ${added} new).`
                      : `Savunma kaydedildi (${entries.length} konum, ${added} yeni).`
                  );
                  return added;
                }}
              />
              {explorerSource === 'offline_eco' && !cursor && (
                <StudyShelf studies={studies} select={selectLine} star={moves => remember(moves,'star')}/>
              )}
              {currentOpeningInfo && explorerSource !== 'my_games' && <OpeningPlan {...currentOpeningInfo}/>}
              {(explorerSource === 'sample' || explorerSource === 'lichess') &&
                <RatingFilters value={filters} change={setFilters} live={explorerSource === 'lichess'}/>}
              {explorerSource === 'sample' && sampleData && !loadError && <>
                <p className="text-[11px] text-metin-soluk">
                  <a href="https://database.lichess.org/" target="_blank" rel="noopener noreferrer" className="underline">Lichess CC0</a>
                  {' · '}{en ? '1 Jan & 1 Sep 2025 sample · first 16 plies' : '1 Ocak ve 1 Eylül 2025 örneklemi · ilk 16 yarım hamle'}
                  {' · '}{Object.values(sampleData.dates).reduce((a,b) => a+b,0).toLocaleString(en?'en-US':'tr-TR')} {en ? 'games' : 'maç'}
                </p>
                {!explorerLoading && rankedMoves.length > 0 && <>
                  <strong className="block text-xs">{en ? 'Games in this position' : 'Bu konumdaki maçlar'} · {rankedMoves.reduce((n,m) => n+m.total,0).toLocaleString(en?'en-US':'tr-TR')}</strong>
                  <PracticalTree prefix={steps.map(s => s.san)} key={currentFen+filters.rating+filters.speed} fen={currentFen}
                    side={treeSide ?? turnColor} setSide={setTreeSide} depth={treeDepth} setDepth={setTreeDepth}
                    train={targets => {
                      const queue = reviewQueue(repertoire.filter(r => targets.has(r.normFenBefore)),Date.now());
                      if (!queue.length) {
                        setRepNotice(en ? 'No cards due in this tree.' : 'Bu ağaçta zamanı gelen kart yok.');
                        return;
                      }
                      setPractice([]);
                      setPreviewCard(null);
                      review.start(queue);
                      focusBoard();
                      setTab('review');
                    }}
                    filters={filters} play={path => selectLine([...steps,...path].map(s => s.san).join(' '), true)} save={saveTree}/>
                </>}
              </>}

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

              {explorerSource === 'my_games' && (
                <div className="personal-book">
                  <h2>{en ? 'My opening decisions' : 'Açılış kararlarım'}</h2>
                  <select className="bg-zemin p-2 rounded-lg border border-cizgi"
                    aria-label={en ? 'My color' : 'Oynadığım renk'} value={playerSide}
                    onChange={e => setPlayerSide(e.target.value as typeof playerSide)}>
                    <option value="both">{en ? 'All games' : 'Tüm maçlar'}</option>
                    <option value="w">{en ? 'I played White' : 'Beyaz oynadım'}</option>
                    <option value="b">{en ? 'I played Black' : 'Siyah oynadım'}</option>
                  </select>
                  <p>{en ? 'Compare the first 12 moves of completed games with your repertoire. Up to 200 records from this device.' : 'Tamamlanan maçların ilk 12 hamlesini repertuvarınla karşılaştır. Bu cihazdaki son 200 kayıt kullanılır.'}</p>
                </div>
              )}
              {explorerSource === 'my_games' && storedGames && (
                <>
                  <RepertoireCoverage games={storedGames} entries={repertoire} side={playerSide} en={en}
                    onStart={startGamePractice}
                    onSave={async entry => {
                      await putRepertoireEntries([entry]);
                      const rows = await getAllRepertoire();
                      if (!rows.some(r => r.id === entry.id)) throw new Error('Repertoire write failed');
                      setRepertoire(rows);
                    }}
                    onInspect={(moves, color) => {
                      setFlipped(color === 'b');
                      selectLine(moves, true);
                    }} />
                  <OpeningReportCard
                    games={storedGames}
                    side={playerSide}
                    en={en}
                    openingDict={ecoDict}
                    onSelectLine={(moves) => {
                      if (playerSide === 'b') setFlipped(true);
                      else if (playerSide === 'w') setFlipped(false);
                      selectLine(moves, true);
                    }}
                  />
                  <GamePractice games={storedGames} repertoire={repertoire} side={playerSide} en={en}
                    onImport={onOpenImport} onStart={startGamePractice} />
                </>
              )}
              {explorerLoading ? <div className="py-5 text-center text-xs text-metin-soluk">{t('insights.loading')}</div>
                : loadError ? <div role="alert" className="text-xs space-y-2">
                  <p>{loadError === 'sample' ? (en ? 'Could not load the game sample.' : 'Maç örneklemi yüklenemedi.')
                    : loadError === 'HTTP 429'
                    ? (en ? 'Lichess rate limit reached. Wait a minute before retrying.' : 'Lichess istek sınırına ulaşıldı. Bir dakika bekle.')
                    : (en ? 'Could not load online games.' : 'Çevrimiçi maçlar yüklenemedi.')}</p>
                  <button type="button" className="mr-3 text-ana" onClick={() => setExplorerSource('offline_eco')}>{t('openings.useOfflineEco')}</button>
                  <button type="button" onClick={() => setRetry(n => n+1)}>{en ? 'Retry' : 'Tekrar dene'}</button>
                </div>
                : explorerAuthRequired ? null
                : rankedMoves.length ? <>
                  {explorerSource !== 'offline_eco' && (
                    <Coverage
                      fen={currentFen}
                      moves={rankedMoves}
                      prepared={prepared}
                      play={(m) => playExplorerMove(m.uci.slice(0, 2), m.uci.slice(2, 4), m.uci[4] as PromotionPiece | undefined)}
                    />
                  )}
                  {explorerSource === 'offline_eco' && <p className="text-[11px] text-metin-soluk">
                    {en ? 'Counts show catalog lines following this move order. A dash marks a position reached by another move order.'
                      : 'Sayılar bu hamle sırasını izleyen katalog varyantlarını gösterir. Tire, farklı bir sırayla ulaşılan konumu belirtir.'}
                  </p>}
                  <ExplorerMoveList moves={rankedMoves} side={turnColor} saved={savedSet}
                    idPrefix={`${turnColor}|${normFen(currentFen)}|`} preview={setPreviewUci}
                    save={handleSaveExplorerMove}
                    play={m => playExplorerMove(m.uci.slice(0,2), m.uci.slice(2,4), m.uci[4] as PromotionPiece | undefined)} />
                </> : <div className="py-4 text-center text-xs text-metin-soluk">
                  {explorerSource === 'sample'
                    ? (en ? 'No data here. Clear filters, step back or try the live Lichess tab.' : 'Bu konumda veri yok. Filtreleri temizle, geri dön veya canlı Lichess sekmesini dene.')
                    : explorerSource === 'my_games'
                    ? (en ? 'No finished games match this position and color.' : 'Bu konum ve renkle eşleşen tamamlanmış maç yok.')
                    : t('openings.noMoves')}
                </div>}
            </div>
          )}

          {tab === 'repertoire' && (
            <div className="kart p-3.5 space-y-3 text-xs">
              <div className="studio-metrics">
                <div><strong>{activeMaturity.positions}</strong>{en?'Positions':'Konum'}</div>
                <div><strong>{activeMaturity.due}</strong>{en?'Due now':'Tekrar zamanı'}</div>
                <div><strong>{activeStudiedCount}</strong>{en?'Studied':'Çalışılan'}</div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex p-0.5 rounded-lg bg-zemin border border-cizgi font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setRepColorFilter('w');
                      setPreviewCard(null);
                      setConfirmDeleteGroup(null);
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
                      setConfirmDeleteGroup(null);
                    }}
                    className={`px-3 py-1 rounded-md ${
                      repColorFilter === 'b' ? 'bg-ana text-ana-ustu' : 'text-metin-soluk'
                    }`}
                  >
                    {t('lobby.black')}
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] text-metin-soluk">
                    {filteredRepertoire.length} {t('openings.cardsCount')}
                  </span>
                  <button
                    type="button"
                    disabled={filteredRepertoire.length === 0}
                    onClick={() => {
                      const out = exportRepertoireToPgn(filteredRepertoire, { color: repColorFilter });
                      if (!out) return;
                      downloadTextFile(
                        `cloudchess-repertoire-${repColorFilter === 'w' ? 'white' : 'black'}.pgn`,
                        out
                      );
                      setRepNotice(
                        en
                          ? `Exported ${filteredRepertoire.length} card(s) to PGN.`
                          : `${filteredRepertoire.length} kart PGN olarak indirildi.`
                      );
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi hover:border-ana/60 text-[11px] font-semibold text-metin disabled:opacity-40"
                    title={en ? 'Download PGN' : 'PGN İndir'}
                  >
                    <Download className="w-3 h-3 text-ana" />
                    <span>{en ? 'PGN' : 'PGN İndir'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={filteredRepertoire.length === 0}
                    onClick={async () => {
                      const out = exportRepertoireToPgn(filteredRepertoire, { color: repColorFilter });
                      if (!out) return;
                      const ok = await copyToClipboard(out);
                      setRepNotice(
                        ok
                          ? en
                            ? 'Repertoire PGN copied.'
                            : 'Repertuvar PGN kopyalandı.'
                          : en
                            ? 'Could not copy PGN.'
                            : 'PGN kopyalanamadı.'
                      );
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zemin border border-cizgi hover:border-safran/60 text-[11px] font-semibold text-metin disabled:opacity-40"
                    title={en ? 'Copy PGN' : 'PGN Kopyala'}
                    aria-label={en ? 'Copy repertoire PGN' : 'Repertuvar PGN kopyala'}
                  >
                    <Copy className="w-3 h-3 text-safran" />
                  </button>
                </div>
              </div>

              {activeMaturity.total > 0 && (
                <div className="rounded-xl bg-zemin border border-cizgi p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <span className="font-semibold text-metin">
                      {en ? 'FSRS maturity' : 'FSRS olgunluk dağılımı'}
                    </span>
                    <span className="font-mono text-metin-soluk">
                      {activeMaturity.due} {en ? 'due' : 'bekliyor'}
                    </span>
                  </div>
                  <div
                    className="flex h-2 w-full overflow-hidden rounded-full bg-yuzey-2"
                    role="img"
                    aria-label={
                      en
                        ? `Mature ${activeMaturity.mature}, learning ${activeMaturity.learning}, new ${activeMaturity.newCards}`
                        : `Olgun ${activeMaturity.mature}, öğreniliyor ${activeMaturity.learning}, yeni ${activeMaturity.newCards}`
                    }
                  >
                    {activeMaturity.mature > 0 && (
                      <div
                        className="bg-ana h-full"
                        style={{ width: `${(activeMaturity.mature / activeMaturity.total) * 100}%` }}
                      />
                    )}
                    {activeMaturity.learning > 0 && (
                      <div
                        className="bg-safran h-full"
                        style={{ width: `${(activeMaturity.learning / activeMaturity.total) * 100}%` }}
                      />
                    )}
                    {activeMaturity.newCards > 0 && (
                      <div
                        className="bg-cizgi h-full"
                        style={{ width: `${(activeMaturity.newCards / activeMaturity.total) * 100}%` }}
                      />
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[10px] font-mono text-metin-soluk">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-cizgi shrink-0" />
                      {en ? 'New' : 'Yeni'} {activeMaturity.newCards}
                    </span>
                    <span className="inline-flex items-center justify-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-safran shrink-0" />
                      {en ? 'Learning' : 'Öğrenilen'} {activeMaturity.learning}
                    </span>
                    <span className="inline-flex items-center justify-end gap-1">
                      <span className="w-2 h-2 rounded-full bg-ana shrink-0" />
                      {en ? 'Mature' : 'Olgun'} {activeMaturity.mature}
                    </span>
                  </div>
                </div>
              )}

              {filteredRepertoire.length > 0 && (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-metin-soluk absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={repSearch}
                      onChange={(e) => setRepSearch(e.target.value)}
                      aria-label={en ? 'Search repertoire cards' : 'Repertuvar kartlarında ara'}
                      placeholder={en ? 'Filter by move, opening or note…' : 'Hamle, açılış veya not ara…'}
                      className="w-full pl-8 pr-8 py-1.5 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin placeholder:text-metin-soluk focus:outline-none focus:border-ana"
                    />
                    {repSearch && (
                      <button
                        type="button"
                        onClick={() => setRepSearch('')}
                        aria-label={en ? 'Clear search' : 'Aramayı temizle'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-metin-soluk hover:text-metin"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div className="flex flex-wrap gap-1" role="group" aria-label={en ? 'Card status filter' : 'Kart durum filtresi'}>
                      {([
                        ['all', en ? 'All' : 'Tümü'],
                        ['due', en ? 'Due' : 'Zamanı'],
                        ['new', en ? 'New' : 'Yeni'],
                        ['learning', en ? 'Learning' : 'Öğrenilen'],
                        ['mature', en ? 'Mature' : 'Olgun'],
                        ['noted', en ? 'Noted' : 'Notlu'],
                      ] as const).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={repStatusFilter === id}
                          onClick={() => setRepStatusFilter(id)}
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors ${
                            repStatusFilter === id
                              ? 'bg-ana/15 border-ana text-ana'
                              : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        aria-pressed={repViewMode === 'tree'}
                        onClick={() => setRepViewMode('tree')}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors ${
                          repViewMode === 'tree'
                            ? 'bg-ana/15 border-ana text-ana'
                            : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                        }`}
                      >
                        <GitBranch className="w-3 h-3" /> {en ? 'Tree' : 'Ağaç'}
                      </button>
                      <button
                        type="button"
                        aria-pressed={repViewMode === 'list'}
                        onClick={() => setRepViewMode('list')}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors ${
                          repViewMode === 'list'
                            ? 'bg-ana/15 border-ana text-ana'
                            : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                        }`}
                      >
                        <List className="w-3 h-3" /> {en ? 'List' : 'Liste'}
                      </button>
                      {repViewMode === 'list' && (
                        <button
                          type="button"
                          aria-pressed={groupByOpening}
                          onClick={() => {
                            setGroupByOpening((v) => !v);
                            setConfirmDeleteGroup(null);
                          }}
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition-colors ${
                            groupByOpening
                              ? 'bg-safran/20 border-safran/60 text-safran'
                              : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                          }`}
                        >
                          {en ? 'Group' : 'Grupla'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {filteredRepertoire.length > 0 ? (
                repViewMode === 'tree' && !repSearch.trim() && repStatusFilter === 'all' ? (
                  <RepertoireTreeBrowser
                    en={en}
                    entries={repertoire}
                    color={repColorFilter}
                    selectedEntryId={previewCard?.id}
                    onSelectEntry={(entry) => {
                      setPreviewCard((cur) => (cur?.id === entry.id ? null : entry));
                      setFlipped(entry.color === 'b');
                    }}
                    onOpenLineInExplorer={(lineSans) => {
                      setPreviewCard(null);
                      setFlipped(repColorFilter === 'b');
                      selectLine(lineSans.join(' '), true);
                      setTab('explorer');
                      focusBoard();
                    }}
                    onStudyBranch={(rootNormFen) => startBranch(repColorFilter, rootNormFen)}
                    onExportBranch={(rootNormFen, label) => {
                      const pgnOut = exportRepertoireToPgn(repertoire, {
                        color: repColorFilter,
                        rootNormFen,
                      });
                      if (pgnOut) {
                        downloadTextFile(
                          pgnOut,
                          `cloudchess-repertoire-${repColorFilter}-${label.replace(/[^a-z0-9]/gi, '')}.pgn`
                        );
                      }
                    }}
                    onToggleSuspend={async (entry) => {
                      await putRepertoireEntry({
                        ...entry,
                        suspended: !entry.suspended,
                        updatedAt: Date.now(),
                      });
                      await reloadRepertoire();
                    }}
                    onSetFolder={async (entry, folder) => {
                      await putRepertoireEntry({
                        ...entry,
                        folder: folder || undefined,
                        updatedAt: Date.now(),
                      });
                      await reloadRepertoire();
                    }}
                    onDeleteBranch={async (entryIds) => {
                      for (const id of entryIds) {
                        await deleteRepertoireEntry(id);
                      }
                      setPreviewCard(null);
                      await reloadRepertoire();
                    }}
                    onPlayFromFen={onPlayFromFen}
                  />
                ) : visibleRepertoire.length > 0 ? (
                  groupByOpening ? (
                    <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                      {groupedRepertoire.map(([groupName, items]) => {
                        const dueInGroup = items.filter((i) => i.dueAt <= nowMs);
                        return (
                          <details key={groupName} className="rounded-xl bg-zemin border border-cizgi p-2">
                            <summary className="cursor-pointer font-semibold text-metin flex items-center justify-between gap-2 text-[11px]">
                              <span className="truncate">{groupName}</span>
                              <span className="font-mono text-[10px] text-metin-soluk shrink-0">
                                {items.length} {en ? 'cards' : 'kart'}
                                {dueInGroup.length > 0 ? ` · ${dueInGroup.length} ${en ? 'due' : 'bekliyor'}` : ''}
                              </span>
                            </summary>
                            <div className="mt-2 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {dueInGroup.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPreviewCard(null);
                                      startDue(items);
                                      focusBoard();
                                      setTab('review');
                                    }}
                                    className="px-2 py-1 rounded-lg bg-safran/20 border border-safran/50 text-safran text-[10px] font-semibold"
                                  >
                                    {en ? `Review due (${dueInGroup.length})` : `Bekleyenleri çalış (${dueInGroup.length})`}
                                  </button>
                                )}
                                {confirmDeleteGroup === groupName ? (
                                  <div className="flex items-center gap-1 ml-auto">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        for (const item of items) {
                                          await deleteRepertoireEntry(item.id);
                                        }
                                        setConfirmDeleteGroup(null);
                                        setPreviewCard(null);
                                        await reloadRepertoire();
                                      }}
                                      className="px-2 py-1 rounded-lg bg-tehlike text-tehlike-ustu text-[10px] font-semibold"
                                    >
                                      {en ? 'Confirm delete' : 'Evet, sil'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteGroup(null)}
                                      className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[10px] text-metin-soluk"
                                    >
                                      {en ? 'Cancel' : 'Vazgeç'}
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteGroup(groupName)}
                                    className="ml-auto px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi hover:border-tehlike/50 text-metin-soluk hover:text-tehlike text-[10px]"
                                  >
                                    {en ? 'Delete group' : 'Grubu sil'}
                                  </button>
                                )}
                              </div>
                              <div className="space-y-1">
                                {items.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-yuzey border border-cizgi/70">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPreviewCard((cur) => (cur?.id === item.id ? null : item));
                                        setFlipped(item.color === 'b');
                                      }}
                                      className="flex-1 text-left font-mono text-[11px] font-semibold text-metin truncate"
                                    >
                                      {formatCardMove(item)}
                                      {item.note ? <span className="font-sans font-normal italic text-ana/90 ml-1.5">{item.note}</span> : null}
                                    </button>
                                    <span className="font-mono text-[10px] text-metin-soluk shrink-0">
                                      {item.dueAt <= nowMs ? t('openings.dueNow') : dueDate(item.dueAt)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </details>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
                      {visibleRepertoire.map((item) => {
                        const isDue = item.dueAt <= nowMs;
                        const isPreview = previewCard?.id === item.id;
                        const isEditing = editingNoteId === item.id;
                        return (
                          <div
                            key={item.id}
                            className={`p-2 rounded-xl border space-y-1.5 transition-colors ${
                              isPreview
                                ? 'bg-ana/10 border-ana'
                                : 'bg-zemin border-cizgi hover:border-ana/40'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setPreviewCard((cur) => (cur?.id === item.id ? null : item));
                                  setFlipped(item.color === 'b');
                                }}
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="font-mono font-bold text-metin flex items-center gap-2">
                                  <span>{formatCardMove(item)}</span>
                                  {isDue ? (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-safran/20 text-safran">
                                      {t('openings.dueNow')}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-metin-soluk">
                                      {dueDate(item.dueAt)}
                                    </span>
                                  )}
                                </div>
                                {item.openingName && (
                                  <div className="text-[11px] text-metin-soluk truncate">
                                    {item.openingName}
                                  </div>
                                )}
                                {item.note && !isEditing && (
                                  <div className="text-[10px] text-ana/90 italic truncate mt-0.5">
                                    {item.note}
                                  </div>
                                )}
                              </button>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPreviewCard(null);
                                    setFlipped(item.color === 'b');
                                    setLine([
                                      {
                                        fenBefore: item.fenBefore,
                                        fenAfter: item.fenAfter,
                                        san: item.san,
                                        uci: item.uci,
                                        from: item.uci.slice(0, 2) as Square,
                                        to: item.uci.slice(2, 4) as Square,
                                      },
                                    ]);
                                    setCursor(1);
                                    setTab('explorer');
                                    focusBoard();
                                  }}
                                  className="p-1.5 rounded-lg text-metin-soluk hover:text-ana"
                                  aria-label={en ? 'Open in Explorer' : 'Kâşifte aç'}
                                  title={en ? 'Open in Explorer' : 'Kâşifte aç'}
                                >
                                  <Compass className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditing) {
                                      setEditingNoteId(null);
                                    } else {
                                      setEditingNoteId(item.id);
                                      setNoteDraft(item.note ?? '');
                                    }
                                  }}
                                  className="p-1.5 rounded-lg text-metin-soluk hover:text-ana"
                                  aria-label={en ? 'Edit note' : 'Not düzenle'}
                                  title={en ? 'Edit note' : 'Not düzenle'}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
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
                            </div>
                            {isEditing && (
                              <div className="flex items-center gap-1.5 pt-1 border-t border-cizgi">
                                <input
                                  type="text"
                                  value={noteDraft}
                                  onChange={(e) => setNoteDraft(e.target.value)}
                                  placeholder={en ? 'Short reminder for this move…' : 'Bu hamle için kısa not…'}
                                  className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-yuzey border border-cizgi text-[11px] text-metin focus:outline-none focus:border-ana"
                                  onKeyDown={async (e) => {
                                    if (e.key === 'Escape') setEditingNoteId(null);
                                    if (e.key === 'Enter') {
                                      const trimmed = noteDraft.trim();
                                      await putRepertoireEntry({
                                        ...item,
                                        note: trimmed || undefined,
                                        updatedAt: Date.now(),
                                      });
                                      setEditingNoteId(null);
                                      await reloadRepertoire();
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const trimmed = noteDraft.trim();
                                    await putRepertoireEntry({
                                      ...item,
                                      note: trimmed || undefined,
                                      updatedAt: Date.now(),
                                    });
                                    setEditingNoteId(null);
                                    await reloadRepertoire();
                                  }}
                                  className="px-2 py-1 rounded-lg bg-ana text-ana-ustu text-[10px] font-semibold"
                                >
                                  {en ? 'Save' : 'Kaydet'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingNoteId(null)}
                                  className="px-2 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[10px] text-metin-soluk"
                                >
                                  {en ? 'Cancel' : 'İptal'}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <p className="text-metin-soluk py-3 text-center">
                    {en ? 'No cards match your filter.' : 'Filtreyle eşleşen kart yok.'}
                  </p>
                )
              ) : (
                <p className="text-metin-soluk py-3 text-center">{t('openings.emptyRepertoire')}</p>
              )}

              <RepertoireGapFinder
                entries={repertoire}
                side={repColorFilter}
                filters={filters}
                onChangeFilters={setFilters}
                en={en}
                onJumpToLine={(lineStr, gapSide) => {
                  setFlipped(gapSide === 'b');
                  selectLine(lineStr, true);
                  setTab('explorer');
                  setExplorerSource('sample');
                  focusBoard();
                }}
              />

              <div className="pt-2 border-t border-cizgi space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-semibold text-metin flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-ana" /> {t('openings.importPgnTitle')}
                  </label>
                  <select
                    aria-label={en ? 'Max plies to import' : 'Maksimum yarım hamle'}
                    value={importMaxPlies}
                    onChange={(e) => setImportMaxPlies(Number(e.target.value))}
                    className="px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
                  >
                    <option value={12}>{en ? 'First 12 plies' : 'İlk 12 yarım hamle'}</option>
                    <option value={20}>{en ? 'First 20 plies' : 'İlk 20 yarım hamle'}</option>
                    <option value={30}>{en ? 'First 30 plies' : 'İlk 30 yarım hamle'}</option>
                    <option value={0}>{en ? 'All moves' : 'Tüm hamleler'}</option>
                  </select>
                </div>
                <p className="text-[10px] text-metin-soluk">
                  {en
                    ? 'Supports multiple PGN games, nested (...) variations and { notes }.'
                    : 'Çoklu PGN oyunlarını, parantezli (...) alt varyantları ve { notları } destekler.'}
                </p>
                <textarea
                  value={pgnImportText}
                  onChange={(e) => setPgnImportText(e.target.value)}
                  rows={3}
                  placeholder="1. e4 c5 2. Nf3 (2. Nc3 Nc6) 2... d6 3. d4 cxd4..."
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
              {repertoire.length > 0 && !activeCard && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex p-0.5 rounded-lg bg-zemin border border-cizgi font-semibold text-[11px]">
                    {([
                      ['all', en ? 'All' : 'Tümü'],
                      ['w', t('lobby.white')],
                      ['b', t('lobby.black')],
                    ] as const).map(([c, label]) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setReviewColorFilter(c)}
                        className={`px-2 py-0.5 rounded-md ${
                          reviewColorFilter === c ? 'bg-ana text-ana-ustu' : 'text-metin-soluk'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {reviewOpeningNames.length > 0 && (
                    <select
                      aria-label={en ? 'Filter by opening' : 'Açılışa göre filtrele'}
                      value={reviewOpeningFilter}
                      onChange={(e) => setReviewOpeningFilter(e.target.value)}
                      className="flex-1 min-w-[140px] px-2 py-1 rounded-lg bg-zemin border border-cizgi text-[11px] text-metin"
                    >
                      <option value="">{en ? 'All openings' : 'Tüm açılışlar'}</option>
                      {reviewOpeningNames.map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              {activeCard ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-safran flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      {activeCard.color === 'w' ? t('lobby.white') : t('lobby.black')} —{' '}
                      {review.count} {t('openings.dueRemaining')}
                      {review.mode === 'cram' && (
                        <span className="px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-[10px] text-metin-soluk font-normal">
                          {en ? 'Cram (no FSRS)' : 'Önden (FSRS sabit)'}
                        </span>
                      )}
                      {review.mode === 'branch' && (
                        <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/35 text-[10px] text-ana font-normal">
                          {en ? 'Branch' : 'Bağlı Dal'}
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-[11px] text-metin-soluk truncate">
                      {activeCard.openingName || ''}
                    </span>
                  </div>

                  <div aria-live="polite" className="space-y-3">
                    {activeCard.opponentNote && (
                      <p className="rounded-lg bg-zemin border border-cizgi px-2.5 py-1.5 text-[11px] text-metin-soluk">
                        {activeCard.opponentNote}
                      </p>
                    )}
                    {context && <p className="text-metin-soluk">
                      {en ? `From your games · ${context.games}×` : `Maçlarından · ${context.games} kez`}
                      {' · '}{context.loss !== undefined
                        ? (en ? 'Evaluation loss' : 'Değerlendirme kaybı')
                        : (en ? 'Repertoire deviation' : 'Repertuvardan sapma')}
                    </p>}
                    {review.intro && (en ? 'Replaying the last moves…' : 'Son hamleler oynatılıyor…')}
                    {review.status === 'checking' && (en ? 'Checking with Stockfish…' : 'Stockfish kontrol ediyor…')}
                    {review.alternative && (en ? 'Strong alternative. Try your repertoire move. No penalty.'
                      : 'Güçlü bir alternatif. Puanın değişmedi. Şimdi repertuvarındaki hamleyi bul.')}
                    {review.ready && (
                      <div className="flex items-center justify-between gap-2">
                        <p>{context?.loss !== undefined
                          ? (en ? 'Find the suggested move on the board.' : 'Önerilen hamleyi tahtada bul.')
                          : t('openings.reviewPrompt')}</p>
                        <button type="button" className="rounded-lg bg-yuzey-2 px-3 py-2 text-safran font-semibold" onClick={review.showHint}>
                          {review.hint ? activeCard.san : en ? 'Hint (H)' : 'İpucu (H)'}
                        </button>
                      </div>
                    )}
                    {review.result && (
                      <div className="space-y-2.5">
                        {review.result.played ? (
                          <p className="text-ana font-bold">
                            ✓ {review.result.played.san} · {en ? ['', 'Again', 'Hard', 'Good', 'Easy'][review.result.grade]
                              : ['', 'Tekrar', 'Zor', 'İyi', 'Kolay'][review.result.grade]}
                          </p>
                        ) : (
                          <p className="text-safran font-bold">
                            {en ? 'Try again soon' : 'Birazdan tekrar dene'} · {review.group.map(e => e.san).join(' / ')}
                          </p>
                        )}
                        {(review.result.played?.note || activeCard.note) && (
                          <p className="rounded-lg bg-zemin border border-cizgi px-2.5 py-2 text-metin italic">
                            {review.result.played?.note || activeCard.note}
                          </p>
                        )}
                        <MoveNote
                          before={activeCard.fenBefore}
                          san={review.result.played?.san ?? activeCard.san}
                          after={review.result.played?.fenAfter ?? activeCard.fenAfter}
                        />
                        {context && <p className="text-metin-soluk">
                          {en ? 'You played ' : 'Maçta oynadığın hamle '}{context.played}
                          {context.loss !== undefined && ` (−${(context.loss / 100).toFixed(2)})`}
                        </p>}

                        {/* Manual FSRS grade override pills */}
                        <div className="space-y-1">
                          <span className="text-[10px] text-metin-soluk">
                            {en ? 'Adjust recall grade (optional)' : 'Hatırlama derecesini düzelt (isteğe bağlı)'}
                          </span>
                          <div className="grid grid-cols-4 gap-1" role="group" aria-label={en ? 'FSRS grade' : 'FSRS derecesi'}>
                            {([
                              [Rating.Again, en ? 'Again' : 'Tekrar'],
                              [Rating.Hard, en ? 'Hard' : 'Zor'],
                              [Rating.Good, en ? 'Good' : 'İyi'],
                              [Rating.Easy, en ? 'Easy' : 'Kolay'],
                            ] as const).map(([gVal, gLabel]) => (
                              <button
                                key={gVal}
                                type="button"
                                disabled={review.status === 'saving'}
                                aria-pressed={review.result?.grade === gVal}
                                onClick={() => review.overrideGrade(gVal)}
                                className={`py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                                  review.result?.grade === gVal
                                    ? gVal === Rating.Again
                                      ? 'bg-tehlike/20 border-tehlike text-tehlike'
                                      : 'bg-ana/15 border-ana text-ana'
                                    : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
                                }`}
                              >
                                {gLabel}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const target = review.result?.played ?? activeCard;
                              setFlipped(target.color === 'b');
                              setLine([
                                {
                                  fenBefore: target.fenBefore,
                                  fenAfter: target.fenAfter,
                                  san: target.san,
                                  uci: target.uci,
                                  from: target.uci.slice(0, 2) as Square,
                                  to: target.uci.slice(2, 4) as Square,
                                },
                              ]);
                              setCursor(1);
                              setTab('explorer');
                              focusBoard();
                            }}
                            className="px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-semibold shrink-0"
                          >
                            {en ? 'Explorer' : 'Kâşifte aç'}
                          </button>
                          {review.status === 'error' ? (
                            <button type="button" className="flex-1 py-2 rounded-xl bg-tehlike/15 text-tehlike font-semibold" onClick={review.retrySave}>
                              {en ? 'Could not save. Retry' : 'Kaydedilemedi. Tekrar dene'}
                            </button>
                          ) : (
                            <button type="button" disabled={review.status !== 'saved'} onClick={review.next}
                              className="flex-1 rounded-xl bg-ana text-ana-ustu py-2 font-semibold disabled:opacity-50">
                              {review.status === 'saving' ? '…' : review.count === 1 && review.result.grade !== Rating.Again
                                ? (en ? 'Finish' : 'Bitir') : (en ? 'Continue (Enter)' : 'Devam et (Enter)')}
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-5 text-center space-y-2.5">
                  {review.recap && (
                    <div className="rounded-xl bg-zemin border border-cizgi p-3 space-y-1.5 text-left">
                      <div className="font-bold text-ana">
                        {en ? 'Session recap' : 'Oturum özeti'}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                        <div className="rounded-lg bg-yuzey p-1.5">
                          <strong className="block text-base text-metin">{review.recap.total}</strong>
                          <span className="text-[10px] text-metin-soluk">{en ? 'Reviewed' : 'Tekrar'}</span>
                        </div>
                        <div className="rounded-lg bg-yuzey p-1.5">
                          <strong className="block text-base text-ana">{review.recap.clean}</strong>
                          <span className="text-[10px] text-metin-soluk">{en ? 'Clean' : 'Temiz'}</span>
                        </div>
                        <div className="rounded-lg bg-yuzey p-1.5">
                          <strong className="block text-base text-safran">{review.recap.again}</strong>
                          <span className="text-[10px] text-metin-soluk">{en ? 'Again' : 'Tekrarlandı'}</span>
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {!!filteredDueCards.length && (
                      <button
                        type="button"
                        className="rounded-xl bg-ana text-ana-ustu px-4 py-2 font-semibold"
                        onClick={() => startDue()}
                      >
                        {t('openings.tabReview')} ({filteredDueCards.length})
                      </button>
                    )}
                    {repertoire.some((r) => !r.suspended) && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            startBranch(
                              reviewColorFilter === 'b'
                                ? 'b'
                                : reviewColorFilter === 'w'
                                  ? 'w'
                                  : repColorFilter
                            )
                          }
                          className="rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 px-3 py-2 font-semibold text-metin"
                        >
                          {en ? 'Connected branch drill' : 'Bağlı dal çalışması'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startCram(
                              reviewColorFilter === 'b'
                                ? 'b'
                                : reviewColorFilter === 'w'
                                  ? 'w'
                                  : repColorFilter,
                              true
                            )
                          }
                          className="rounded-xl bg-yuzey-2 border border-cizgi hover:border-safran/60 px-3 py-2 font-semibold text-safran"
                        >
                          {en ? 'Cram / Hardest cards' : 'Önden çalış / En zorlar'}
                        </button>
                      </>
                    )}
                  </div>
                  <CheckCircle2 className="w-7 h-7 text-ana mx-auto" />
                  <div className="font-bold text-metin">
                    {filteredDueCards.length
                      ? (en ? 'Start a new session' : 'Yeni oturuma başla')
                      : t('openings.allCaughtUp')}
                  </div>
                  <p className="text-metin-soluk">
                    {filteredDueCards.length > 0
                      ? (en ? `${filteredDueCards.length} position(s) ready to review.` : `${filteredDueCards.length} konum tekrar için hazır.`)
                      : nextUpcomingDueMs
                        ? (en ? 'Next review · ' : 'Sonraki tekrar · ') + dueDate(nextUpcomingDueMs)
                        : t('openings.allCaughtUpDesc')}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
