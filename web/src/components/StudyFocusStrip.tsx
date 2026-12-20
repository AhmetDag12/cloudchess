import { useEffect, useRef, useState } from 'react';
import { ArrowRight, BarChart3, BookOpen, Compass, GraduationCap, Sparkles, Target } from 'lucide-react';
import type { UserProfile } from '../../../shared/protocol';
import { ENDGAME_LESSONS } from '../data/endgameLessons';
import { pathTopics } from '../data/learningPath';
import { POSITIONAL_STUDIES } from '../data/positionalStudies';
import { useI18n } from '../i18n';
import { getAllRepertoire, getAllStoredGames, type StoredGameRecord } from '../storage/idb';
import { loadEndgameProgress, loadPositionalProgress } from '../storage/training';
import { resolveUserColor } from '../utils/insightsEngine';
import { loadLesson } from '../utils/lessonSession';
import { reviewQueue } from '../utils/openingReview';
import { retryPositions } from '../utils/retryPositions';
import { reviewNames } from '../utils/reviewNames';
import { buildStudyFocus, type StudyFocusItem, type StudyFocusKind } from '../utils/studyFocus';
import type { ReviewContext } from './AnalysisSandboxView';

interface StudyFocusStripProps {
  profile: UserProfile | null;
  libraryVersion?: number;
  onOpenRepertoireReview?: () => void;
  onOpenMistakesRetry?: () => void;
  onAnalyzeGame?: (ctx: ReviewContext) => void;
  onOpenLessons?: (tab?: 'endgame' | 'positional', positionalId?: string) => void;
  onOpenPuzzleTopic?: (theme: string) => void;
}

