import { useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import type { DelayType } from '../../../shared/protocol';

interface ClockProps {
  baseMs: number;
  delayRemainingMs?: number;
  delayType?: DelayType;
  active: boolean;
  clockRunning: boolean;
  name: string;
  connected?: boolean;
  syncKey: number;
  onLowTime?: () => void;
}

function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  if (clamped < 20_000) {
    const tenths = Math.floor((clamped % 1000) / 100);
    return `${min}:${sec.toString().padStart(2, '0')}.${tenths}`;
  }
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

export function Clock({
  baseMs,
  delayRemainingMs = 0,
  delayType = 'fischer',
  active,
  clockRunning,
  name,
  connected = true,
  syncKey,
  onLowTime,
}: ClockProps) {
  const [displayMs, setDisplayMs] = useState(baseMs);
  const [displayDelay, setDisplayDelay] = useState(delayRemainingMs);
  const lowTimeFiredRef = useRef(false);
  const onLowTimeRef = useRef(onLowTime);
  onLowTimeRef.current = onLowTime;

  useEffect(() => {
    setDisplayMs(baseMs);
    setDisplayDelay(active ? delayRemainingMs : 0);
    if (baseMs > 10_000) lowTimeFiredRef.current = false;

    if (!active || !clockRunning) return;

    const startPerf = performance.now();

    const id = window.setInterval(() => {
      const elapsed = performance.now() - startPerf;
      if (delayType === 'simple' && delayRemainingMs > 0) {
        const remDelay = Math.max(0, delayRemainingMs - elapsed);
        const billable = Math.max(0, elapsed - delayRemainingMs);
        const remClock = Math.max(0, baseMs - billable);
        setDisplayDelay(remDelay);
        setDisplayMs(remClock);
        if (remClock <= 10_000 && remClock > 0 && !lowTimeFiredRef.current) {
          lowTimeFiredRef.current = true;
          onLowTimeRef.current?.();
        }
      } else {
        const remClock = Math.max(0, baseMs - elapsed);
        setDisplayMs(remClock);
        if (remClock <= 10_000 && remClock > 0 && !lowTimeFiredRef.current) {
          lowTimeFiredRef.current = true;
          onLowTimeRef.current?.();
        }
      }
    }, 100);

    return () => clearInterval(id);
  }, [baseMs, delayRemainingMs, delayType, active, clockRunning, syncKey]);

  const lowTime = displayMs < 20_000;

  return (
    <div className="flex items-center justify-between w-full max-w-[520px] px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
            connected ? 'bg-emerald-500' : 'bg-rose-500 animate-pulse'
          }`}
        />
        <span className="text-sm font-medium text-zinc-100 truncate">{name}</span>
        {!connected && (
          <span className="inline-flex items-center gap-1 text-[11px] text-rose-400 shrink-0">
            <WifiOff className="w-3 h-3" /> 30s
          </span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        {active && clockRunning && delayType === 'simple' && displayDelay > 0 && (
          <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
            +{(displayDelay / 1000).toFixed(1)}s
          </span>
        )}
        <div
          className={`font-mono text-lg font-bold px-2.5 py-0.5 rounded ${
            active && clockRunning
              ? lowTime
                ? 'bg-rose-600 text-white'
                : 'bg-zinc-100 text-zinc-950'
              : 'bg-zinc-800 text-zinc-400'
          }`}
        >
          {formatClock(displayMs)}
        </div>
      </div>
    </div>
  );
}
