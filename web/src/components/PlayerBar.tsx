import { uiText, isEnglish } from '../i18n/language.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { UserPlus, WifiOff } from 'lucide-react';
import type { Color, PlayerTitle } from '../../../shared/protocol';
import { PieceIcon } from './PieceIcon';
import { TitleBadge } from './TitleBadge';

interface PlayerBarProps {
  side: Color;
  name: string;
  wrapName?: boolean;
  avatar?: string;
  handle?: string;
  isGuest?: boolean;
  title?: PlayerTitle;
  rating?: number;
  rd?: number;
  ratingDelta?: number;
  connected?: boolean;
  disconnectedAt?: number;
  serverNow?: number;
  baseMs: number;
  hideClock?: boolean;
  active: boolean;
  clockRunning: boolean;
  syncKey: number;
  fen: string;
  canAddFriend?: boolean;
  zen?: boolean;
  onAddFriend?: () => void;
  onClickPlayer?: () => void;
  onLowTime?: () => void;
}

const PIECE_VALUE: Record<Capturable, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const ORDER = ['q', 'r', 'b', 'n', 'p'] as const;
type Capturable = (typeof ORDER)[number];

/**
 * Lichess tarzı materyal farkı: yalnızca FEN'in tahta kısmını sayar (chess.js gerekmez).
 * Bir taş türünden fazlası olan taraf, fazlalığı "alınmış taş" olarak gösterir.
 */
function materialDiff(fen: string, side: Color): { captured: Capturable[]; advantage: number } {
  const counts = { w: { q: 0, r: 0, b: 0, n: 0, p: 0 }, b: { q: 0, r: 0, b: 0, n: 0, p: 0 } };
  const board = fen.split(' ')[0] || '';
  for (let i = 0; i < board.length; i++) {
    const ch = board[i];
    const lower = ch.toLowerCase() as Capturable;
    if (lower in PIECE_VALUE) {
      counts[ch === lower ? 'b' : 'w'][lower]++;
    }
  }
  const mine = counts[side];
  const theirs = counts[side === 'w' ? 'b' : 'w'];
  const captured: Capturable[] = [];
  let score = 0;
  for (const t of ORDER) {
    const d = mine[t] - theirs[t];
    score += d * PIECE_VALUE[t];
    for (let k = 0; k < d; k++) captured.push(t);
  }
  return { captured, advantage: score > 0 ? score : 0 };
}

