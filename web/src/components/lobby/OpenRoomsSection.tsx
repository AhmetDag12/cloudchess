import { Eye, Plus, RefreshCw } from 'lucide-react';
import type { OpenRoomListing } from '../../../../shared/protocol';
import { uiText } from '../../i18n/language.ts';
import { useI18n } from '../../i18n';
import { formatTimeControl } from '../../utils/timeControl';
import { StudioMenuIcon } from '../MenuIcons';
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

export function OpenRoomsSection({
  openRooms,
  joinCode,
  onJoinCodeChange,
  loading,
  onJoinCode: handleJoinCode,
  onRefreshOpenRooms,
  onGoToPlay,
}: OpenRoomsSectionProps) {
  const { t } = useI18n();
  const setJoinCode = onJoinCodeChange;
  const setSection = (_next: 'play') => onGoToPlay();
  return (
<div className="space-y-4">
  <div className="kart p-4 flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-3 min-w-0">
      <img
        src="/art/modes/mode_rooms.webp"
        alt=""
        aria-hidden="true"
        width={128}
        height={72}
        className="hidden sm:block w-16 h-9 rounded-lg object-contain object-center border border-cizgi shrink-0"
      />
      <div className="min-w-0">
        <h1 className="text-lg font-extrabold text-metin flex items-center gap-2">
          <StudioMenuIcon name="open" className="w-5 h-5 text-ana shrink-0" />
          <span>{uiText("Açık Odalar & Canlı Maçlar", "Open rooms and live games")}</span>
        </h1>
        <p className="text-xs text-metin-soluk mt-0.5">
          {uiText("Bekleyen odalara tek tıkla katıl, kodla bağlan veya devam eden maçları canlı izle.", "Join a waiting room, enter a code or watch a game in progress.")}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => setSection('play')}
        className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs"
      >
        <Plus className="w-3.5 h-3.5" />
        {t('lobby.createRoom')}
      </button>
      <button
        type="button"
        onClick={onRefreshOpenRooms}
        className="inline-flex items-center gap-1 text-xs px-3 py-2 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium"
      >
        <RefreshCw className="w-3.5 h-3.5" /> {uiText("Yenile", "Refresh")}
      </button>
    </div>
  </div>

  {/* Kompakt Kodla Katıl şeridi */}
  <div className="kart p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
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
        className="btn-tok btn-tok-ana text-xs whitespace-nowrap px-3"
      >
        {t('lobby.joinPlayer')}
      </button>
      <button
        type="button"
        disabled={loading}
        onClick={() => handleJoinCode(true)}
        className="btn-tok btn-ikincil flex items-center justify-center gap-1.5 text-xs whitespace-nowrap px-3"
      >
        <Eye className="w-3.5 h-3.5 shrink-0" /> {t('lobby.spectate')}
      </button>
    </div>
  </div>

  <div className="kart p-4 space-y-3">
    {openRooms.length === 0 ? (
      <div className="py-10 px-4 text-center space-y-3">
        <img
          src="/art/modes/mode_rooms.webp"
          alt=""
          aria-hidden="true"
          width={640}
          height={360}
          className="mx-auto w-44 aspect-video rounded-xl object-contain object-center border border-cizgi shadow-xs"
        />
        <p className="text-xs text-metin-soluk">{t('lobby.noOpenRooms')}</p>
        <button
          type="button"
          onClick={() => setSection('play')}
          className="btn-tok btn-tok-ana inline-flex items-center gap-1.5 text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          {t('lobby.createOpenRoomCta')}
        </button>
      </div>
    ) : (
      <div className="divide-y divide-cizgi">
        {openRooms.map((r) => (
          <div
            key={r.roomCode}
            className="py-2.5 flex items-center justify-between gap-3 text-xs"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-ana">{r.roomCode}</span>
                <span className="px-1.5 py-0.5 rounded bg-zemin border border-cizgi font-mono text-[10px] text-metin-soluk">
                  {formatTimeControl(
                    r.timeControl.initialMs,
                    r.timeControl.incrementMs,
                    r.timeControl.daysPerMove
                  )}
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
                onClick={() => handleJoinCode(false, r.roomCode)}
                className="px-3 py-1.5 rounded-xl bg-ana hover:bg-ana-hover text-ana-ustu font-semibold shrink-0"
              >
                {t('lobby.join')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleJoinCode(true, r.roomCode)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin font-medium shrink-0"
              >
                <Eye className="w-3.5 h-3.5" /> {t('lobby.spectate')} ({r.spectatorCount})
              </button>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
</div>
  );
}
