import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { copyToClipboard } from '../utils/chessHelpers';
import { scrollChildIntoContainer, scrollContainerToBottom } from '../utils/scrollContainer';

interface MoveListProps {
  moves: string[];
  activePly: number;
  pgn: string;
  startTurn?: 'w' | 'b';
  allowPgnExport?: boolean;
  hideNavControls?: boolean;
  onSelectPly: (ply: number) => void;
}

function formatCompactClk(raw: string): string {
  const parts = raw.trim().split(':');
  if (parts.length === 3) {
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    const sec = parts[2].replace(/\.0+$/, '');
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${sec.padStart(2, '0')}`;
    return `${m}:${sec.padStart(2, '0')}`;
  }
  return raw.trim();
}

function extractPgnClocks(pgn: string): string[] {
  if (!pgn || !pgn.includes('[%clk')) return [];
  const body = pgn
    .replace(/^\[[^\]]*\]\s*$/gm, ' ')
    .replace(/\([^()]*\)/g, ' ');
  const clocks: string[] = [];
  const rx = /\[%clk\s+([0-9:.]+)\]/g;
  let m: RegExpExecArray | null;
  while ((m = rx.exec(body)) !== null) {
    clocks.push(formatCompactClk(m[1]));
  }
  return clocks;
}

export function MoveList({
  moves,
  activePly,
  pgn,
  startTurn = 'w',
  allowPgnExport = false,
  hideNavControls = false,
  onSelectPly,
}: MoveListProps) {
  const { t } = useI18n();
  const listRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const moveClocks = useMemo(() => extractPgnClocks(pgn), [pgn]);

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;
    if (activePly === 0) {
      container.scrollTop = 0;
    } else if (activePly === moves.length) {
      scrollContainerToBottom(container);
    } else {
      const target = container.querySelector<HTMLElement>(`[data-ply="${activePly}"]`);
      scrollChildIntoContainer(container, target);
    }
  }, [moves.length, activePly]);

  const pairs: Array<{
    num: number;
    w?: { san: string; ply: number; clk?: string };
    b?: { san: string; ply: number; clk?: string };
  }> = [];

  if (startTurn === 'b' && moves.length > 0) {
    pairs.push({
      num: 1,
      w: undefined,
      b: { san: moves[0], ply: 1, clk: moveClocks[0] },
    });
    for (let i = 1; i < moves.length; i += 2) {
      pairs.push({
        num: Math.floor((i + 1) / 2) + 1,
        w: { san: moves[i], ply: i + 1, clk: moveClocks[i] },
        b: moves[i + 1] ? { san: moves[i + 1], ply: i + 2, clk: moveClocks[i + 1] } : undefined,
      });
    }
  } else {
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({
        num: i / 2 + 1,
        w: { san: moves[i], ply: i + 1, clk: moveClocks[i] },
        b: moves[i + 1] ? { san: moves[i + 1], ply: i + 2, clk: moveClocks[i + 1] } : undefined,
      });
    }
  }

  const handleCopy = async () => {
    if (!pgn) return;
    if (await copyToClipboard(pgn)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  const downloadPgn = () => {
    if (!pgn) return;
    const blob = new Blob([pgn], { type: 'application/x-chess-pgn' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cloudchess-${Date.now()}.pgn`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-yuzey border border-cizgi rounded-xl overflow-hidden flex flex-col">
      {!hideNavControls && (
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5 border-b border-cizgi bg-zemin/40">
          <button
            type="button"
            disabled={activePly <= 0}
            onClick={() => onSelectPly(0)}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors touch-manipulation"
            aria-label={t('moves.first')}
            title={t('moves.first')}
          >
            <ChevronFirst className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={activePly <= 0}
            onClick={() => onSelectPly(Math.max(0, activePly - 1))}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors touch-manipulation"
            aria-label={t('moves.prev')}
            title={t('moves.prev')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={activePly >= moves.length}
            onClick={() => onSelectPly(Math.min(moves.length, activePly + 1))}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors touch-manipulation"
            aria-label={t('moves.next')}
            title={t('moves.next')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={activePly >= moves.length}
            onClick={() => onSelectPly(moves.length)}
            className="h-8 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-35 text-metin flex items-center justify-center transition-colors touch-manipulation"
            aria-label={t('moves.last')}
            title={t('moves.last')}
          >
            <ChevronLast className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div ref={listRef} className="h-48 overflow-y-auto divide-y divide-cizgi text-xs">
        {pairs.length === 0 ? (
          <p className="text-center text-metin-soluk py-8">{t('moves.empty')}</p>
        ) : (
          pairs.map((p) => (
            <div key={p.num} className="grid grid-cols-[36px_1fr_1fr] items-center">
              <span className="text-center text-metin-soluk font-mono py-1.5">{p.num}.</span>
              {[p.w, p.b].map((m, i) =>
                m ? (
                  <button
                    key={m.ply}
                    type="button"
                    data-ply={m.ply}
                    onClick={() => onSelectPly(m.ply)}
                    className={`px-2 py-1.5 flex items-center justify-between gap-1 text-left font-medium font-mono transition-colors touch-manipulation ${
                      activePly === m.ply
                        ? 'bg-safran/25 text-metin font-bold'
                        : 'hover:bg-yuzey-2/70 text-metin'
                    }`}
                  >
                    <span className="truncate">{m.san}</span>
                    {m.clk && (
                      <span className="text-[10px] font-normal text-metin-soluk tabular shrink-0">
                        {m.clk}
                      </span>
                    )}
                  </button>
                ) : (
                  <span key={i} className="px-2.5 py-1.5 text-metin-soluk font-mono select-none">
                    {i === 0 ? '...' : ''}
                  </span>
                )
              )}
            </div>
          ))
        )}
      </div>

      {allowPgnExport && Boolean(pgn) && (
        <div className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 border-t border-cizgi bg-zemin/40">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors touch-manipulation"
          >
            {copied ? <Check className="w-3 h-3 text-ana" /> : <Copy className="w-3 h-3" />}{' '}
            {t('moves.pgnCopy')}
          </button>
          <button
            type="button"
            onClick={downloadPgn}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin transition-colors touch-manipulation"
          >
            <Download className="w-3 h-3" /> {t('moves.download')}
          </button>
        </div>
      )}
    </div>
  );
}
