import { uiText, percent } from '../i18n/language.ts';
import { Coach } from './Coach';
import { trainableMoves, trainingLabel, type ReviewSide } from '../utils/training';
import { useState } from 'react';
import { BarChart3, FileSpreadsheet, Sparkles } from 'lucide-react';
import { evalToWinPercent, type GameAnalysis } from '../engine/analyzer';
import type { OpeningInfo } from '../hooks/useOpening';
import { useI18n } from '../i18n';
import { AnalysisPanel } from './AnalysisPanel';
import { EvalGraph } from './EvalGraph';
import { SummaryCard } from './SummaryCard';
import { TimeGraph } from './TimeGraph';

interface PostGameAnalysisSectionProps {
  analysis: GameAnalysis;
  userColor?: ReviewSide;
  selectedPly: number;
  pgn: string;
  opening: OpeningInfo | null;
  result?: string;
  whiteName?: string;
  blackName?: string;
  finalFen?: string;
  onSelectPly: (ply: number) => void;
  onStartMistakeTrainer?: () => void;
  onOpenFullAnalysis?: () => void;
  onPlayFromFen?: (fen: string) => void;
}

export function PostGameAnalysisSection({
  analysis,
  userColor,
  selectedPly,
  pgn,
  opening,
  result,
  whiteName = uiText("Beyaz", "White"),
  blackName = uiText("Siyah", "Black"),
  finalFen,
  onSelectPly,
  onStartMistakeTrainer,
  onOpenFullAnalysis,
  onPlayFromFen,
}: PostGameAnalysisSectionProps) {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'moves' | 'report'>('moves');

  const trainableMistakes = trainableMoves(analysis.moves, userColor).length;
  const initialWinWhite = analysis.initialEval ? evalToWinPercent(analysis.initialEval) : undefined;

  return (
    <div className="space-y-2.5">
      {trainableMistakes > 0 && <Coach moves={analysis.moves} side={userColor} jump={onSelectPly} />}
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

        {(onStartMistakeTrainer && trainableMistakes > 0 || onOpenFullAnalysis) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {onStartMistakeTrainer && trainableMistakes > 0 && (
              <button
                type="button"
                onClick={onStartMistakeTrainer}
                className="inline-flex items-center gap-1 px-3 min-h-10 rounded-lg bg-safran text-safran-ustu font-bold text-[11px] hover:opacity-95 transition-opacity shrink-0 touch-manipulation"
              >
                <Sparkles className="w-3 h-3" />
                <span>{trainingLabel(userColor, lang)} ({trainableMistakes})</span>
              </button>
            )}
            {onOpenFullAnalysis && (
              <button
                type="button"
                onClick={onOpenFullAnalysis}
                className="inline-flex items-center gap-1 px-3 min-h-10 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-semibold text-[11px] transition-colors shrink-0 touch-manipulation"
              >
                <span>{lang === 'en' ? 'Open in Analysis Studio (Maia)' : 'Maia ve tahtada detaylı incele'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* İki sekmeli kompakt panel: Hamleler & Grafik | Maç Raporu */}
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
          <span>{t('analysis.tabMoves')}</span>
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
            onSelectPly={onSelectPly}
          />
          <TimeGraph
            pgn={pgn}
            moves={analysis.moves}
            selectedPly={selectedPly}
            onSelectPly={onSelectPly}
          />
          <AnalysisPanel
            analysis={analysis}
            selectedPly={selectedPly}
            pgn={pgn}
            hideNavControls
            hideCoachHeader
            onSelectPly={onSelectPly}
          />
        </div>
      ) : (
        <SummaryCard
          userColor={userColor}
          analysis={analysis}
          opening={opening}
          pgn={pgn}
          result={result}
          whiteName={whiteName}
          blackName={blackName}
          finalFen={finalFen}
          selectedPly={selectedPly}
          onJumpToPly={onSelectPly}
          onStartMistakeTrainer={onStartMistakeTrainer}
          onPlayFromFen={onPlayFromFen}
        />
      )}
    </div>
  );
}
