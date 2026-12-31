import { useState } from 'react';
import { CategoryIntro } from '../CategoryIntro';
import { StudyArt } from '../StudyArt';
import { Eye, Plus, RefreshCw } from 'lucide-react';
import type { OpenRoomListing, TimeControl } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import { useI18n } from '../../i18n';
import { formatTimeControl } from '../../utils/timeControl';
import { TitleBadge } from '../TitleBadge';

interface OpenRoomsSectionProps {
  openRooms: OpenRoomListing[];
  joinCode: string;
  onJoinCodeChange: (value: string) => void;
  loading: boolean;
  onJoinCode: (spectate: boolean, explicitCode?: string) => void | Promise<void>;
  onRefreshOpenRooms: () => void;
  onGoToPlay: () => void;
}

type SpeedFilter = 'all' | 'bullet' | 'blitz' | 'rapid' | 'daily';

function classifyRoomSpeed(tc: TimeControl): Exclude<SpeedFilter, 'all'> {
  if (tc.daysPerMove) return 'daily';
  const est = tc.initialMs + 40 * tc.incrementMs;
  if (est < 180_000) return 'bullet';
  if (est < 480_000) return 'blitz';
  return 'rapid';
}

export function OpenRoomsSection({
  openRooms,
  joinCode,
  onJoinCodeChange,
  loading,
  onJoinCode: handleJoinCode,
  onRefreshOpenRooms,
  onGoToPlay,
}: OpenRoomsSectionProps) {
  const { t, lang } = useI18n();
  const [filter, setFilter] = useState<'all' | 'waiting' | 'playing'>('all');
  const [speedFilter, setSpeedFilter] = useState<SpeedFilter>('all');
  const [ratedOnly, setRatedOnly] = useState(false);
  const waiting = openRooms.filter(room => room.status === 'waiting').length;
  const visibleRooms = openRooms.filter((room) => {
    if (filter === 'waiting' && room.status !== 'waiting') return false;
    if (filter === 'playing' && room.status === 'waiting') return false;
    if (speedFilter !== 'all' && classifyRoomSpeed(room.timeControl) !== speedFilter) return false;
    if (ratedOnly) {
      const isUnrated =
        room.customFen ||
        room.chess960Index !== undefined ||
        Boolean(room.clockOdds) ||
        !room.hostRating;
      if (isUnrated) return false;
    }
    return true;
  });
  const setJoinCode = onJoinCodeChange;
  const setSection = (_next: 'play') => onGoToPlay();
  return (
<section className="room-directory space-y-4">
  <CategoryIntro page scene="pair" label={t('nav.open')}
    heading={uiText('Odaya katıl veya maç izle', 'Join a room or watch a game')}>
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => setSection('play')}
        className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs touch-manipulation"
      >
        <Plus className="w-3.5 h-3.5" />
        {t('lobby.createRoom')}
      </button>
      <button
        type="button"
        onClick={onRefreshOpenRooms}
        className="inline-flex min-h-11 items-center gap-1 text-xs px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium touch-manipulation"
      >
        <RefreshCw className="w-3.5 h-3.5" /> {uiText("Yenile", "Refresh")}
      </button>
    </div>
  </CategoryIntro>

  {/* Kompakt Kodla Katıl şeridi */}
  <div className="join-strip kart p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
    <div className="text-xs font-semibold text-metin shrink-0">
      {t('lobby.joinWithCode')}:
    </div>
    <div className="flex-1 grid grid-cols-2 sm:flex items-center gap-2">
      <input
        aria-label={t('lobby.joinWithCode')}
        onKeyDown={(e) => { if (e.key === 'Enter' && !loading && !e.repeat) void handleJoinCode(false); }}
        value={joinCode}
        onChange={(e) => setJoinCode(e.target.value)}
        autoCapitalize="none" spellCheck={false}
        placeholder={t('lobby.joinCodePlaceholder')}
        className="col-span-2 min-w-0 sm:flex-1 px-3 py-2 rounded-xl bg-zemin border border-cizgi text-xs font-mono text-center text-metin focus:outline-none focus:border-ana"
      />
      <button
        type="button"
        disabled={loading}
        onClick={() => handleJoinCode(false)}
        className="btn-tok btn-tok-ana text-xs whitespace-nowrap px-3 touch-manipulation"
      >
        {t('lobby.joinPlayer')}
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => handleJoinCode(true)}
        className="btn-tok btn-ikincil flex items-center justify-center gap-1.5 text-xs whitespace-nowrap px-3 touch-manipulation"
      >
        <Eye className="w-3.5 h-3.5 shrink-0" /> {t('lobby.spectate')}
      </button>
    </div>
  </div>

  <div className="kart p-4 space-y-3">
    {openRooms.length > 0 && (
      <div className="space-y-2">
        <div className="choice-bar" role="group" aria-label={t('nav.open')}>
          {([
            ['all', uiText('Tümü', 'All'), openRooms.length],
            ['waiting', uiText('Bekleyen', 'Waiting'), waiting],
            ['playing', uiText('Canlı', 'Live'), openRooms.length - waiting],
          ] as const).map(([key, label, count]) => (
            <button type="button" key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}>
              {label} · {count}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]" role="group" aria-label={uiText('Tempo filtresi', 'Speed filter')}>
          {([
            ['all', uiText('Tüm tempolar', 'All speeds')],
            ['bullet', 'Bullet'],
            ['blitz', uiText('Yıldırım', 'Blitz')],
            ['rapid', 'Rapid'],
            ['daily', uiText('Günlük', 'Daily')],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={speedFilter === id}
              onClick={() => setSpeedFilter(id)}
              className={`min-h-11 px-2.5 py-1 rounded-lg border font-semibold transition-colors touch-manipulation ${
                speedFilter === id
                  ? 'bg-ana/15 border-ana text-ana'
                  : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={ratedOnly}
            onClick={() => setRatedOnly((v) => !v)}
            className={`min-h-11 px-2.5 py-1 rounded-lg border font-semibold transition-colors touch-manipulation ${
              ratedOnly
                ? 'bg-safran/15 border-safran text-safran'
                : 'bg-zemin border-cizgi text-metin-soluk hover:text-metin'
            }`}
          >
            {uiText('Sadece puanlı', 'Rated only')}
          </button>
        </div>
      </div>
    )}
    {openRooms.length === 0 ? (
      <div className="room-empty text-center space-y-3">
        <StudyArt scene="rooms"/>
        <p className="text-xs text-metin-soluk">{t('lobby.noOpenRooms')}</p>
        <button
          type="button"
          onClick={() => setSection('play')}
          className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs touch-manipulation"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('lobby.createOpenRoomCta')}
        </button>
      </div>
    ) : (
      <div className="room-list divide-y divide-cizgi">
        {!visibleRooms.length && <div className="text-center py-4 text-sm space-y-1.5">
          <p role="status" className="text-metin-soluk">{uiText('Bu filtrede oda yok.', 'No rooms match this filter.')}</p>
          <button
            type="button"
            className="text-ana font-bold text-xs hover:underline"
            onClick={() => {
              setFilter('all');
              setSpeedFilter('all');
              setRatedOnly(false);
            }}
          >
            {uiText('Tüm odaları göster', 'Show all rooms')}
          </button>
        </div>}
        {visibleRooms.map((r) => {
          const isUnratedRoom = r.customFen || r.chess960Index !== undefined || Boolean(r.clockOdds) || !r.hostRating;
          const joinerColorLabel =
            r.colorPref === 'w'
              ? lang === 'en' ? 'You play Black' : 'Siyah oynarsın'
              : r.colorPref === 'b'
                ? lang === 'en' ? 'You play White' : 'Beyaz oynarsın'
                : lang === 'en' ? 'Random color' : 'Rastgele renk';
          return (
          <div
            key={r.roomCode}
            className="room-row py-2.5 flex items-center justify-between gap-3 text-xs"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono font-bold text-ana">{r.roomCode}</span>
                <span className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi font-mono text-[10px] text-metin-soluk">
                  {formatTimeControl(
                    r.timeControl.initialMs,
                    r.timeControl.incrementMs,
                    r.timeControl.daysPerMove
                  )}
                </span>
                {r.status === 'waiting' && (
                  <span className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi text-[10px] text-metin-soluk">
                    {joinerColorLabel}
                  </span>
                )}
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    isUnratedRoom
                      ? 'bg-yuzey-2 text-metin-soluk'
                      : 'bg-ana/10 text-ana'
                  }`}
                >
                  {isUnratedRoom ? uiText('Puansız', 'Casual') : uiText('Puanlı', 'Rated')}
                </span>
                {r.clockOdds && (
                  <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/35 text-ana font-mono text-[10px] font-bold">
                    {`${Number((r.clockOdds.w / 60_000).toFixed(1))}m vs ${Number((r.clockOdds.b / 60_000).toFixed(1))}m`}
                  </span>
                )}
                {r.chess960Index !== undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-safran/20 border border-safran/40 text-safran text-[10px] font-mono font-bold">
                    960 #{r.chess960Index}
                  </span>
                )}
                {r.customFen && r.chess960Index === undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-safran/25 text-metin text-[10px] font-medium">
                    FEN
                  </span>
                )}
              </div>
              <div className="text-metin mt-0.5 flex items-center gap-1.5 truncate">
                {r.status === 'waiting' ? (
                  <>
                    <TitleBadge title={r.hostTitle} size="xs" />
                    <span>
                      {r.hostHandle || r.hostName}
                      {r.hostRating ? ` (${r.hostRating})` : ''} {t('lobby.waitingOppRoom')}
                    </span>
                  </>
                ) : (
                  <span>
                    {r.whiteName || t('lobby.white')} vs {r.blackName || t('lobby.black')}
                  </span>
                )}
              </div>
            </div>

            {r.status === 'waiting' ? (
              <button
                type="button"
                disabled={loading}
                onClick={() => handleJoinCode(false, r.roomCode)}
                className="min-h-11 px-3 py-1.5 rounded-xl bg-ana hover:bg-ana-hover disabled:opacity-45 text-ana-ustu font-semibold shrink-0 touch-manipulation"
              >
                {t('lobby.join')}
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={() => handleJoinCode(true, r.roomCode)}
                className="inline-flex min-h-11 items-center gap-1 px-3 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 disabled:opacity-45 text-metin font-medium shrink-0 touch-manipulation"
              >
                <Eye className="w-3.5 h-3.5" /> {t('lobby.spectate')} ({r.spectatorCount})
              </button>
            )}
          </div>
          );
        })}
      </div>
    )}
  </div>
</section>
  );
}

