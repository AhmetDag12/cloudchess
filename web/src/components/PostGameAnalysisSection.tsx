import { uiText, percent } from '../i18n/language.ts';
import { Coach } from './Coach';
import { trainableMoves, trainingLabel, type ReviewSide } from '../utils/training';
import { useState } from 'react';
import { BarChart3, FileSpreadsheet, RefreshCw, Sparkles } from 'lucide-react';
import { evalToWinPercent, type GameAnalysis, type MoveClass } from '../engine/analyzer';
import type { OpeningInfo } from '../hooks/useOpening';
import { useI18n } from '../i18n';
import { AnalysisPanel } from './AnalysisPanel';
import { GuidedReviewBar } from './analysis/GuidedReviewBar';
import { EvalGraph } from './EvalGraph';
import { SummaryCard } from './SummaryCard';
import { TimeGraph } from './TimeGraph';

import type { AnalyzedMove } from '../engine/analyzer';

interface PostGameAnalysisSectionProps {
  analysis: GameAnalysis;
  userColor?: ReviewSide;
  selectedPly: number;
  pgn: string;
  unifiedPgn?: string;
  opening: OpeningInfo | null;
  result?: string;
  whiteName?: string;
  blackName?: string;
  finalFen?: string;
  hideMoveList?: boolean;
  onSelectPly: (ply: number) => void;
  onPlayLineFromPly?: (plyBefore: number, ucis: string[]) => void;
  onStartMistakeTrainer?: () => void;
  onRetryMoveInline?: (move: AnalyzedMove) => void;
  onOpenFullAnalysis?: () => void;
  onPlayFromFen?: (fen: string) => void;
  onReanalyzeDeeper?: () => void;
}

