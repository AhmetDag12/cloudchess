import { uiText, isEnglish, percent } from '../i18n/language.ts';
import { trainableMoves, trainingLabel, type ReviewSide } from '../utils/training';
import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { BookOpen, Check, ChevronLeft, ChevronRight, Copy, Download, ImageDown, Plus, Sparkles } from 'lucide-react';
import { MOVE_CLASSES, type AnalyzedMove, type GameAnalysis, type MoveClass } from '../engine/analyzer';
import type { OpeningInfo } from '../hooks/useOpening';
import { localizeOpeningName } from '../utils/openingStudy.ts';
import { useI18n } from '../i18n';
import { getAllRepertoire, putRepertoireEntry } from '../storage/idb';
import { buildAnnotatedPgn, downloadTextFile } from '../utils/annotatedPgn';
import { copyToClipboard } from '../utils/chessHelpers';
import {
  createRepertoireEntry,
  findPrepDeviation,
  type PrepDeviation,
} from '../utils/repertoire';
import { downloadShareCardPng } from '../utils/shareCard';
import { StudioMenuIcon } from './MenuIcons';
import { MOVE_CLASS_META, MoveBadge } from './MoveBadge';

interface Props {
  analysis: GameAnalysis;
  userColor?: ReviewSide;
  opening: OpeningInfo | null;
  pgn?: string;
  unifiedPgn?: string;
  result?: string;
  whiteName?: string;
  blackName?: string;
  finalFen?: string;
  selectedPly?: number;
  onJumpToPly: (ply: number) => void;
  onSelectClass?: (cls: MoveClass) => void;
  onStartMistakeTrainer?: () => void;
  onPlayFromFen?: (fen: string) => void;
}

