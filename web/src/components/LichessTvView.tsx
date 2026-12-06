import { useEffect, useRef, useState } from 'react';
import type { Key } from '@lichess-org/chessground/types';
import {
  ArrowLeft,
  ArrowUpDown,
  Compass,
  ExternalLink,
  Radio,
  Settings,
  Tv,
} from 'lucide-react';
import { soundEngine } from '../audio/sounds';
import { Board } from './Board';
import { BoardStage } from './BoardStage';
import { PlayerBar } from './PlayerBar';

interface LichessTvViewProps {
  onBack: () => void;
  onOpenSettings: () => void;
  onAnalyzePosition: (fen: string) => void;
}

interface TvPlayer {
  color: 'white' | 'black';
  rating?: number;
  seconds?: number;
  user?: {
    id: string;
    name: string;
    title?: string;
  };
}

interface TvGameState {
  id: string;
  orientation: 'white' | 'black';
  fen: string;
  lastMove?: [Key, Key];
  white?: TvPlayer;
  black?: TvPlayer;
  wcMs: number;
  bcMs: number;
  syncKey: number;
}

const CHANNELS: Array<{ id: string; label: string }> = [
  { id: 'best', label: 'En İyi Maç' },
  { id: 'bullet', label: 'Bullet' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'rapid', label: 'Rapid' },
  { id: 'classical', label: 'Klasik' },
  { id: 'ultraBullet', label: 'UltraBullet' },
  { id: 'chess960', label: 'Chess960' },
];

function countPieces(fen: string): number {
  return (fen.split(' ')[0] || '').replace(/[^pnbrqkPNBRQK]/g, '').length;
}

function formatPlayerName(p?: TvPlayer, fallback = 'Usta'): string {
  if (!p?.user?.name) return fallback;
  const title = p.user.title ? `${p.user.title} ` : '';
  const rating = p.rating ? ` (${p.rating})` : '';
  return `${title}${p.user.name}${rating}`;
}