export function PostGameAnalysisSection({
  analysis,
  userColor,
  selectedPly,
  pgn,
  unifiedPgn,
  opening,
  result,
  whiteName = uiText("Beyaz", "White"),
  blackName = uiText("Siyah", "Black"),
  finalFen,
  hideMoveList = false,
  onSelectPly,
  onPlayLineFromPly,
  onStartMistakeTrainer,
  onRetryMoveInline,
  onOpenFullAnalysis,
  onPlayFromFen,
  onReanalyzeDeeper,
}: PostGameAnalysisSectionProps) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'moves' | 'report'>('moves');

  const trainableMistakes = trainableMoves(analysis.moves, userColor).length;
  const initialWinWhite = analysis.initialEval ? evalToWinPercent(analysis.initialEval) : undefined;
  const initialCp =
    analysis.initialEval?.mate !== undefined
      ? analysis.initialEval.mate > 0
        ? 750
        : -750
      : analysis.initialEval?.cp;

  const handleSelectClass = (cls: MoveClass) => {
    const match =
      analysis.moves.find((m) => m.classification === cls && m.ply > selectedPly) ??
      analysis.moves.find((m) => m.classification === cls);
    if (match) {
      onSelectPly(match.ply);
      setTab('moves');
    }
  };

  return (
    <div className="space-y-2.5">
      {trainableMistakes > 0 && <Coach moves={analysis.moves} side={userColor} jump={onSelectPly} />}
      <GuidedReviewBar
        moves={analysis.moves}
        selectedPly={selectedPly}
        onSelectPly={onSelectPly}
        onPlayLineFromPly={onPlayLineFromPly}
        onRetryOnBoard={
          onRetryMoveInline
            ? (mv) => {
                if (mv) onRetryMoveInline(mv);
                else onStartMistakeTrainer?.();
              }
            : onStartMistakeTrainer && trainableMistakes > 0
              ? () => onStartMistakeTrainer()
              : undefined
        }
      />
      {/* Sabit kısa doğruluk özeti */}
      <div className="kart px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-sm bg-zemin border border-metin-soluk shrink-0" />
            <span className="text-metin-soluk truncate max-w-[90px]">{whiteName}</span>
            <span className="font-mono font-bold text-metin tabular">
              {percent(analysis.whiteAccuracy)}
            </span>
          </div>
          <span className="text-cizgi">•</span>
          <div className="inline-flex items-center gap-1.5 min-w-0">
            <span className="w-2.5 h-2.5 rounded-sm bg-metin border border-cizgi shrink-0" />
            <span className="text-metin-soluk truncate max-w-[90px]">{blackName}</span>
            <span className="font-mono font-bold text-metin tabular">
              {percent(analysis.blackAccuracy)}
            </span>
          </div>
        </div>

        {(onStartMistakeTrainer && trainableMistakes > 0 || onOpenFullAnalysis || onReanalyzeDeeper) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {onReanalyzeDeeper && (
              <button
                type="button"
                onClick={onReanalyzeDeeper}
                className="inline-flex items-center gap-1 px-2.5 min-h-9 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-semibold text-[11px] transition-colors shrink-0 touch-manipulation"
                title={lang === 'en' ? 'Re-analyze entire game at higher depth' : 'Maçı daha yüksek derinlikte yeniden tara'}
              >
                <RefreshCw className="w-3 h-3 text-ana" />
                <span>{lang === 'en' ? 'Re-analyze deeper' : 'Daha derin tara'}</span>
              </button>
            )}
            {onStartMistakeTrainer && trainableMistakes > 0 && (
              <button
                type="button"
                onClick={onStartMistakeTrainer}
                className="inline-flex items-center gap-1 px-3 min-h-9 rounded-lg bg-safran text-safran-ustu font-bold text-[11px] hover:opacity-95 transition-opacity shrink-0 touch-manipulation"
              >
                <Sparkles className="w-3 h-3" />
                <span>{trainingLabel(userColor, lang)} ({trainableMistakes})</span>
              </button>
            )}
            {onOpenFullAnalysis && (
              <button
                type="button"
                onClick={onOpenFullAnalysis}
                className="inline-flex items-center gap-1 px-3 min-h-9 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-semibold text-[11px] transition-colors shrink-0 touch-manipulation"
              >
                <span>{lang === 'en' ? 'Open in Analysis Studio (Maia)' : 'Maia ve tahtada detaylı incele'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* İki sekmeli kompakt panel: Grafik & Özet | Maç Raporu */}
      <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-yuzey border border-cizgi text-xs font-semibold">
        <button
          type="button"
          onClick={() => setTab('moves')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors touch-manipulation ${
            tab === 'moves'
              ? 'bg-ana text-ana-ustu'
              : 'text-metin-soluk hover:text-metin'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>{hideMoveList ? (lang === 'en' ? 'Eval & Time' : 'Grafikler') : t('analysis.tabMoves')}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('report')}
          className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg transition-colors touch-manipulation ${
            tab === 'report'
              ? 'bg-ana text-ana-ustu'
              : 'text-metin-soluk hover:text-metin'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>{t('analysis.tabReport')}</span>
        </button>
      </div>

      {tab === 'moves' ? (
        <div className="space-y-2.5">
          <EvalGraph
            moves={analysis.moves}
            selectedPly={selectedPly}
            initialWinWhite={initialWinWhite}
            initialCp={initialCp}
            onSelectPly={onSelectPly}
          />
          <TimeGraph
            pgn={pgn}
            moves={analysis.moves}
            selectedPly={selectedPly}
            onSelectPly={onSelectPly}
          />
          {!hideMoveList && (
            <AnalysisPanel
              analysis={analysis}
              selectedPly={selectedPly}
              pgn={pgn}
              hideNavControls
              hideCoachHeader
              onSelectPly={onSelectPly}
            />
          )}
        </div>
      ) : (
        <SummaryCard
          userColor={userColor}
          analysis={analysis}
          opening={opening}
          pgn={pgn}
          unifiedPgn={unifiedPgn}
          result={result}
          whiteName={whiteName}
          blackName={blackName}
          finalFen={finalFen}
          selectedPly={selectedPly}
          onJumpToPly={onSelectPly}
          onSelectClass={handleSelectClass}
          onStartMistakeTrainer={onStartMistakeTrainer}
          onPlayFromFen={onPlayFromFen}
        />
      )}
    </div>
  );
}