function extractKeyMoments(moves: AnalyzedMove[]): AnalyzedMove[] {
  const scored = moves
    .filter(
      (m) =>
        m.classification === 'Blunder' ||
        m.classification === 'Miss' ||
        m.classification === 'Mistake' ||
        m.classification === 'Brilliant' ||
        m.classification === 'Great'
    )
    .map((m) => {
      let score = m.winDrop;
      if (m.classification === 'Brilliant') score += 45;
      else if (m.classification === 'Great') score += 28;
      else if (m.classification === 'Blunder') score += 40;
      else if (m.classification === 'Miss') score += 32;
      else if (m.classification === 'Mistake') score += 16;
      return { move: m, score };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored
    .slice(0, 6)
    .map((x) => x.move)
    .sort((a, b) => a.ply - b.ply);
}

export function SummaryCard({
  analysis,
  userColor,
  opening,
  pgn,
  unifiedPgn,
  result,
  whiteName = uiText("Beyaz", "White"),
  blackName = uiText("Siyah", "Black"),
  finalFen,
  selectedPly,
  onJumpToPly,
  onSelectClass,
  onStartMistakeTrainer,
  onPlayFromFen,
}: Props) {
  const { t, lang } = useI18n();
  const [exportingCard, setExportingCard] = useState(false);
  const [copiedPgn, setCopiedPgn] = useState(false);
  const [prepDeviation, setPrepDeviation] = useState<PrepDeviation | null>(null);
  const [addedDeviation, setAddedDeviation] = useState(false);

  useEffect(() => {
    setAddedDeviation(false);
    if (!pgn) {
      setPrepDeviation(null);
      return;
    }
    let active = true;
    getAllRepertoire().then((rep) => {
      if (!active || rep.length === 0) return;
      const devW = userColor === 'b' ? null : findPrepDeviation(pgn, rep, 'w', analysis.initialFen);
      const devB = userColor === 'w' ? null : findPrepDeviation(pgn, rep, 'b', analysis.initialFen);
      const chosen =
        devW && devB
          ? devW.ply <= devB.ply
            ? devW
            : devB
          : devW ?? devB ?? null;
      setPrepDeviation(chosen);
    });
    return () => {
      active = false;
    };
  }, [pgn, analysis.initialFen, userColor]);

  const handleAddDeviationToRep = async () => {
    if (!prepDeviation || addedDeviation) return;
    try {
      const c = new Chess(prepDeviation.fenBefore);
      const m = c.move({
        from: prepDeviation.playedUci.slice(0, 2),
        to: prepDeviation.playedUci.slice(2, 4),
        ...(prepDeviation.playedUci[4]
          ? { promotion: prepDeviation.playedUci[4] as 'q' | 'r' | 'b' | 'n' }
          : {}),
      });
      if (!m) return;
      await putRepertoireEntry(
        createRepertoireEntry({
          color: prepDeviation.color,
          fenBefore: prepDeviation.fenBefore,
          uci: prepDeviation.playedUci,
          san: m.san,
          fenAfter: c.fen(),
          openingName: opening ? `${opening.eco} ${opening.name}` : prepDeviation.openingName,
        })
      );
      setAddedDeviation(true);
    } catch {
      // ignore
    }
  };

  const summaryText = (() => {
    const diff = analysis.whiteAccuracy - analysis.blackAccuracy;
    if (Math.abs(diff) < 3.5) {
      return uiText("İki tarafın da yakın doğrulukla oynadığı dengeli bir mücadele oldu.", "Both sides played with similar accuracy.");
    }
    return diff > 0
      ? (isEnglish() ? `${whiteName} played more consistently and kept the initiative.` : `${whiteName} oyun boyunca daha tutarlı ve yüksek doğrulukla inisiyatifi elinde tuttu.`)
      : (isEnglish() ? `${blackName} found more accurate moves at critical moments.` : `${blackName} kritik anlarda daha isabetli tercihler yaparak üstünlük kurdu.`);
  })();

  const trainableMistakes = trainableMoves(analysis.moves, userColor).length;

  const keyMoments = useMemo(() => extractKeyMoments(analysis.moves), [analysis.moves]);

  const handleStepKeyMoment = (dir: -1 | 1) => {
    if (keyMoments.length === 0) return;
    const cur = selectedPly ?? 0;
    if (dir === 1) {
      const next = keyMoments.find((m) => m.ply > cur) ?? keyMoments[0];
      onJumpToPly(next.ply);
    } else {
      const prev = [...keyMoments].reverse().find((m) => m.ply < cur) ?? keyMoments[keyMoments.length - 1];
      onJumpToPly(prev.ply);
    }
  };

  const annotatedPgnText = useMemo(() => {
    if (unifiedPgn) return unifiedPgn;
    if (analysis.moves.length === 0) return '';
    return buildAnnotatedPgn({
      analysis,
      whiteName,
      blackName,
      result,
      opening: opening ? { eco: opening.eco, name: opening.name } : undefined,
      lang: lang === 'en' ? 'en' : 'tr',
    });
  }, [unifiedPgn, analysis, whiteName, blackName, result, opening, lang]);

  const practiceFen = useMemo(() => {
    const selectedMove = selectedPly ? analysis.moves.find((m) => m.ply === selectedPly) : undefined;
    return selectedMove?.fenBefore ?? analysis.biggestBlunder?.fenBefore ?? finalFen;
  }, [selectedPly, analysis.moves, analysis.biggestBlunder, finalFen]);

  const handleDownloadAnnotatedPgn = () => {
    if (!annotatedPgnText) return;
    const slug = `${whiteName}-${blackName}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'game';
    downloadTextFile(`cloudchess-${slug}-annotated.pgn`, annotatedPgnText);
  };

  const handleCopyAnnotatedPgn = async () => {
    if (!annotatedPgnText) return;
    const ok = await copyToClipboard(annotatedPgnText);
    if (ok) {
      setCopiedPgn(true);
      window.setTimeout(() => setCopiedPgn(false), 1800);
    }
  };

  const handleDownloadCard = async () => {
    const fen =
      finalFen ||
      analysis.moves[analysis.moves.length - 1]?.fenAfter ||
      analysis.initialFen ||
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    setExportingCard(true);
    try {
      const evalSeries = analysis.moves.map((m) => {
        if (m.evalAfter.mated === 'b') return 700;
        if (m.evalAfter.mated === 'w') return -700;
        if (m.evalAfter.mate !== undefined) return m.evalAfter.mate > 0 ? 700 : -700;
        return m.evalAfter.cp ?? 0;
      });
      await downloadShareCardPng({
        fen,
        whiteName,
        blackName,
        result,
        opening: opening ? `${opening.eco} ${opening.name}` : undefined,
        whiteAccuracy: analysis.whiteAccuracy,
        blackAccuracy: analysis.blackAccuracy,
        evalSeries,
      });
    } finally {
      setExportingCard(false);
    }
  };

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3.5 space-y-3 text-sm text-metin">
      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-cizgi pb-2">
        <span className="font-semibold text-sm text-metin">
          {uiText("Maç Raporu", "Game report")} {result ? `(${result})` : ''}
        </span>
        {opening && (
          <span className="text-[11px] px-2 py-0.5 rounded-lg bg-ana/15 border border-ana/40 text-ana truncate max-w-full">
            {opening.eco} • {localizeOpeningName(opening.name, isEnglish())}
          </span>
        )}
      </div>

      {/* Doğruluk, ACPL ve Tahmini ELO */}
      <div className="grid grid-cols-2 gap-2.5 text-center">
        <div className="bg-zemin border border-cizgi rounded-xl p-2.5 space-y-0.5">
          <div className="text-[11px] text-metin-soluk truncate">{whiteName}</div>
          <div className="text-xl font-bold font-mono text-metin">{percent(analysis.whiteAccuracy)}</div>
          <div className="text-[10px] font-mono text-metin-soluk">
            ~{analysis.whiteEstimatedElo} ELO • ACPL {analysis.whiteAcpl}
          </div>
        </div>
        <div className="bg-zemin border border-cizgi rounded-xl p-2.5 space-y-0.5">
          <div className="text-[11px] text-metin-soluk truncate">{blackName}</div>
          <div className="text-xl font-bold font-mono text-metin">{percent(analysis.blackAccuracy)}</div>
          <div className="text-[10px] font-mono text-metin-soluk">
            ~{analysis.blackEstimatedElo} ELO • ACPL {analysis.blackAcpl}
          </div>
        </div>
      </div>

      {/* Evre bazlı doğruluk */}
      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
        {[
          { label: uiText("Açılış", "Opening"), data: analysis.phaseAccuracy.opening },
          { label: uiText("Oyun Ortası", "Middlegame"), data: analysis.phaseAccuracy.middlegame },
          { label: uiText("Oyun Sonu", "Endgame"), data: analysis.phaseAccuracy.endgame },
        ].map((phase) => (
          <div
            key={phase.label}
            className="bg-zemin border border-cizgi rounded-lg py-1.5 px-1"
          >
            <div className="text-[10px] text-metin-soluk">{phase.label}</div>
            <div className="font-mono font-semibold text-metin mt-0.5">
              {phase.data.w !== undefined ? percent(Math.round(phase.data.w)) : '—'}{' '}
              <span className="text-metin-soluk">/</span>{' '}
              {phase.data.b !== undefined ? percent(Math.round(phase.data.b)) : '—'}
            </div>
          </div>
        ))}
      </div>

      {prepDeviation && (
        <div className="bg-safran/10 border border-safran/45 rounded-xl p-2.5 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-safran flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              {lang === 'en' ? 'Opening Preparation Check' : 'Hazırlığından Nerede Çıktın?'}
            </span>
            <span className="font-mono text-[10px] text-metin-soluk">
              {prepDeviation.moveNumber}
              {prepDeviation.color === 'w' ? '.' : '...'}
            </span>
          </div>
          <p className="text-[11px] text-metin leading-snug">
            {prepDeviation.whoDeviated === 'user'
              ? lang === 'en'
                ? `In ${prepDeviation.openingName || 'this line'}, you played ${prepDeviation.playedSan} instead of your prepared move ${prepDeviation.expectedSan}.`
                : `${prepDeviation.openingName || 'Bu varyantta'} hazırlığındaki ${prepDeviation.expectedSan} yerine ${prepDeviation.playedSan} oynadın.`
              : lang === 'en'
                ? `Your opponent left your preparation (${prepDeviation.openingName || 'book'}) with ${prepDeviation.expectedSan}.`
                : `Rakip ${prepDeviation.moveNumber}. hamlede (${prepDeviation.expectedSan}) hazırlığından saptı.`}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onJumpToPly(prepDeviation.ply)}
              className="px-2.5 py-1 rounded-lg bg-yuzey border border-cizgi hover:border-ana/50 text-[11px] font-medium text-metin"
            >
              {lang === 'en' ? 'Jump to Move' : 'Hamleye Git'}
            </button>
            <button
              type="button"
              onClick={handleAddDeviationToRep}
              disabled={addedDeviation}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ana/20 border border-ana/50 text-[11px] font-semibold text-ana disabled:opacity-60"
            >
              <Plus className="w-3 h-3" />
              {addedDeviation
                ? lang === 'en'
                  ? 'Added to Repertoire'
                  : 'Repertuvara Eklendi'
                : lang === 'en'
                  ? '+ Add to Repertoire'
                  : '+ Repertuvara Ekle'}
            </button>
          </div>
        </div>
      )}

      {/* Kilit Anlar (Oyun İncelemesi) */}
      {keyMoments.length > 0 && (
        <div className="bg-zemin border border-cizgi rounded-xl p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-safran">{t('summary.keyMoments')}</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleStepKeyMoment(-1)}
                className="p-1 rounded-md bg-yuzey border border-cizgi hover:border-ana/50 text-metin"
                aria-label={uiText("Önceki kilit an", "Previous key moment")}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleStepKeyMoment(1)}
                className="p-1 rounded-md bg-yuzey border border-cizgi hover:border-ana/50 text-metin"
                aria-label={uiText("Sonraki kilit an", "Next key moment")}
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {keyMoments.map((m) => (
              <button
                key={m.ply}
                type="button"
                onClick={() => onJumpToPly(m.ply)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-mono transition-colors ${
                  selectedPly === m.ply
                    ? 'bg-safran/25 border-safran text-metin font-bold'
                    : 'bg-yuzey border-cizgi hover:border-ana/50 text-metin'
                }`}
              >
                <MoveBadge classification={m.classification} size="xs" />
                <span>
                  {Math.ceil(m.ply / 2)}
                  {m.color === 'w' ? '.' : '...'} {m.san}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Hamle sınıfı özet tablosu */}
      <div className="bg-zemin border border-cizgi rounded-xl overflow-hidden text-[11px]">
        <div className="grid grid-cols-[1fr_44px_44px] px-2.5 py-1.5 bg-yuzey text-metin-soluk font-semibold border-b border-cizgi">
          <span>{uiText("Hamle Sınıfı", "Move classification")}</span>
          <span className="text-center">{uiText("Beyaz", "White")}</span>
          <span className="text-center">{uiText("Siyah", "Black")}</span>
        </div>
        <div className="divide-y divide-cizgi">
          {MOVE_CLASSES.filter(
            (cls) => analysis.classCounts.w[cls] > 0 || analysis.classCounts.b[cls] > 0
          ).map((cls) => {
            const meta = MOVE_CLASS_META[cls];
            const inner = (
              <>
                <span className={`font-medium flex items-center gap-2 ${meta.textClass}`}>
                  <MoveBadge classification={cls} size="xs" />
                  <span>{meta.shortLabel}</span>
                </span>
                <span className="text-center font-mono font-semibold text-metin">
                  {analysis.classCounts.w[cls]}
                </span>
                <span className="text-center font-mono font-semibold text-metin">
                  {analysis.classCounts.b[cls]}
                </span>
              </>
            );
            return onSelectClass ? (
              <button
                key={cls}
                type="button"
                onClick={() => onSelectClass(cls)}
                className="w-full grid grid-cols-[1fr_44px_44px] px-2.5 py-1.5 items-center text-left hover:bg-yuzey-2 transition-colors"
                title={uiText('Bu sınıftaki hamleye git', 'Jump to move of this class')}
              >
                {inner}
              </button>
            ) : (
              <div key={cls} className="grid grid-cols-[1fr_44px_44px] px-2.5 py-1.5 items-center">
                {inner}
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-metin-soluk leading-relaxed">{summaryText}</p>

      {/* Kritik anlara sıçrama, Paylaşım Kartı & Hatalarımı Çöz */}
      <div className="flex flex-wrap gap-2">
        {analysis.bestMove && (
          <button
            onClick={() => onJumpToPly(analysis.bestMove!.ply)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 text-ana text-xs font-medium hover:bg-ana/25 transition-colors"
          >
            <MoveBadge classification={analysis.bestMove.classification} size="xs" />
            <span>
              {uiText("En İyi:", "Best move")} {Math.ceil(analysis.bestMove.ply / 2)}. {analysis.bestMove.san}
            </span>
          </button>
        )}
        {analysis.biggestBlunder && (
          <button
            onClick={() => onJumpToPly(analysis.biggestBlunder!.ply)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-tehlike/15 border border-tehlike/40 text-tehlike text-xs font-medium hover:bg-tehlike/25 transition-colors"
          >
            <MoveBadge classification={analysis.biggestBlunder.classification} size="xs" />
            <span>
              {uiText("Kritik Hata:", "Critical mistake")} {Math.ceil(analysis.biggestBlunder.ply / 2)}. {analysis.biggestBlunder.san}
            </span>
          </button>
        )}
        <button
          type="button"
          disabled={exportingCard}
          onClick={handleDownloadCard}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs font-medium transition-colors"
        >
          <ImageDown className="w-3.5 h-3.5 text-ana" />
          {t('summary.downloadCard')}
        </button>
        {annotatedPgnText && (
          <>
            <button
              type="button"
              onClick={handleDownloadAnnotatedPgn}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs font-medium transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-ana" />
              {lang === 'en' ? 'Annotated PGN' : 'Açıklamalı PGN'}
            </button>
            <button
              type="button"
              onClick={handleCopyAnnotatedPgn}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-safran/60 text-metin text-xs font-medium transition-colors"
            >
              {copiedPgn ? (
                <Check className="w-3.5 h-3.5 text-ana" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-safran" />
              )}
              {copiedPgn
                ? lang === 'en'
                  ? 'Copied'
                  : 'Kopyalandı'
                : lang === 'en'
                  ? 'Copy PGN'
                  : 'PGN kopyala'}
            </button>
          </>
        )}
        {onPlayFromFen && practiceFen && (
          <button
            type="button"
            onClick={() => onPlayFromFen(practiceFen)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ana/15 border border-ana/40 hover:bg-ana/25 text-ana text-xs font-semibold transition-colors"
          >
            <StudioMenuIcon name="bot" className="w-3.5 h-3.5 shrink-0" />
            {lang === 'en' ? 'Practice vs Maia' : 'Bu konumdan botla oyna'}
          </button>
        )}
        {onStartMistakeTrainer && trainableMistakes > 0 && (
          <button
            onClick={onStartMistakeTrainer}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-safran hover:opacity-95 text-safran-ustu text-xs font-bold transition-colors mt-1"
          >
            <Sparkles className="w-3.5 h-3.5" /> {trainingLabel(userColor, lang)} ({trainableMistakes})
          </button>
        )}
      </div>
    </div>
  );
}
