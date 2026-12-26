import type { Key } from '@lichess-org/chessground/types';
import { BookOpen, Copy, Download, ImageDown, Swords } from 'lucide-react';
import type { GameAnalysis } from '../../engine/analyzer';
import { getWorkerApiUrl } from '../../hooks/useChessRoom';
import type { OpeningInfo } from '../../hooks/useOpening';
import { putRepertoireEntries } from '../../storage/idb';
import { buildAnnotatedPgn, downloadTextFile } from '../../utils/annotatedPgn';
import { copyToClipboard } from '../../utils/chessHelpers';
import { importPgnIntoRepertoire } from '../../utils/repertoire';
import { downloadShareCardPng } from '../../utils/shareCard';
import { StudioMenuIcon } from '../MenuIcons';

interface SandboxToolsCardProps {
  en: boolean;
  title: string;
  initialFen?: string;
  clampedPly: number;
  pgn: string;
  unifiedPgn?: string;
  opening: OpeningInfo | null;
  openingLabel?: string;
  currentFen: string;
  flipped: boolean;
  currentLastMove?: [Key, Key];
  whiteName: string;
  blackName: string;
  result?: string;
  analysis?: GameAnalysis | null;
  repertoireNotice: { added: number; side: 'w' | 'b' } | 'error' | null;
  onSetRepertoireNotice: (notice: { added: number; side: 'w' | 'b' } | 'error' | null) => void;
  onHistoryUpdated?: () => void;
  onCreateRoomFromFen: (fen: string) => void;
  onPlayBotFromFen: (fen: string) => void;
}

export function SandboxToolsCard({
  en,
  title,
  initialFen,
  clampedPly,
  pgn,
  unifiedPgn,
  opening,
  openingLabel,
  currentFen,
  flipped,
  currentLastMove,
  whiteName,
  blackName,
  result,
  analysis,
  repertoireNotice,
  onSetRepertoireNotice,
  onHistoryUpdated,
  onCreateRoomFromFen,
  onPlayBotFromFen,
}: SandboxToolsCardProps) {
  return (
    <div className="bg-yuzey border border-cizgi rounded-xl p-3 space-y-2">
      <div className="text-[11px] font-semibold text-metin-soluk">{title}</div>
      {!initialFen && clampedPly > 0 && pgn && (
        <div className="rounded-xl bg-zemin border border-cizgi p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-metin inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-ana shrink-0" />
              {en
                ? `Save opening line (${Math.min(clampedPly, 20)} plies)`
                : `Açılış hattını repertuvara ekle (${Math.min(clampedPly, 20)} yarım hamle)`}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            {(['w', 'b'] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={async () => {
                  try {
                    const entries = importPgnIntoRepertoire(
                      pgn,
                      side,
                      Math.min(clampedPly, 20),
                      opening ? `${opening.eco} ${opening.name}` : openingLabel
                    );
                    const added = await putRepertoireEntries(entries);
                    onSetRepertoireNotice({ added, side });
                    onHistoryUpdated?.();
                  } catch {
                    onSetRepertoireNotice('error');
                  }
                }}
                className="min-h-9 px-2 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/60 font-semibold text-metin transition-colors"
              >
                {side === 'w'
                  ? en
                    ? 'Save for White'
                    : 'Beyaz repertuvarına'
                  : en
                    ? 'Save for Black'
                    : 'Siyah repertuvarına'}
              </button>
            ))}
          </div>
          {repertoireNotice && (
            <p role="status" className="text-[11px] text-ana font-medium">
              {repertoireNotice === 'error'
                ? en
                  ? 'Could not save to repertoire.'
                  : 'Repertuvara kaydedilemedi.'
                : repertoireNotice.added > 0
                  ? en
                    ? `Added ${repertoireNotice.added} new card(s) to your ${repertoireNotice.side === 'w' ? 'White' : 'Black'} FSRS repertoire.`
                    : `${repertoireNotice.side === 'w' ? 'Beyaz' : 'Siyah'} FSRS repertuvarına ${repertoireNotice.added} yeni kart eklendi.`
                  : en
                    ? 'All moves in this line are already in your repertoire.'
                    : 'Bu hattaki hamleler repertuvarında zaten kayıtlı.'}
            </p>
          )}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onCreateRoomFromFen(currentFen)}
          className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-zemin border border-cizgi hover:border-safran/60 text-xs font-medium text-metin transition-colors"
        >
          <Swords className="w-3.5 h-3.5 text-ana shrink-0" />
          <span className="min-w-0 break-words leading-snug">
            {en ? 'Create room from position' : 'Bu Konumdan Oda Kur'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onPlayBotFromFen(currentFen)}
          className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-zemin border border-cizgi hover:border-ana/60 text-xs font-medium text-metin transition-colors"
        >
          <StudioMenuIcon name="bot" className="w-3.5 h-3.5 text-ana shrink-0" />
          <span className="min-w-0 break-words leading-snug">
            {en ? 'Play against a bot' : 'Bu Konumu Botla Oyna'}
          </span>
        </button>
        <button
          type="button"
          onClick={() =>
            void downloadShareCardPng({
              fen: currentFen,
              flip: flipped,
              lastMove: currentLastMove,
              opening: opening ? `${opening.eco} ${opening.name}` : undefined,
              whiteName,
              blackName,
              result,
            })
          }
          className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-[11px] font-medium text-metin transition-colors"
        >
          <ImageDown className="w-3.5 h-3.5 text-ana shrink-0" />
          <span className="min-w-0 break-words leading-snug">
            {en ? 'Position card (PNG)' : 'Konum Kartı (PNG)'}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            const params = new URLSearchParams({
              fen: currentFen,
              ...(flipped ? { flip: '1' } : {}),
            });
            void copyToClipboard(`${getWorkerApiUrl()}/api/share/board.svg?${params.toString()}`);
          }}
          className="flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-safran/60 text-[11px] font-medium text-metin transition-colors"
        >
          <Copy className="w-3.5 h-3.5 text-safran shrink-0" />
          <span className="min-w-0 break-words leading-snug">
            {en ? 'Copy SVG card link' : 'SVG Kart Linki Kopyala'}
          </span>
        </button>
        {(unifiedPgn || (analysis && analysis.moves.length > 0)) && (
          <button
            type="button"
            onClick={() => {
              const out =
                unifiedPgn ||
                buildAnnotatedPgn({
                  analysis: analysis!,
                  whiteName,
                  blackName,
                  result,
                  opening: opening ? { eco: opening.eco, name: opening.name } : undefined,
                  lang: en ? 'en' : 'tr',
                });
              const safeSlug = `${whiteName}-${blackName}`
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '') || 'analysis';
              downloadTextFile(`cloudchess-${safeSlug}.pgn`, out);
            }}
            className="col-span-2 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/60 text-[11px] font-medium text-metin transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-ana shrink-0" />
            <span className="min-w-0 break-words leading-snug">
              {en ? 'Annotated PGN (.pgn)' : 'Açıklamalı PGN (.pgn)'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