export function LichessTvView({
  onBack,
  onOpenSettings,
  onAnalyzePosition,
}: LichessTvViewProps) {
  const [channel, setChannel] = useState('best');
  const [game, setGame] = useState<TvGameState | null>(null);
  const [status, setStatus] = useState<'connecting' | 'live' | 'error'>('connecting');
  const [flipped, setFlipped] = useState(false);

  const prevPiecesRef = useRef<number>(32);

  useEffect(() => {
    const controller = new AbortController();
    let retryTimer: number | undefined;
    let retries = 0;

    const connectStream = async () => {
      if (controller.signal.aborted) return;
      setStatus('connecting');

      const url =
        channel === 'best'
          ? 'https://lichess.org/api/tv/feed'
          : `https://lichess.org/api/tv/${channel}/feed`;

      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok || !res.body) throw new Error('Stream açılamadı');
        retries = 0;

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed) continue;
            try {
              const msg = JSON.parse(trimmed) as {
                t?: string;
                d?: {
                  id?: string;
                  orientation?: 'white' | 'black';
                  players?: TvPlayer[];
                  fen?: string;
                  lm?: string;
                  wc?: number;
                  bc?: number;
                };
              };

              if (msg.t === 'featured' && msg.d?.fen) {
                const white = msg.d.players?.find((p) => p.color === 'white');
                const black = msg.d.players?.find((p) => p.color === 'black');
                prevPiecesRef.current = countPieces(msg.d.fen);
                setGame({
                  id: msg.d.id || '',
                  orientation: msg.d.orientation || 'white',
                  fen: msg.d.fen,
                  lastMove: undefined,
                  white,
                  black,
                  wcMs: (white?.seconds ?? 0) * 1000,
                  bcMs: (black?.seconds ?? 0) * 1000,
                  syncKey: Date.now(),
                });
                setStatus('live');
              } else if (msg.t === 'fen' && msg.d?.fen) {
                const nextFen = msg.d.fen;
                const nextPieces = countPieces(nextFen);
                const lm =
                  msg.d.lm && msg.d.lm.length >= 4
                    ? ([msg.d.lm.slice(0, 2) as Key, msg.d.lm.slice(2, 4) as Key] as [Key, Key])
                    : undefined;

                if (nextPieces < prevPiecesRef.current) soundEngine.play('capture');
                else soundEngine.play('move');
                prevPiecesRef.current = nextPieces;

                setGame((prev) =>
                  prev
                    ? {
                        ...prev,
                        fen: nextFen,
                        lastMove: lm,
                        wcMs: msg.d?.wc !== undefined ? msg.d.wc * 1000 : prev.wcMs,
                        bcMs: msg.d?.bc !== undefined ? msg.d.bc * 1000 : prev.bcMs,
                        syncKey: prev.syncKey + 1,
                      }
                    : prev
                );
              }
            } catch {
              // bozuk satırı geç
            }
          }
        }

        // Yayın normal kapandığında (maç değişimi vb.) yeni maça bağlan
        if (!controller.signal.aborted) {
          retryTimer = window.setTimeout(connectStream, 1500);
        }
      } catch {
        if (!controller.signal.aborted) {
          setStatus('error');
          const delay = Math.min(2000 * 2 ** retries++, 15_000);
          retryTimer = window.setTimeout(connectStream, delay);
        }
      }
    };

    connectStream();
    return () => {
      clearTimeout(retryTimer);
      controller.abort();
    };
  }, [channel]);

  const baseOri = game?.orientation ?? 'white';
  const orientation = flipped ? (baseOri === 'white' ? 'black' : 'white') : baseOri;
  const topColor = orientation === 'white' ? 'b' : 'w';
  const bottomColor = orientation === 'white' ? 'w' : 'b';
  const turn: 'w' | 'b' = game?.fen.split(' ')[1] === 'b' ? 'b' : 'w';

  const displayFen =
    game?.fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  return (
    <div className="min-h-full bg-zemin text-metin flex flex-col">
      <header className="flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey">
        <div className="flex items-center gap-2">
          <button
            onClick={onBack}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            aria-label="Lobiye dön"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Tv className="w-4 h-4 text-ana" />
          <span className="text-sm font-bold">Lichess Canlı TV</span>
          {status === 'live' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tehlike/15 border border-tehlike/40 text-tehlike text-[10px] font-semibold">
              <Radio className="w-3 h-3 animate-pulse" /> CANLI
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setFlipped((f) => !f)}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title="Tahtayı Çevir"
          >
            <ArrowUpDown className="w-4 h-4 text-metin-soluk" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title="Ayarlar"
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start">
        {/* Sol kolon: Canlı Tahta */}
        <BoardStage
          compact
          topBar={
            <PlayerBar
              side={topColor}
              name={formatPlayerName(topColor === 'w' ? game?.white : game?.black)}
              connected={status === 'live'}
              baseMs={topColor === 'w' ? (game?.wcMs ?? 0) : (game?.bcMs ?? 0)}
              active={status === 'live' && turn === topColor}
              clockRunning={status === 'live'}
              syncKey={game?.syncKey ?? 0}
              fen={displayFen}
            />
          }
          board={
            <Board
              fill
              fen={displayFen}
              orientation={orientation}
              lastMove={game?.lastMove}
              viewOnly={true}
            />
          }
          bottomBar={
            <PlayerBar
              side={bottomColor}
              name={formatPlayerName(bottomColor === 'w' ? game?.white : game?.black)}
              connected={status === 'live'}
              baseMs={bottomColor === 'w' ? (game?.wcMs ?? 0) : (game?.bcMs ?? 0)}
              active={status === 'live' && turn === bottomColor}
              clockRunning={status === 'live'}
              syncKey={game?.syncKey ?? 0}
              fen={displayFen}
            />
          }
        />

        {/* Sağ kolon: Kanallar ve aksiyonlar */}
        <div className="space-y-3">
          <div className="bg-yuzey border border-cizgi rounded-xl p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-metin">Yayın Kanalları</h2>
              <p className="text-[11px] text-metin-soluk mt-0.5">
                Lichess&apos;te o an oynanan en yüksek puanlı ustaların maçlarını canlı izle.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs">
              {CHANNELS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setChannel(c.id)}
                  className={`py-2 px-2.5 rounded-xl border font-medium transition-colors ${
                    channel === c.id
                      ? 'bg-safran border-safran text-safran-ustu font-semibold'
                      : 'bg-zemin border-cizgi text-metin-soluk hover:border-ana/50'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {status === 'connecting' && (
            <div className="p-3 rounded-xl bg-yuzey border border-cizgi text-xs text-metin-soluk text-center">
              Lichess canlı yayına bağlanılıyor...
            </div>
          )}

          {status === 'error' && (
            <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike text-center">
              Canlı yayın akışına ulaşılamadı. İnternet bağlantını kontrol et veya başka bir kanal
              seç.
            </div>
          )}

          {game && (
            <div className="bg-yuzey border border-cizgi rounded-xl p-4 space-y-2.5">
              <div className="text-xs text-metin-soluk">
                Bu pozisyonu kendi analiz tahtana aktarıp Stockfish ile inceleyebilirsin.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={() => onAnalyzePosition(game.fen)}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-semibold"
                >
                  <Compass className="w-4 h-4" /> Stockfish&apos;te Analiz Et
                </button>
                {game.id && (
                  <a
                    href={`https://lichess.org/${game.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs font-medium"
                  >
                    Lichess&apos;te Aç <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
