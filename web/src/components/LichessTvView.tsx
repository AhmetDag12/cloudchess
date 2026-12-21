import { CategoryIntro } from './CategoryIntro';
import { uiText } from '../i18n/language.ts';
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
import { LichessApiError, readNdjson } from '../lichess/boardApi';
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
  { id: 'best', get label() { return uiText("En İyi Maç", "Top game"); } },
  { id: 'bullet', label: 'Bullet' },
  { id: 'blitz', label: 'Blitz' },
  { id: 'rapid', label: 'Rapid' },
  { id: 'classical', get label() { return uiText("Klasik", "Classical"); } },
  { id: 'ultraBullet', label: 'UltraBullet' },
  { id: 'chess960', label: 'Chess960' },
];

function countPieces(fen: string): number {
  return (fen.split(' ')[0] || '').replace(/[^pnbrqkPNBRQK]/g, '').length;
}

function formatPlayerName(p?: TvPlayer, fallback = uiText("Usta", "Masters")): string {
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
    setGame(null);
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
        const res = await fetch(url, { signal: controller.signal, credentials: 'omit' });
        if (!res.ok || !res.body) throw new LichessApiError(uiText("Stream açılamadı", "Could not open stream"), res.status, res.headers.get('Retry-After'));
        await readNdjson<{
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

        }>(res.body, msg => {
          retries = 0;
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
        }, controller.signal);

        // Yayın normal kapandığında (maç değişimi vb.) yeni maça bağlan
        if (!controller.signal.aborted) {
          retryTimer = window.setTimeout(connectStream, 1500);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setStatus('error');
          const delay = Math.max(error instanceof LichessApiError ? error.retryAfterMs : 0, Math.min(2000 * 2 ** retries++, 15_000));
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
            aria-label={uiText("Lobiye dön", "Back to lobby")}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <Tv className="w-4 h-4 text-ana" />
          <span className="text-sm font-bold">{uiText("Lichess Canlı TV", "Lichess TV")}</span>
          {status === 'live' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tehlike/15 border border-tehlike/40 text-tehlike text-[10px] font-semibold">
              <Radio className="w-3 h-3 animate-pulse" /> {uiText("CANLI", "LIVE")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setFlipped((f) => !f)}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText("Tahtayı Çevir", "Flip board")}
          >
            <ArrowUpDown className="w-4 h-4 text-metin-soluk" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText("Ayarlar", "Settings")}
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
        </div>
      </header>

      <main className={`tv-layout ${game ? '' : 'waiting'} flex-1 w-full max-w-5xl mx-auto p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-4 items-start`}>
        {/* Sol kolon: Canlı Tahta */}
        {game ? <BoardStage
          compact
          topBar={
            <PlayerBar
              wrapName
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
              wrapName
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
        /> : (
          <div className="broadcast-wait" role="status">
            <CategoryIntro scene="knight" label={CHANNELS.find(c => c.id === channel)!.label}
              heading={status === 'error' ? uiText('Yayın kesildi', 'Stream unavailable') : uiText('Yayına bağlanılıyor…', 'Connecting to stream…')}>
              {status === 'error' && <p>{uiText('Bağlantı yeniden deneniyor. Başka bir kanal da seçebilirsin.', 'Reconnecting automatically. You can also try another channel.')}</p>}
            </CategoryIntro>
          </div>
        )}

        {/* Sağ kolon: Kanallar ve aksiyonlar */}
        <div className="space-y-3">
          <div className="bg-yuzey border border-cizgi rounded-xl p-4 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-metin">{uiText("Yayın Kanalları", "Channels")}</h2>
              <p className="text-[11px] text-metin-soluk mt-0.5">
                {uiText("Lichess'te o an oynanan en yüksek puanlı ustaların maçlarını canlı izle.", "Watch top-rated players live on Lichess.")}
              </p>
            </div>

            <div className="channel-grid" role="group" aria-label={uiText("Yayın Kanalları", "Channels")}>
              {CHANNELS.map((c) => (
                <button
                  key={c.id}
                  aria-pressed={channel === c.id}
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

          {game && status === 'connecting' && (
            <div className="p-3 rounded-xl bg-yuzey border border-cizgi text-xs text-metin-soluk text-center">
              {uiText("Lichess canlı yayına bağlanılıyor...", "Connecting to Lichess TV…")}
            </div>
          )}

          {game && status === 'error' && (
            <div className="p-3 rounded-xl bg-tehlike/15 border border-tehlike/40 text-xs text-tehlike text-center">
              {uiText("Canlı yayın akışına ulaşılamadı. İnternet bağlantını kontrol et veya başka bir kanal seç.", "Could not load the stream. Check your connection or choose another channel.")}
            </div>
          )}

          {game && (
            <div className="bg-yuzey border border-cizgi rounded-xl p-4 space-y-2.5">
              <div className="text-xs text-metin-soluk">
                {uiText("Bu pozisyonu kendi analiz tahtana aktarıp Stockfish ile inceleyebilirsin.", "Open this position on your analysis board to explore it with Stockfish.")}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={() => onAnalyzePosition(game.fen)}
                  className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu text-xs font-semibold"
                >
                  <Compass className="w-4 h-4" /> {uiText("Stockfish'te Analiz Et", "Analyze with Stockfish")}
                </button>
                {game.id && (
                  <a
                    href={`https://lichess.org/${game.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin text-xs font-medium"
                  >
                    {uiText("Lichess'te Aç", "Open on Lichess")} <ExternalLink className="w-3.5 h-3.5" />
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
