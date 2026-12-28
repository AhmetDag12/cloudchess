import { PageHeader } from '../ui/PageHeader';
import {
  ArrowLeft,
  ArrowUpDown,
  Eye,
  EyeOff,
  Focus,
  History,
  MoreHorizontal,
  Settings,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type { Role, RoomStatePayload } from '../../../../shared/protocol';
import { useI18n } from '../../i18n';
import { uiText } from '../../i18n/language.ts';
import { BLINDFOLD_MODES, type BlindfoldMode } from '../../storage/settings';
import { copyToClipboard } from '../../utils/chessHelpers';
import { roomInviteUrl } from '../../utils/roomInvite';
import { ShareInviteActions } from '../ShareInviteActions';

interface RoomHeaderProps {
  roomCode: string;
  state: RoomStatePayload | null;
  role: Role;
  connected: boolean;
  reconnecting?: boolean;
  pingMs: number | null;
  hasAnalysis: boolean;
  zen: boolean;
  effectiveBlindfold: BlindfoldMode;
  peeking: boolean;
  canReportOpponent: boolean;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (v: boolean | ((prev: boolean) => boolean)) => void;
  setPeeking: (v: boolean) => void;
  cycleBlindfold: () => void;
  onFlip: () => void;
  onToggleZen: () => void;
  onOpenFriends: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
  onOpenReport: () => void;
  onLeave: () => void;
  onShowToast: (msg: string) => void;
}

export function RoomHeader({
  roomCode,
  state,
  role,
  connected,
  reconnecting = false,
  pingMs,
  hasAnalysis,
  zen,
  effectiveBlindfold,
  peeking,
  canReportOpponent,
  mobileMenuOpen,
  setMobileMenuOpen,
  setPeeking,
  cycleBlindfold,
  onFlip,
  onToggleZen,
  onOpenFriends,
  onOpenHistory,
  onOpenSettings,
  onOpenReport,
  onLeave,
  onShowToast,
}: RoomHeaderProps) {
  const { t, lang } = useI18n();

  const blindfoldLabel = (() => {
    const meta = BLINDFOLD_MODES.find((m) => m.id === effectiveBlindfold);
    return meta ? (lang === 'en' ? meta.labelEn : meta.labelTr) : '';
  })();

  const copySpectatorLink = async () => {
    const url = roomInviteUrl(roomCode, true);
    if (await copyToClipboard(url)) {
      onShowToast(uiText('İzleyici linki kopyalandı', 'Spectator link copied'));
    } else {
      window.prompt(uiText('İzleyici bağlantısını kopyala', 'Copy spectator link'), url);
    }
  };

  return (
    <header className="relative z-20 flex items-center justify-between px-3 py-2 border-b border-cizgi bg-yuzey/95 backdrop-blur">
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onLeave}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin shrink-0"
          aria-label={uiText('Lobiye dön', 'Back to lobby')}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <PageHeader className="shrink-0" title={<>
          <span className="sr-only">{uiText('Oda', 'Room')} </span>{roomCode}
        </>} />
        {state?.chess960Index !== undefined && (
          <span className="px-1.5 py-0.5 rounded bg-safran/15 border border-safran/35 text-safran font-mono text-[10px] font-bold shrink-0">
            960 #{state.chess960Index}
            {state.initialFen?.split(' ')[2] === '-' &&
              (lang === 'en' ? ' · No castling' : ' · Rok yok')}
          </span>
        )}
        {state?.timeControl.daysPerMove && state.timeControl.daysPerMove > 0 && (
          <span className="px-1.5 py-0.5 rounded bg-ana/15 border border-ana/35 text-ana font-mono text-[10px] font-bold shrink-0">
            {state.timeControl.daysPerMove}
            {uiText('g/hamle', 'days/move')}
          </span>
        )}
        {state?.clockOdds && (
          <span className="px-1.5 py-0.5 rounded bg-safran/15 border border-safran/35 text-safran font-mono text-[10px] font-bold shrink-0">
            {`${Number((state.clockOdds.w / 60_000).toFixed(1))}m vs ${Number((state.clockOdds.b / 60_000).toFixed(1))}m`}
          </span>
        )}
        {(state?.berserk?.w || state?.berserk?.b) && (
          <span
            className="px-1.5 py-0.5 rounded bg-safran/20 border border-safran/45 text-safran font-mono text-[10px] font-bold shrink-0"
            title={uiText('Berserk aktif (yarı süre, artış yok)', 'Berserk active (half clock, no increment)')}
          >
            ⚡{state.berserk.w ? 'W' : ''}{state.berserk.b ? 'B' : ''}
          </span>
        )}
        {!connected ? (
          <span className="text-[11px] text-safran truncate">
            {reconnecting
              ? uiText('Yeniden bağlanıyor...', 'Reconnecting…')
              : uiText('Bağlanıyor...', 'Connecting…')}
          </span>
        ) : pingMs !== null ? (
          <span className="text-[10px] font-mono text-metin-soluk hidden sm:inline tabular">
            {pingMs}ms
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {state?.status === 'playing' && role !== 'spectator' && !hasAnalysis && (
          <>
            {effectiveBlindfold !== 'off' && (
              <button
                type="button"
                onPointerDown={() => setPeeking(true)}
                onPointerUp={() => setPeeking(false)}
                onPointerLeave={() => setPeeking(false)}
                onPointerCancel={() => setPeeking(false)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold select-none touch-none ${
                  peeking
                    ? 'bg-safran border-safran text-safran-ustu'
                    : 'bg-yuzey-2 border-cizgi text-metin hover:border-ana/50'
                }`}
                title={t('blindfold.peek')}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t('blindfold.peek')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={cycleBlindfold}
              className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                effectiveBlindfold !== 'off'
                  ? 'bg-ana/15 border-ana/50 text-ana font-semibold'
                  : 'bg-yuzey-2 border-cizgi text-metin-soluk hover:text-metin'
              }`}
              title={t('blindfold.label')}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{blindfoldLabel}</span>
            </button>
          </>
        )}
        {(!state || state.status === 'waiting') && (
          <ShareInviteActions
            roomCode={roomCode}
            timeControl={state?.timeControl}
            compact
            onNotice={onShowToast}
          />
        )}
        <button
          onClick={onFlip}
          className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
          title={uiText('Tahtayı Çevir (F)', 'Flip board (F)')}
        >
          <ArrowUpDown className="w-4 h-4 text-metin-soluk" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void copySpectatorLink()}
            className="inline-flex items-center gap-1 text-xs px-2 py-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin-soluk hover:text-metin transition-colors"
            title={uiText('İzleyici linkini kopyala', 'Copy spectator link')}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="font-mono text-[11px] tabular">{state?.spectatorCount ?? 0}</span>
          </button>
          {canReportOpponent && (
            <button
              onClick={onOpenReport}
              className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:bg-tehlike/15 text-metin-soluk hover:text-tehlike"
              title={uiText('Oyuncuyu Şikayet Et', 'Report player')}
            >
              <ShieldAlert className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onToggleZen}
            className={`p-1.5 rounded-lg border ${
              zen
                ? 'bg-safran border-safran text-safran-ustu'
                : 'bg-yuzey-2 border-cizgi hover:border-ana/50 text-metin-soluk'
            }`}
            title={uiText(
              'Zen Modu (Z) — yalnızca tahta ve saatler',
              'Zen mode (Z) — board and clocks only'
            )}
          >
            <Focus className="w-4 h-4" />
          </button>
          <button
            onClick={onOpenFriends}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText('Arkadaşlar', 'Friends')}
          >
            <Users className="w-4 h-4 text-metin-soluk" />
          </button>
          <button
            onClick={onOpenSettings}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText('Ayarlar', 'Settings')}
          >
            <Settings className="w-4 h-4 text-metin-soluk" />
          </button>
          <button
            onClick={onOpenHistory}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi hover:border-ana/50 text-metin"
            title={uiText('Oyun Geçmişi', 'Game history')}
          >
            <History className="w-4 h-4 text-ana" />
          </button>
        </div>

        <div className="relative sm:hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={uiText('Diğer oda seçenekleri', 'More room options')}
            className="p-1.5 rounded-lg bg-yuzey-2 border border-cizgi text-metin"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>
          {mobileMenuOpen && (
            <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-yuzey border border-cizgi shadow-2xl p-1.5 space-y-0.5 text-xs z-30">
              {state?.status === 'playing' && role !== 'spectator' && !hasAnalysis && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    cycleBlindfold();
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
                >
                  <span className="inline-flex items-center gap-2">
                    <EyeOff className="w-3.5 h-3.5 text-ana" /> {t('blindfold.label')}
                  </span>
                  <span className="text-[10px] font-semibold text-ana">{blindfoldLabel}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void copySpectatorLink();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
              >
                <span className="inline-flex items-center gap-2">
                  <Eye className="w-3.5 h-3.5 text-ana" />{' '}
                  {uiText('İzleyici Linki', 'Spectator link')}
                </span>
                <span className="font-mono text-[11px] text-metin-soluk tabular">
                  {state?.spectatorCount ?? 0}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onToggleZen();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
              >
                <Focus className="w-3.5 h-3.5 text-safran" />
                {zen ? uiText('Zen Modundan Çık', 'Exit Zen mode') : uiText('Zen Modu', 'Zen mode')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenFriends();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
              >
                <Users className="w-3.5 h-3.5 text-ana" /> {uiText('Arkadaşlar', 'Friends')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenHistory();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
              >
                <History className="w-3.5 h-3.5 text-ana" /> {uiText('Geçmiş', 'History')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenSettings();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-yuzey-2 text-metin"
              >
                <Settings className="w-3.5 h-3.5 text-metin-soluk" />{' '}
                {uiText('Ayarlar', 'Settings')}
              </button>
              {canReportOpponent && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenReport();
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-tehlike/15 text-tehlike font-medium"
                >
                  <ShieldAlert className="w-3.5 h-3.5" /> {uiText('Şikayet Et', 'Report')}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