function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped >= 86_400_000) {
    const totalHours = Math.floor(clamped / 3_600_000);
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    return (isEnglish() ? `${days}d ${hours}h` : `${days}g ${hours}s`);
  }
  if (clamped >= 3_600_000) {
    const totalMins = Math.floor(clamped / 60_000);
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    return (isEnglish() ? `${hours}h ${mins}m` : `${hours}s ${mins}d`);
  }
  const totalSec = Math.floor(clamped / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (clamped < 20_000) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${min}:${sec.toString().padStart(2, '0')}.${tenths}`;
  }
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function PlayerBar({
  side,
  name,
  wrapName = false,
  avatar,
  handle,
  isGuest = false,
  title,
  rating,
  rd,
  ratingDelta,
  connected = true,
  disconnectedAt,
  serverNow,
  baseMs,
  hideClock = false,
  active,
  clockRunning,
  syncKey,
  fen,
  canAddFriend = false,
  zen = false,
  onAddFriend,
  onClickPlayer,
  onLowTime,
}: PlayerBarProps) {
  const [displayMs, setDisplayMs] = useState(baseMs);
  const [graceSec, setGraceSec] = useState<number | null>(null);
  const lowTimeFiredRef = useRef(false);
  const onLowTimeRef = useRef(onLowTime);
  onLowTimeRef.current = onLowTime;

  useEffect(() => {
    setDisplayMs(baseMs);
    if (baseMs > 10_000) lowTimeFiredRef.current = false;
    if (!active || !clockRunning || hideClock) return;

    const startPerf = performance.now();
    let id: number;
    // Wake at the next displayed boundary and always recompute from the sync time.
    function schedule(ms: number) {
      if (ms <= 0) return;
      const unit = ms >= 86_400_000 ? 3_600_000 : ms >= 3_600_000 ? 60_000 : ms >= 20_000 ? 1000 : 100;
      id = window.setTimeout(tick, Math.floor(ms % unit) + 1);
    }
    function tick() {
      const rem = Math.max(0, baseMs - (performance.now() - startPerf));
      setDisplayMs(rem);
      if (rem <= 10_000 && rem > 0 && !lowTimeFiredRef.current) {
        lowTimeFiredRef.current = true;
        onLowTimeRef.current?.();
      }
      schedule(rem);
    }
    schedule(baseMs);
    return () => clearTimeout(id);
  }, [baseMs, active, clockRunning, syncKey, hideClock]);

  useEffect(() => {
    if (connected || !disconnectedAt) {
      setGraceSec(null);
      return;
    }
    const baseElapsed = Math.max(0, (serverNow ?? Date.now()) - disconnectedAt);
    const startPerf = performance.now();
    const update = () => {
      const elapsed = baseElapsed + (performance.now() - startPerf);
      const rem = Math.max(0, Math.ceil((30_000 - elapsed) / 1000));
      setGraceSec(rem);
    };
    update();
    const id = window.setInterval(update, 250);
    return () => clearInterval(id);
  }, [connected, disconnectedAt, serverNow, syncKey]);

  const { captured, advantage } = useMemo(() => materialDiff(fen, side), [fen, side]);

  const lowTime = displayMs < 20_000;
  const capturedColor: Color = side === 'w' ? 'b' : 'w';

  const showCaptured = captured.length > 0 || advantage > 0;

  return (
    <div
      data-turn={active || undefined}
      className={`player-strip w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl border transition-colors ${
        active && (clockRunning || hideClock)
          ? 'bg-yuzey border-ana/60'
          : 'bg-yuzey border-cizgi'
      }`}
    >
      {avatar && !zen && <img src={avatar} alt="" width={28} height={28} className="size-7 rounded-lg object-contain shrink-0" />}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              connected ? 'bg-ana' : 'bg-tehlike animate-pulse'
            }`}
          />
          <span
            className={`inline-block w-3 h-3 rounded-sm border shrink-0 ${
              side === 'w'
                ? 'bg-zemin border-metin-soluk'
                : 'bg-metin border-metin-soluk'
            }`}
            title={side === 'w' ? uiText("Beyaz", "White") : uiText("Siyah", "Black")}
          />
          {!zen && <TitleBadge title={title} size="xs" />}
          {!zen && onClickPlayer ? (
            <button
              type="button"
              onClick={onClickPlayer}
              title={handle || name}
              className={`font-semibold text-metin hover:text-ana hover:underline text-left transition-colors ${wrapName ? 'text-xs sm:text-sm min-w-0 break-words' : 'text-sm truncate'}`}
            >
              {handle || name}
            </button>
          ) : (
            <span
              title={zen ? uiText('Zen Modu', 'Zen mode') : handle || name}
              className={`font-semibold text-metin ${wrapName ? 'text-xs sm:text-sm min-w-0 break-words' : 'text-sm truncate'}`}
            >
              {zen ? uiText('Rakip', 'Opponent') : handle || name}
            </span>
          )}
          {!zen && isGuest && !handle && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-yuzey-2 border border-cizgi text-metin-soluk shrink-0">
              {uiText("Misafir", "Guest")}
            </span>
          )}
          {!zen && rating !== undefined && (
            <span className="font-mono text-[11px] text-metin-soluk shrink-0 tabular">
              ({rating}
              {rd && rd > 110 ? '?' : ''})
            </span>
          )}
          {!zen && ratingDelta !== undefined && (
            <span
              className={`font-mono text-[11px] font-bold shrink-0 tabular ${
                ratingDelta > 0
                  ? 'text-ana'
                  : ratingDelta < 0
                    ? 'text-tehlike'
                    : 'text-metin-soluk'
              }`}
            >
              {ratingDelta > 0 ? `+${ratingDelta}` : ratingDelta}
            </span>
          )}
          {!zen && canAddFriend && onAddFriend && (
            <button
              onClick={onAddFriend}
              title={uiText("Arkadaş Ekle", "Add friend")}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-yuzey-2 hover:bg-safran/20 text-[10px] text-metin-soluk hover:text-ana transition-colors shrink-0"
            >
              <UserPlus className="w-3 h-3" /> {uiText("Ekle", "Add")}
            </button>
          )}
          {!connected && graceSec !== null && (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-tehlike shrink-0">
              <WifiOff className="w-3 h-3" /> {graceSec}s
            </span>
          )}
        </div>

        {showCaptured && (
          <div className="flex items-center gap-1 min-h-[16px]">
            <div className="flex flex-wrap items-center -space-x-1">
              {captured.map((piece, idx) => (
                <PieceIcon
                  key={`${piece}-${idx}`}
                  type={piece}
                  color={capturedColor}
                  className="w-4 h-4"
                />
              ))}
            </div>
            {advantage > 0 && (
              <span className="text-[11px] font-mono font-bold text-ana ml-1 tabular">
                +{advantage}
              </span>
            )}
          </div>
        )}
      </div>

      {hideClock && active && <span className="turn-label shrink-0 font-semibold text-xs text-ana">
        {side === 'w' ? uiText('Beyaz oynar','White to move') : uiText('Siyah oynar','Black to move')}
      </span>}
      {!hideClock && (
        <div
          role="timer"
          aria-label={active ? uiText('Hamle sırası', 'To move') + ' · ' + formatClock(displayMs) : undefined}
          className={`saat text-base sm:text-lg font-bold px-2.5 py-1 rounded-lg tabular shrink-0 ${
            active && clockRunning
              ? lowTime
                ? `bg-tehlike text-tehlike-ustu shadow-md ${displayMs < 10_000 ? 'saat-nabiz' : ''}`
                : 'bg-metin text-zemin'
              : 'bg-yuzey-2 text-metin-soluk'
          }`}
        >
          {formatClock(displayMs)}
        </div>
      )}
    </div>
  );
}
