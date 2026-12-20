export type StudyFocusKind =
  | 'repertoire_due'
  | 'mistakes_retry'
  | 'analyze_game'
  | 'lesson_resume'
  | 'puzzle_path'
  | 'positional_study';

export interface StudyFocusItem {
  kind: StudyFocusKind;
  count?: number;
  targetId?: string;
  titleTr: string;
  titleEn: string;
  detailTr: string;
  detailEn: string;
  ctaTr: string;
  ctaEn: string;
}

export interface StudyFocusInput {
  dueRepertoireCount: number;
  retryMistakeCount: number;
  unanalyzedGame?: {
    id: string;
    labelTr: string;
    labelEn: string;
    count: number;
  } | null;
  resumedLesson?: {
    id: string;
    titleTr: string;
    titleEn: string;
    movesCount: number;
  } | null;
  completedEndgameIds: string[];
  totalEndgameCount: number;
  completedPathIds: string[];
  pathTopics: readonly (readonly string[])[];
  completedPositionalIds: string[];
  positionalStudies: ReadonlyArray<{
    id: string;
    titleTr: string;
    titleEn: string;
  }>;
}

export function buildStudyFocus(input: StudyFocusInput): StudyFocusItem[] {
  const {
    dueRepertoireCount,
    retryMistakeCount,
    unanalyzedGame,
    resumedLesson,
    completedEndgameIds,
    totalEndgameCount,
    completedPathIds,
    pathTopics,
    completedPositionalIds,
    positionalStudies,
  } = input;

  const hasActivity =
    dueRepertoireCount > 0 ||
    retryMistakeCount > 0 ||
    Boolean(unanalyzedGame && unanalyzedGame.count > 0) ||
    Boolean(resumedLesson && resumedLesson.movesCount > 0) ||
    completedEndgameIds.length > 0 ||
    completedPathIds.length > 0 ||
    completedPositionalIds.length > 0;

  if (!hasActivity) return [];

  const items: StudyFocusItem[] = [];
  const nextPositional = positionalStudies.find(
    (study) => !completedPositionalIds.includes(study.id)
  );
  const nextTopic = pathTopics.find(
    (topic) => !completedPathIds.includes(topic[0])
  );

  // 1. Due opening repertoire cards
  if (dueRepertoireCount > 0) {
    items.push({
      kind: 'repertoire_due',
      count: dueRepertoireCount,
      titleTr: `Açılış tekrarı · ${dueRepertoireCount} konum`,
      titleEn: `Opening review · ${dueRepertoireCount} due`,
      detailTr: 'FSRS planına göre zamanı gelen repertuvar hamleleri hazır.',
      detailEn: 'Repertoire positions due for spaced repetition.',
      ctaTr: 'Tekrara başla',
      ctaEn: 'Start review',
    });
  }

  // 2. Repeated personal game mistakes
  if (retryMistakeCount > 0) {
    items.push({
      kind: 'mistakes_retry',
      count: retryMistakeCount,
      titleTr: `Maç hatalarını çalış · ${retryMistakeCount} konum`,
      titleEn: `Replay mistakes · ${retryMistakeCount} positions`,
      detailTr: 'Kendi analizli maçlarında tekrarlanan kritik anları yeniden çöz.',
      detailEn: 'Retry recurring turning points from your analyzed games.',
      ctaTr: 'Hataları çöz',
      ctaEn: 'Practice now',
    });
  }

  // 3. Unanalyzed recent game (bridges Play -> Analyze -> Retry loop)
  if (unanalyzedGame && unanalyzedGame.count > 0 && items.length < 3) {
    items.push({
      kind: 'analyze_game',
      count: unanalyzedGame.count,
      targetId: unanalyzedGame.id,
      titleTr:
        unanalyzedGame.count === 1
          ? 'Son maçını analiz et'
          : `Analiz bekleyen ${unanalyzedGame.count} maç`,
      titleEn:
        unanalyzedGame.count === 1
          ? 'Analyze your latest game'
          : `${unanalyzedGame.count} unanalyzed games`,
      detailTr: `${unanalyzedGame.labelTr} — Stockfish ve Maia ile hatalarını çıkar.`,
      detailEn: `${unanalyzedGame.labelEn} — find turning points with Stockfish & Maia.`,
      ctaTr: 'Analizi başlat',
      ctaEn: 'Run analysis',
    });
  }

  // 4. Resumed endgame lesson, or next positional study if user has started them
  if (resumedLesson && resumedLesson.movesCount > 0 && items.length < 3) {
    items.push({
      kind: 'lesson_resume',
      targetId: resumedLesson.id,
      titleTr: 'Kaldığın ders',
      titleEn: 'Resume lesson',
      detailTr: `${resumedLesson.titleTr} (${completedEndgameIds.length}/${totalEndgameCount} tamamlandı)`,
      detailEn: `${resumedLesson.titleEn} (${completedEndgameIds.length}/${totalEndgameCount} completed)`,
      ctaTr: 'Devam et',
      ctaEn: 'Continue',
    });
  } else if (
    completedPositionalIds.length > 0 &&
    nextPositional &&
    items.length < 3
  ) {
    items.push({
      kind: 'positional_study',
      targetId: nextPositional.id,
      titleTr: 'Konumsal plan',
      titleEn: 'Positional plan',
      detailTr: `${nextPositional.titleTr} (${completedPositionalIds.length}/${positionalStudies.length})`,
      detailEn: `${nextPositional.titleEn} (${completedPositionalIds.length}/${positionalStudies.length})`,
      ctaTr: 'Planı incele',
      ctaEn: 'Open study',
    });
  }

  // 5. Next puzzle study path topic if user has started the path
  if (completedPathIds.length > 0 && nextTopic && items.length < 3) {
    items.push({
      kind: 'puzzle_path',
      targetId: nextTopic[0],
      titleTr: 'Çalışma yolu',
      titleEn: 'Study path',
      detailTr: `${nextTopic[1]} (${completedPathIds.length}/${pathTopics.length})`,
      detailEn: `${nextTopic[2]} (${completedPathIds.length}/${pathTopics.length})`,
      ctaTr: 'Bulmaca çöz',
      ctaEn: 'Solve topic',
    });
  }

  // 6. Gently surface positional studies for active learners who haven't tried them yet
  if (
    items.length > 0 &&
    items.length < 3 &&
    nextPositional &&
    !items.some((item) => item.kind === 'positional_study')
  ) {
    items.push({
      kind: 'positional_study',
      targetId: nextPositional.id,
      titleTr: 'Konumsal plan',
      titleEn: 'Positional plan',
      detailTr: `${nextPositional.titleTr} · Birden fazla doğru plan`,
      detailEn: `${nextPositional.titleEn} · Multiple valid plans`,
      ctaTr: 'Dersi aç',
      ctaEn: 'Open study',
    });
  }

  return items.slice(0, 3);
}
