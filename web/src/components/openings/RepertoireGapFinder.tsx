import { useEffect, useRef, useState } from 'react';
import { Compass, Loader2, Play, Search, X } from 'lucide-react';
import type { RepertoireEntry } from '../../storage/idb';
import { notation } from '../../utils/openingStudy';
import type { BookFilters } from '../../utils/practicalBook';
import { queryPracticalSample } from '../../utils/practicalBookClient';
import { findRepertoireGaps, type RepertoireGap } from '../../utils/repertoireGaps';

import { RatingFilters } from '../PracticalTree';

interface RepertoireGapFinderProps {
  entries: RepertoireEntry[];
  side: 'w' | 'b';
  filters: BookFilters;
  onChangeFilters?: (filters: BookFilters) => void;
  en: boolean;
  onJumpToLine: (line: string, side: 'w' | 'b') => void;
  onAddAndDrill?: (gap: RepertoireGap, side: 'w' | 'b') => Promise<void> | void;
}

export function RepertoireGapFinder({
  entries,
  side,
  filters,
  onChangeFilters,
  en,
  onJumpToLine,
  onAddAndDrill,
}: RepertoireGapFinderProps) {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(false);
  const [gaps, setGaps] = useState<RepertoireGap[] | null>(null);
  const [meta, setMeta] = useState<{ scanned: number; truncated: boolean } | null>(null);
  const [drillingNorm, setDrillingNorm] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setGaps(null);
    setMeta(null);
    setError(false);
  }, [side, filters.rating, filters.speed]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const handleScan = async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setScanning(true);
    setError(false);
    try {
      const res = await findRepertoireGaps({
        entries,
        side,
        signal: controller.signal,
        queryMoves: async (fen) => {
          const sample = await queryPracticalSample(fen, filters, controller.signal);
          return sample.moves;
        },
      });
      if (!controller.signal.aborted) {
        setGaps(res.gaps);
        setMeta({ scanned: res.scannedPositions, truncated: res.truncated });
      }
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (abortRef.current === controller) setScanning(false);
    }
  };

  return (
    <div className="pt-2 border-t border-cizgi space-y-2 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-metin inline-flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-safran" />
          {en ? 'Repertoire gap finder' : 'Repertuvar boşluk tarayıcısı'}
        </span>
        {scanning ? (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-yuzey-2 border border-cizgi text-[11px] font-semibold text-metin"
          >
            <X className="w-3 h-3" />
            {en ? 'Cancel' : 'İptal'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleScan()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-safran/20 border border-safran/50 hover:bg-safran/30 text-[11px] font-semibold text-safran"
          >
            <Search className="w-3 h-3" />
            {en ? 'Find gaps' : 'Eksik Yanıtları Tara'}
          </button>
        )}
      </div>
      {onChangeFilters && (
        <RatingFilters value={filters} change={onChangeFilters} live={false} />
      )}

      {scanning && (
        <p role="status" className="text-[11px] text-metin-soluk inline-flex items-center gap-1.5">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-ana" />
          {en ? 'Scanning practical database…' : 'Pratik maç veritabanı taranıyor…'}
        </p>
      )}

      {error && (
        <p role="alert" className="text-[11px] text-tehlike">
          {en ? 'Could not load opening sample.' : 'Açılış örneklemi yüklenemedi.'}
        </p>
      )}

      {gaps && !scanning && (
        gaps.length === 0 ? (
          <p role="status" className="text-[11px] text-ana">
            {en
              ? `No major gaps found (${meta?.scanned ?? 0} positions scanned).`
              : `Önemli bir eksik yanıt bulunamadı (${meta?.scanned ?? 0} konum tarandı).`}
          </p>
        ) : (
          <div className="space-y-1.5">
            <p className="text-[10px] text-metin-soluk">
              {en
                ? `Top ${gaps.length} unanswered replies (${meta?.scanned ?? 0} positions scanned${meta?.truncated ? ', limit reached' : ''}).`
                : `En sık karşılaşılabilecek ${gaps.length} cevapsız konum (${meta?.scanned ?? 0} konum tarandı${meta?.truncated ? ', sınır' : ''}).`}
            </p>
            <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
              {gaps.map((gap) => (
                <div
                  key={gap.normFen}
                  className="p-2 rounded-lg bg-zemin border border-cizgi space-y-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onJumpToLine(gap.lineSans.join(' '), side)}
                    className="w-full text-left space-y-0.5 hover:text-ana transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-bold text-safran">
                        {gap.opponentMoveSan}
                      </span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk shrink-0">
                        {en ? `1 in ${gap.oneInGames} games` : `Her ${gap.oneInGames} maçta 1`}
                      </span>
                    </div>
                    <div className="font-mono text-[10px] text-metin-soluk truncate">
                      {notation(gap.lineSans)}
                    </div>
                  </button>
                  {onAddAndDrill && (
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={drillingNorm === gap.normFen}
                        onClick={async () => {
                          setDrillingNorm(gap.normFen);
                          try {
                            await onAddAndDrill(gap, side);
                          } finally {
                            setDrillingNorm(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-ana/15 border border-ana/40 hover:bg-ana/25 text-ana text-[10px] font-semibold disabled:opacity-40"
                      >
                        {drillingNorm === gap.normFen ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        {en ? 'Add top reply & drill' : 'En iyi yanıtı ekle & çalış'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )
      )}
    </div>
  );
}
