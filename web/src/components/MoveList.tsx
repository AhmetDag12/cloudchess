import { useEffect, useRef, useState } from 'react';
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

interface MoveListProps {
  moves: string[];
  activePly: number;
  pgn: string;
  startTurn?: 'w' | 'b';
  onSelectPly: (ply: number) => void;
}

export function MoveList({
  moves,
  activePly,
  pgn,
  startTurn = 'w',
  onSelectPly,
}: MoveListProps) {
  const { t } = useI18n();
  const bottomRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (activePly === moves.length) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [moves.length, activePly]);

  const pairs: Array<{
    num: number;
    w?: { san: string; ply: number };
    b?: { san: string; ply: number };
  }> = [];

  if (startTurn === 'b' && moves.length > 0) {
    pairs.push({
      num: 1,
      w: undefined,
      b: { san: moves[0], ply: 1 },
    });
    for (let i = 1; i < moves.length; i += 2) {
      pairs.push({
        num: Math.floor((i + 1) / 2) + 1,
        w: { san: moves[i], ply: i + 1 },
        b: moves[i + 1] ? { san: moves[i + 1], ply: i + 2 } : undefined,
      });
    }
  } else {
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({
        num: i / 2 + 1,
        w: { san: moves[i], ply: i + 1 },
        b: moves[i + 1] ? { san: moves[i + 1], ply: i + 2 } : undefined,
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
      <div className="flex items-center justify-between px-2.5 py-2 border-b border-cizgi">
        <div className="flex items-center gap-1">
          <button
            onClick={() => onSelectPly(0)}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('moves.first')}
          >
            <ChevronFirst className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSelectPly(Math.max(0, activePly - 1))}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('moves.prev')}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSelectPly(Math.min(moves.length, activePly + 1))}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('moves.next')}
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onSelectPly(moves.length)}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label={t('moves.last')}
          >
            <ChevronLast className="w-3.5 h-3.5" />
          </button>
        </div>

        {pgn && (
          <div className="flex items-center gap-1">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            >
              {copied ? (
                <Check className="w-3 h-3 text-ana" />
              ) : (
                <Copy className="w-3 h-3" />
              )}{' '}
              PGN
            </button>
            <button
              onClick={downloadPgn}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            >
              <Download className="w-3 h-3" /> {t('moves.download')}
            </button>
          </div>
        )}
      </div>

      <div className="h-48 overflow-y-auto divide-y divide-cizgi text-xs">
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
                    onClick={() => onSelectPly(m.ply)}
                    className={`px-2.5 py-1.5 text-left font-medium font-mono transition-colors ${
                      activePly === m.ply
                        ? 'bg-safran/25 text-metin font-bold'
                        : 'hover:bg-yuzey-2/70 text-metin'
                    }`}
                  >
                    {m.san}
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
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
