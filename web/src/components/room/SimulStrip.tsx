import { useEffect, useState } from 'react';
import type { RoomStatePayload, SimulDetail } from '../../../../shared/protocol';
import { getWorkerApiUrl } from '../../hooks/useChessRoom';
import { uiText } from '../../i18n/language';
import { apiFetchSimulDetail } from '../../utils/hubApi';
import { boardTime, nextSimulBoard } from '../../utils/simulBoards';

function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

export function SimulStrip({ id, current, authToken, myUserId, onEnterRoom }: {
  id: string;
  current: RoomStatePayload;
  authToken?: string;
  myUserId?: string;
  onEnterRoom: (code: string, spectate: boolean) => void;
}) {
  const [snapshot, setSnapshot] = useState<{ detail: SimulDetail; at: number }>();
  const [now, setNow] = useState(Date.now);
  const simulDone = snapshot?.detail.status === 'finished' || snapshot?.detail.status === 'cancelled';

  useEffect(() => {
    let alive = true;
    let pending = false;
    const load = async () => {
      if (pending || document.hidden) return;
      pending = true;
      const result = await apiFetchSimulDetail(getWorkerApiUrl(), authToken ?? '', id);
      pending = false;
      if (alive && result.simul) {
        setSnapshot({ detail: result.simul, at: Date.now() });
        setNow(Date.now());
      }
    };
    void load();
    if (simulDone) return () => { alive = false; };
    const poll = window.setInterval(load, 5000);
    const tick = window.setInterval(() => { if (!document.hidden) setNow(Date.now()); }, 1000);
    document.addEventListener('visibilitychange', load);
    return () => {
      alive = false;
      window.clearInterval(poll);
      window.clearInterval(tick);
      document.removeEventListener('visibilitychange', load);
    };
  }, [id, authToken, simulDone]);

  if (!snapshot) return null;
  const { detail, at } = snapshot;
  const elapsed = now - at;
  const stale = elapsed > 15000;
  const next = detail.isHost && !stale && nextSimulBoard(detail.boards, current.roomCode, elapsed);
  return (
    <nav aria-label={uiText('Simultane masaları', 'Simul boards')}
      className="bg-yuzey-2 border-b border-cizgi px-2 py-1.5 flex items-center gap-2 text-xs min-w-0">
      <span className="font-bold text-ana whitespace-nowrap" title={detail.name}>
        {detail.hostScore}–{detail.challengerScore}
      </span>
      {next && <button type="button" onClick={() => onEnterRoom(next, false)}
        className="bg-ana text-ana-ustu font-bold rounded-lg px-2 min-h-9 whitespace-nowrap">
        {uiText('Sonraki masa', 'Next board')} →
      </button>}
      <div className="flex gap-1.5 overflow-x-auto min-w-0">
        {detail.boards.map((b, i) => {
          const code = b.roomCode;
          if (!code) return null;
          const selected = code === current.roomCode;
          const live = selected ? current : stale ? undefined : b.live;
          const due = live?.status === 'playing' && live.turn === b.hostColor;
          const host = b.hostColor;
          const opp = host === 'w' ? 'b' : 'w';
          const age = selected ? Math.max(0, now - current.serverNow) : elapsed;
          return (
            <button type="button" key={b.id} aria-current={selected} disabled={selected}
              onClick={() => onEnterRoom(code, !(detail.isHost || myUserId === b.challengerUserId))}
              className={`px-2 py-1 min-h-9 rounded-lg border whitespace-nowrap text-left ${selected
                ? 'border-ana bg-ana/10' : due ? 'border-safran bg-safran/10' : 'border-cizgi bg-yuzey'}`}>
              #{i + 1} {b.challengerHandle} {b.result}
              {live?.status === 'waiting' && <span className="block">{uiText('Bekliyor', 'Waiting')}</span>}
              {live?.status === 'playing' && (
                <span className="block tabular-nums">
                  {detail.isHost
                    ? due
                      ? uiText('Sıra sende', 'Your turn')
                      : uiText('Rakipte', 'Opponent')
                    : due
                      ? uiText('Ev sahibinde', 'Host to move')
                      : uiText('Rakipte', 'Challenger')}{' '}
                  · {clock(boardTime(live, host, age))} / {clock(boardTime(live, opp, age))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