function loadCompletedPathIds(): string[] {
  try {
    const raw = localStorage.getItem('cc_learning_path');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function FocusIcon({ kind }: { kind: StudyFocusKind }) {
  switch (kind) {
    case 'repertoire_due':
      return <BookOpen className="w-4 h-4 text-ana shrink-0" />;
    case 'mistakes_retry':
      return <Target className="w-4 h-4 text-safran shrink-0" />;
    case 'analyze_game':
      return <BarChart3 className="w-4 h-4 text-ana shrink-0" />;
    case 'lesson_resume':
      return <GraduationCap className="w-4 h-4 text-ana shrink-0" />;
    case 'positional_study':
      return <Compass className="w-4 h-4 text-safran shrink-0" />;
    case 'puzzle_path':
      return <Sparkles className="w-4 h-4 text-ana shrink-0" />;
  }
}

export function StudyFocusStrip({
  profile,
  libraryVersion = 0,
  onOpenRepertoireReview,
  onOpenMistakesRetry,
  onAnalyzeGame,
  onOpenLessons,
  onOpenPuzzleTopic,
}: StudyFocusStripProps) {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [items, setItems] = useState<StudyFocusItem[]>([]);
  const [latestUnanalyzed, setLatestUnanalyzed] = useState<StoredGameRecord | null>(null);

  const profileRef = useRef(profile);
  profileRef.current = profile;
  const analyzeRef = useRef(onAnalyzeGame);
  analyzeRef.current = onAnalyzeGame;

  const canAnalyze = Boolean(onAnalyzeGame);
  const userId = profile?.userId ?? '';
  const username = profile?.username ?? '';
  const lichessUsername = profile?.lichessUsername ?? '';

  useEffect(() => {
    let active = true;
    const names = new Set(
      reviewNames(profileRef.current)
        .map((n) => n.trim().toLowerCase())
        .filter(Boolean)
    );
    const resumed = loadLesson();
    const endgameProgress = loadEndgameProgress();
    const positionalProgress = loadPositionalProgress();
    const completedPathIds = loadCompletedPathIds();

    Promise.all([
      getAllRepertoire().catch(() => []),
      getAllStoredGames(200).catch(() => []),
    ]).then(([repertoire, games]) => {
      if (!active) return;
      const dueRepertoireCount = reviewQueue(repertoire, Date.now()).length;
      const resolvedGames = games.map((g) => ({
        ...g,
        userColor: resolveUserColor(g, names),
      }));
      const hasAnalyzed = resolvedGames.some((g) => Boolean(g.analysisSummary?.mistakes?.length));
      const retryMistakeCount = hasAnalyzed ? retryPositions(resolvedGames, '').length : 0;
      const unanalyzedGames = resolvedGames.filter(
        (g) => !g.analysisSummary && g.pgn && g.pgn.trim().length > 10
      );
      const newestUnanalyzed = unanalyzedGames[0] ?? null;
      setLatestUnanalyzed(newestUnanalyzed);

      const nextItems = buildStudyFocus({
        dueRepertoireCount,
        retryMistakeCount,
        unanalyzedGame:
          newestUnanalyzed && canAnalyze
            ? {
                id: newestUnanalyzed.id,
                labelTr: `${newestUnanalyzed.whiteName || 'Beyaz'} – ${newestUnanalyzed.blackName || 'Siyah'} (${newestUnanalyzed.result})`,
                labelEn: `${newestUnanalyzed.whiteName || 'White'} vs ${newestUnanalyzed.blackName || 'Black'} (${newestUnanalyzed.result})`,
                count: unanalyzedGames.length,
              }
            : null,
        resumedLesson:
          resumed.moves.length > 0
            ? {
                id: resumed.lesson.id,
                titleTr: resumed.lesson.titleTr,
                titleEn: resumed.lesson.titleEn,
                movesCount: resumed.moves.length,
              }
            : null,
        completedEndgameIds: endgameProgress.completedIds,
        totalEndgameCount: ENDGAME_LESSONS.length,
        completedPathIds,
        pathTopics,
        completedPositionalIds: positionalProgress.completedIds,
        positionalStudies: POSITIONAL_STUDIES.map((s) => ({
          id: s.id,
          titleTr: s.titleTr,
          titleEn: s.titleEn,
        })),
      });
      setItems(nextItems);
    });

    return () => {
      active = false;
    };
  }, [userId, username, lichessUsername, libraryVersion, canAnalyze]);

  if (items.length === 0) return null;

  const handleOpen = (item: StudyFocusItem) => {
    if (item.kind === 'repertoire_due') {
      onOpenRepertoireReview?.();
    } else if (item.kind === 'mistakes_retry') {
      onOpenMistakesRetry?.();
    } else if (item.kind === 'analyze_game' && latestUnanalyzed && analyzeRef.current) {
      analyzeRef.current({
        id: latestUnanalyzed.id,
        userColor: latestUnanalyzed.userColor,
        pgn: latestUnanalyzed.pgn,
        initialFen: latestUnanalyzed.initialFen,
        result: latestUnanalyzed.result,
        whiteName: latestUnanalyzed.whiteName,
        blackName: latestUnanalyzed.blackName,
        openingLabel: latestUnanalyzed.opening,
        autoAnalyze: true,
      });
    } else if (item.kind === 'lesson_resume') {
      onOpenLessons?.('endgame');
    } else if (item.kind === 'positional_study') {
      onOpenLessons?.('positional', item.targetId);
    } else if (item.kind === 'puzzle_path' && item.targetId) {
      onOpenPuzzleTopic?.(item.targetId);
    }
  };

  return (
    <section className="lobby-extras space-y-2 pt-1" aria-label={en ? 'Your study queue' : 'Kişisel çalışma sıran'}>
      <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-metin-soluk">
        {en ? 'Your study queue' : 'Kişisel çalışma sıran'}
      </h2>
      <div className={`grid gap-2.5 ${items.length === 1 ? 'grid-cols-1' : items.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        {items.map((item) => (
          <button
            key={`${item.kind}-${item.targetId ?? 'all'}`}
            type="button"
            onClick={() => handleOpen(item)}
            className="kart p-3 sm:p-3.5 text-left hover:border-ana/60 transition-colors flex flex-col justify-between gap-2 min-h-11 min-w-0 touch-manipulation"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 text-xs font-bold text-metin min-w-0">
                <FocusIcon kind={item.kind} />
                <span className="truncate">{en ? item.titleEn : item.titleTr}</span>
              </div>
              <p className="text-[11px] leading-snug text-metin-soluk line-clamp-2">
                {en ? item.detailEn : item.detailTr}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ana">
              {en ? item.ctaEn : item.ctaTr}
              <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
