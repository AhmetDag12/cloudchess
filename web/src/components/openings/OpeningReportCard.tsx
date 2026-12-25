import { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import type { StoredGameRecord } from '../../storage/idb';
import { computeOpeningReport, type OpeningReportRow } from '../../utils/openingReport';
import { percent } from '../../i18n/language.ts';

interface OpeningReportCardProps {
  games: StoredGameRecord[];
  side: 'w' | 'b' | 'both';
  en: boolean;
  openingDict?: Record<string, { eco?: string; name: string }>;
  onSelectLine: (line: string) => void;
}

function RowItem({
  row,
  tone,
  en,
  onSelectLine,
}: {
  row: OpeningReportRow;
  tone: 'good' | 'warn';
  en: boolean;
  onSelectLine: (line: string) => void;
}) {
  const canOpen = Boolean(row.sampleLine);
  const content = (
    <div className="flex items-center justify-between gap-2 text-[11px]">
      <div className="min-w-0 flex-1 text-left">
        <div className="font-semibold text-metin truncate">
          {row.eco && <span className="font-mono text-ana mr-1">{row.eco}</span>}
          {row.name}
        </div>
        <div className="font-mono text-[10px] text-metin-soluk">
          {row.wins}{en ? 'W' : 'G'} · {row.draws}{en ? 'D' : 'B'} · {row.losses}{en ? 'L' : 'M'}
          {row.avgOpeningAcc !== undefined ? ` · ${en ? 'Acc' : 'Doğr.'} ${percent(row.avgOpeningAcc)}` : ''}
        </div>
      </div>
      <span
        className={`font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
          tone === 'good'
            ? 'bg-ana/15 text-ana'
            : 'bg-tehlike/15 text-tehlike'
        }`}
      >
        {percent(row.scorePct)}
      </span>
    </div>
  );

  if (!canOpen) {
    return <div className="p-2 rounded-lg bg-yuzey border border-cizgi">{content}</div>;
  }
  return (
    <button
      type="button"
      onClick={() => onSelectLine(row.sampleLine)}
      className="w-full p-2 rounded-lg bg-yuzey border border-cizgi hover:border-ana/60 transition-colors"
    >
      {content}
    </button>
  );
}

export function OpeningReportCard({ games, side, en, openingDict, onSelectLine }: OpeningReportCardProps) {
  const report = useMemo(() => computeOpeningReport(games, side, openingDict), [games, side, openingDict]);
  if (report.totalGames === 0 || report.rows.length === 0) return null;

  return (
    <details className="rounded-xl bg-zemin border border-cizgi p-2.5 text-xs">
      <summary className="cursor-pointer font-semibold text-metin flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5">
          <BarChart3 className="w-3.5 h-3.5 text-ana" />
          {en ? 'My Opening Report' : 'Açılış Karnem'}
        </span>
        <span className="font-mono text-[10px] text-metin-soluk">
          {report.totalGames} {en ? 'games' : 'maç'} · {report.rows.length} {en ? 'lines' : 'açılış'}
        </span>
      </summary>

      <div className="mt-2.5 space-y-2.5">
        {report.strongest.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-ana uppercase tracking-wide">
              {en ? 'Strongest openings' : 'En güçlü açılışların'}
            </div>
            {report.strongest.map((row) => (
              <RowItem key={`s-${row.key}`} row={row} tone="good" en={en} onSelectLine={onSelectLine} />
            ))}
          </div>
        )}
        {report.struggling.length > 0 && (
          <div className="space-y-1">
            <div className="text-[10px] font-semibold text-tehlike uppercase tracking-wide">
              {en ? 'Needs work' : 'En kırılgan açılışların'}
            </div>
            {report.struggling.map((row) => (
              <RowItem key={`w-${row.key}`} row={row} tone="warn" en={en} onSelectLine={onSelectLine} />
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
